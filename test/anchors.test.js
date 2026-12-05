const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createPublicClient, createWalletClient, http } = require('viem');
const { mnemonicToAccount } = require('viem/accounts');
const { sepolia } = require('viem/chains');

const directory = mkdtempSync(join(tmpdir(), 'cartorio-anchors-'));
process.env.DATA_DIR = directory;
process.env.DEMO_INTEGRATION_CODE = 'local-demo-code';
for (const name of ['SEPOLIA_RPC_URL', 'ANCHOR_PRIVATE_KEY', 'AUDIT_REGISTRY_ADDRESS']) delete process.env[name];

const { app } = require('../backend/server.js');
const Core = require('../core.js');
const endpoint = '/api/audit/anchors';
const selection = { familyId: 'almeida', beneficiaryId: 'b1' };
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

async function call(path, sid, payload, code = process.env.DEMO_INTEGRATION_CODE) {
  const headers = { 'x-sid': sid, 'content-type': 'application/json' };
  if (code) headers['x-demo-code'] = code;
  const response = await fetch(base + path, payload === undefined
    ? { headers }
    : { method: 'POST', headers, body: JSON.stringify(payload) });
  return { status: response.status, body: await response.json() };
}

async function execute(sid) {
  async function action(type, fields = {}) {
    const result = await call('/api/action', sid, { type, p: { fam: 'almeida', ...fields } });
    assert.equal(result.status, 200, result.body.error);
  }
  await action('verif', { id: 'b1' });
  await action('comunicar', { date: '2026-01-01', by: 'Solicitante' });
  for (const doc of Core.J.A.docs) await action('chk', { id: 'b1', doc, on: true });
  await action('confirmar', { ator: 'Testemunha A' });
  await action('confirmar', { ator: 'Testemunha B' });
  await action('avancar', { dias: 30 });
  await action('solicitar', { id: 'b1', t: 'resgate' });
  await action('executar', { id: 'b1' });
}

test('anchoring rejects unauthorized, invalid, wrong-session and tampered requests', async () => {
  const sid = 'anchor-validation';
  assert.equal((await call(endpoint, sid, selection, null)).status, 403);
  assert.equal((await call(endpoint, sid, { ...selection, digest: 'caller-supplied' })).status, 400);
  await execute(sid);
  assert.equal((await call(endpoint, 'another-session', selection)).status, 404);
  assert.equal((await call(endpoint, sid, selection)).status, 503);
  assert.equal((await call('/api/action', sid, { type: 'tamper' })).status, 200);
  assert.equal((await call(endpoint, sid, selection)).status, 409);
});

test('local Anvil confirms the receipt digest once and preserves the receipt and ledger', {
  skip: process.env.RUN_ANVIL_TEST !== '1',
}, async () => {
  const url = 'http://127.0.0.1:18545';
  const account = mnemonicToAccount('test test test test test test test test test test test junk');
  const client = createPublicClient({ chain: sepolia, transport: http(url) });
  const wallet = createWalletClient({ account, chain: sepolia, transport: http(url) });
  assert.equal(await client.getChainId(), sepolia.id);
  const artifact = JSON.parse(readFileSync(join(__dirname, '../contracts/out/AuditRegistry.sol/AuditRegistry.json')));
  const deployment = await wallet.deployContract({ abi: artifact.abi, bytecode: artifact.bytecode.object, args: [account.address] });
  const { contractAddress } = await client.waitForTransactionReceipt({ hash: deployment });
  assert.ok(contractAddress);
  const localPrivateKey = signer => '0x' + Buffer.from(signer.getHdKey().privateKey).toString('hex');
  Object.assign(process.env, {
    SEPOLIA_RPC_URL: url,
    ANCHOR_PRIVATE_KEY: localPrivateKey(account),
    AUDIT_REGISTRY_ADDRESS: contractAddress,
  });

  const sid = 'anchor-anvil';
  await execute(sid);
  const receipt = (await call('/api/receipt/almeida/b1', sid)).body;
  const state = (await call('/api/state', sid)).body;
  const other = mnemonicToAccount('test test test test test test test test test test test junk', { addressIndex: 1 });
  process.env.ANCHOR_PRIVATE_KEY = localPrivateKey(other);
  assert.deepEqual(await call(endpoint, sid, selection), {
    status: 502, body: { error: 'blockchain_unavailable' },
  });
  assert.equal(await client.getTransactionCount({ address: other.address }), 0);
  process.env.ANCHOR_PRIVATE_KEY = localPrivateKey(account);
  const [first, parallel] = await Promise.all([call(endpoint, sid, selection), call(endpoint, sid, selection)]);
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.deepEqual(parallel, first);
  assert.deepEqual(await call(endpoint, sid, selection), first);
  assert.equal(first.body.status, 'confirmed');
  assert.equal(first.body.digest, `0x${receipt.payload.registroHash}`);

  const logs = await client.getContractEvents({ address: contractAddress, abi: artifact.abi, eventName: 'Anchored', fromBlock: 0n });
  assert.equal(logs.length, 1);
  assert.equal(logs[0].args.digest, first.body.digest);
  assert.equal(logs[0].transactionHash, first.body.txHash);
  assert.deepEqual((await call('/api/state', sid)).body, state);
  assert.deepEqual((await call('/api/receipt/almeida/b1', sid)).body, receipt);
  assert.deepEqual((await call('/api/receipt/verify', sid, receipt)).body, { ok: true, naTrilha: true });
});
