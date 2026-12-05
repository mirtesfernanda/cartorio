const { createHash, timingSafeEqual } = require('node:crypto');
const Core = require('../../core.js');
const { configuredModel, explainAssessment, GeminiError } = require('../services/gemini.js');

const ID = /^[A-Za-z0-9-]{1,64}$/;
const WINDOW_MS = 60_000;
const SESSION_LIMIT = 4;
const GLOBAL_LIMIT = 20;
const CONCURRENT_LIMIT = 3;
let windowEnd = 0;
let requests = 0;
let inFlight = 0;
const sessions = new Map();

function authorized(input, expected) {
  if (typeof input !== 'string' || input.length > 256) return false;
  const digest = value => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(input), digest(expected));
}

function readInput(req) {
  return new Promise(resolve => {
    let bytes = 0;
    const chunks = [];
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes <= 1024) chunks.push(chunk);
      else resolve(null);
    });
    req.on('end', () => {
      if (bytes > 1024) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { resolve(null); }
    });
    req.on('close', () => resolve(null));
    req.on('error', () => resolve(null));
  });
}

function factsFor(family, beneficiary) {
  const assessment = Core.parecer(family, beneficiary);
  const event = family.ev;
  return {
    jurisdiction: family.jur,
    ruleVersion: assessment.j.v,
    caseStatus: event.st,
    identityStatus: beneficiary.st,
    requestExists: !!event.req[beneficiary.id],
    executionRecorded: !!event.exit[beneficiary.id],
    items: assessment.itens.map(({ n, t, ok, txt }) => ({ number: n, label: t, met: ok, detail: txt })),
    requestBlockers: assessment.bloqSol,
    executionBlockers: assessment.bloq,
  };
}

async function explain(req, send, sid, sessionsById) {
  const demoCode = process.env.DEMO_INTEGRATION_CODE?.trim();
  if (!demoCode || !configuredModel()) return send(503, { error: 'ai_unavailable' });
  if (!authorized(req.headers['x-demo-code'], demoCode)) return send(403, { error: 'access_denied' });

  const input = await readInput(req);
  if (!input || Object.keys(input).length !== 2 ||
      typeof input.familyId !== 'string' || !ID.test(input.familyId) ||
      typeof input.beneficiaryId !== 'string' || !ID.test(input.beneficiaryId)) {
    return send(400, { error: 'invalid_input' });
  }

  const family = sessionsById.get(sid)?.fams.find(item => item.id === input.familyId);
  const beneficiary = family?.bens.find(item => item.id === input.beneficiaryId && item.st !== 'revogado');
  if (!beneficiary) return send(404, { error: 'assessment_not_found' });
  if (!family.ev) return send(409, { error: 'event_required' });

  const now = Date.now();
  if (now >= windowEnd) {
    windowEnd = now + WINDOW_MS;
    requests = 0;
    sessions.clear();
  }
  const count = sessions.get(sid) || 0;
  if (count >= SESSION_LIMIT || requests >= GLOBAL_LIMIT || inFlight >= CONCURRENT_LIMIT) {
    return send(429, { error: 'rate_limited' });
  }
  sessions.set(sid, count + 1);
  requests++;
  inFlight++;

  try {
    return send(200, await explainAssessment(factsFor(family, beneficiary)));
  } catch (error) {
    if (error instanceof GeminiError) return send(error.status, { error: error.code });
    return send(502, { error: 'ai_unavailable' });
  } finally {
    inFlight--;
  }
}

module.exports = { explain };
