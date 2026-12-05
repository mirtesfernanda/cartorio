const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const directory = mkdtempSync(join(tmpdir(), 'cartorio-gemini-'));
process.env.DATA_DIR = directory;
process.env.GEMINI_API_KEY = 'provider-test-key';
process.env.GEMINI_MODEL = 'gemini-3.8-flash';
process.env.DEMO_INTEGRATION_CODE = 'presenter-test-code';
const { app } = require('../backend/server.js');
const { explainAssessment } = require('../backend/services/gemini.js');
const nativeFetch = global.fetch;
const assessmentPath = '/api/assessment/explain';
const selection = { familyId: 'almeida', beneficiaryId: 'b1' };
const output = { summary: 'Ainda faltam os documentos exigidos.', itemRefs: [1] };
let base;

test.before(async () => {
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.address().port}`;
});

test.after(async () => {
  await new Promise((resolve, reject) => {
    app.close(error => error ? reject(error) : resolve());
    app.closeAllConnections();
  });
  rmSync(directory, { recursive: true, force: true });
});

function provider(t, responder) {
  t.mock.method(global, 'fetch', (url, options) => {
    assert.match(url, /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-3\.8-flash:generateContent$/);
    return responder(options);
  });
}

function candidate(result, finishReason = 'STOP') {
  return new Response(JSON.stringify({
    candidates: [{ finishReason, content: { parts: [{ text: JSON.stringify(result) }] } }],
  }));
}

async function call(path, sid, payload, code = process.env.DEMO_INTEGRATION_CODE) {
  const headers = { 'x-sid': sid, 'content-type': 'application/json' };
  if (code !== null) headers['x-demo-code'] = code;
  const options = payload === undefined ? { headers } : { method: 'POST', headers, body: JSON.stringify(payload) };
  const response = await nativeFetch(base + path, options);
  return { status: response.status, body: await response.json() };
}

async function openCase(sid) {
  const response = await call('/api/action', sid, {
    type: 'comunicar',
    p: { fam: 'almeida', date: '2026-01-01', by: 'Pessoa Privada' },
  });
  assert.equal(response.status, 200);
}

test('explains the server assessment without sharing personal data or changing the session', async t => {
  const sid = 'gemini-success';
  await openCase(sid);
  const before = await call('/api/state', sid);
  let calls = 0;
  provider(t, options => {
    calls++;
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['x-goog-api-key'], 'provider-test-key');
    const request = JSON.parse(options.body);
    assert.equal(request.generationConfig.responseMimeType, 'application/json');
    assert.deepEqual(request.generationConfig.responseJsonSchema.required, ['summary', 'itemRefs']);
    const facts = JSON.parse(request.contents[0].parts[0].text);
    assert.deepEqual(Object.keys(facts), [
      'jurisdiction', 'ruleVersion', 'caseStatus', 'identityStatus', 'requestExists',
      'executionRecorded', 'items', 'requestBlockers', 'executionBlockers',
    ]);
    assert.equal(facts.jurisdiction, 'A');
    assert.equal(facts.caseStatus, 'comunicado');
    assert.equal(facts.items[0].met, false);
    assert.doesNotMatch(JSON.stringify(request), /Pessoa Privada|Almeida|2026-01-01|provider-test-key|presenter-test-code|beneficiaryId|familyId/i);
    return candidate(output);
  });
  assert.deepEqual(await call(assessmentPath, sid, selection), {
    status: 200,
    body: { provider: 'gemini', model: 'gemini-3.8-flash', ...output },
  });
  assert.equal(calls, 1);
  assert.deepEqual(await call('/api/state', sid), before);
});

test('rejects unauthorized requests, invalid input and cases outside the session before calling Gemini', async t => {
  const sid = 'gemini-invalid';
  provider(t, () => assert.fail('Provider must not be called'));
  for (const code of [null, 'incorrect']) {
    assert.equal((await call(assessmentPath, sid, selection, code)).status, 403);
  }
  for (const invalid of [null, {}, { ...selection, notes: 'extra' }, { ...selection, familyId: 3 },
                          { ...selection, beneficiaryId: 'a'.repeat(1100) }]) {
    assert.equal((await call(assessmentPath, sid, invalid)).status, 400);
  }
  assert.equal((await call(assessmentPath, sid, selection)).status, 404);
  await call('/api/state', sid);
  assert.equal((await call(assessmentPath, sid, selection)).status, 409);
  assert.equal((await call(assessmentPath, sid, { ...selection, beneficiaryId: 'unknown' })).status, 404);
});

test('reports missing Gemini configuration without calling the provider', async t => {
  provider(t, () => assert.fail('Provider must not be called'));
  const savedModel = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_MODEL;
  try {
    assert.deepEqual(await call(assessmentPath, 'gemini-disabled', selection), {
      status: 503, body: { error: 'ai_unavailable' },
    });
  } finally {
    process.env.GEMINI_MODEL = savedModel;
  }
});

test('rejects malformed model output and sanitizes provider failures', async t => {
  const sid = 'gemini-malformed';
  await openCase(sid);
  const responses = [
    candidate({ ...output, itemRefs: [99] }),
    candidate(output, 'MAX_TOKENS'),
    new Response('private upstream details', { status: 429 }),
  ];
  provider(t, () => responses.shift());
  for (const status of [502, 502, 503]) {
    const result = await call(assessmentPath, sid, selection);
    assert.equal(result.status, status);
    assert.deepEqual(Object.keys(result.body), ['error']);
    assert.doesNotMatch(JSON.stringify(result), /private upstream details/);
  }
});

test('aborts a slow Gemini request and returns a sanitized timeout', async t => {
  provider(t, ({ signal }) => new Promise((resolve, reject) => {
    const keepAlive = setTimeout(resolve, 1000);
    signal.addEventListener('abort', () => {
      clearTimeout(keepAlive);
      reject(new Error('private timeout details'));
    }, { once: true });
  }));
  await assert.rejects(explainAssessment({ items: [{ number: 1 }] }, { timeoutMs: 20 }), {
    status: 504,
    code: 'provider_timeout',
    message: 'provider_timeout',
  });
});

test('caps provider calls per session and across sessions', async t => {
  const nextWindow = Date.now() + 60_001;
  t.mock.method(Date, 'now', () => nextWindow);
  let calls = 0;
  provider(t, () => { calls++; return candidate(output); });
  for (let i = 0; i < 6; i++) {
    const sid = `gemini-rate-${i}`;
    await openCase(sid);
    for (let j = 0; j < 5; j++) {
      const expected = i < 5 && j < 4 ? 200 : 429;
      assert.equal((await call(assessmentPath, sid, selection)).status, expected);
    }
  }
  assert.equal(calls, 20);
});
