const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const Module = require('node:module');

test('Vercel routes persist isolated sessions and serialize concurrent writes', async () => {
  process.env.VERCEL = '1';
  process.env.SECRET = 'vercel-test-secret';
  process.env.BLOB_STORE_ID = 'test-store';
  delete process.env.GEMINI_API_KEY;
  delete process.env.SEPOLIA_RPC_URL;
  const data = new Map();
  class BlobPreconditionFailedError extends Error {}
  const blob = {
    BlobPreconditionFailedError,
    async get(path, options) {
      assert.equal(options.access, 'private');
      assert.equal(options.useCache, false);
      assert.equal(options.headers['accept-encoding'], 'identity');
      const record = data.get(path);
      return record && { stream: new Response(record.body).body, blob: { etag: record.etag } };
    },
    async put(path, body, options) {
      assert.equal(options.access, 'private');
      await new Promise(resolve => setImmediate(resolve));
      const current = data.get(path);
      if (current && (!options.allowOverwrite || options.ifMatch !== current.etag)) {
        throw new BlobPreconditionFailedError();
      }
      data.set(path, { body, etag: (current?.etag || 0) + 1 });
    },
  };
  const load = Module._load;
  let handler;
  try {
    Module._load = function (name, ...args) {
      return name === '@vercel/blob' ? blob : load.call(this, name, ...args);
    };
    handler = require('../api/dispatch.js');
  } finally {
    Module._load = load;
  }

  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/dispatch?route=`;
    async function call(route, payload, key, sid = 'vercel-test-session') {
      const headers = { 'x-sid': sid, 'content-type': 'application/json' };
      if (key) headers['idempotency-key'] = key;
      const response = await fetch(base + route, payload
        ? { headers, method: 'POST', body: JSON.stringify(payload) }
        : { headers });
      return { status: response.status, body: await response.json() };
    }
    assert.equal((await call('health')).body.ok, true);
    const verify = id => ({ type: 'verif', p: { fam: 'almeida', id } });
    const results = await Promise.all([
      call('action', verify('b1'), 'first-verification'),
      call('action', verify('b2'), 'second-verification'),
    ]);
    assert.deepEqual(results.map(result => result.status), [200, 200]);
    const state = (await call('state')).body.state;
    assert.deepEqual(state.fams[0].bens.slice(0, 2).map(item => item.st), ['verificado', 'verificado']);
    const replay = await call('action', verify('b1'), 'first-verification');
    assert.equal(replay.body.replay, true);
    assert.equal((await call('action', verify('b2'), 'first-verification')).status, 422);
    assert.equal((await call('state', null, null, 'vercel-other-session')).body.state.fams[0].bens[0].st, 'pendente');
    assert.equal((await call('audit/verify')).body.ok, true);
    assert.equal((await call('assessment/explain', { familyId: 'almeida', beneficiaryId: 'b1' })).status, 503);
    assert.equal((await call('audit/anchors', { familyId: 'almeida', beneficiaryId: 'b1' })).status, 503);
  } finally {
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
  }
});
