const { createPublicClient, createWalletClient, http, isAddress, parseAbi, parseEventLogs } = require('viem');
const { privateKeyToAccount } = require('viem/accounts');
const { sepolia } = require('viem/chains');
const Core = require('../../core.js');

const abi = parseAbi([
  'function anchor(bytes32 digest)',
  'function anchoredAt(bytes32 digest) view returns (uint256)',
  'event Anchored(bytes32 indexed digest)',
]);
const HASH = /^[0-9a-f]{64}$/;
const WINDOW_MS = 60_000;
const MAX_SUBMISSIONS = 5;
let active;
let windowEnd = 0;
let submissions = 0;

class AnchorError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function executionDigest(state, familyId, beneficiaryId) {
  const family = state?.fams.find(item => item.id === familyId);
  const beneficiary = family?.bens.find(item => item.id === beneficiaryId);
  if (!beneficiary) throw new AnchorError(404, 'execution_not_found');
  const execution = family.ev?.exit[beneficiary.id];
  if (!execution || !HASH.test(execution.logHash) ||
      !state.log.some(entry => entry.i === execution.logN && entry.hash === execution.logHash &&
        entry.caso === familyId && entry.action === 'EXECUÇÃO') ||
      !Core.verifyChain(state.log).ok) {
    throw new AnchorError(409, 'execution_not_anchorable');
  }
  return `0x${execution.logHash}`;
}

function configuration() {
  const { SEPOLIA_RPC_URL: url, ANCHOR_PRIVATE_KEY: key, AUDIT_REGISTRY_ADDRESS: address } = process.env;
  if (!url || !/^0x[0-9a-fA-F]{64}$/.test(key || '') || !isAddress(address || '')) {
    throw new AnchorError(503, 'blockchain_unavailable');
  }
  try {
    if (!['https:', 'http:'].includes(new URL(url).protocol)) throw new Error('Invalid RPC protocol');
    return { url, account: privateKeyToAccount(key), address };
  } catch {
    throw new AnchorError(503, 'blockchain_unavailable');
  }
}

function countSubmission() {
  const now = Date.now();
  if (now >= windowEnd) {
    windowEnd = now + WINDOW_MS;
    submissions = 0;
  }
  if (submissions >= MAX_SUBMISSIONS) throw new AnchorError(429, 'anchor_rate_limited');
  submissions++;
}

async function register(digest, { url, account, address }) {
  const transport = http(url, { timeout: 5_000, retryCount: 0 });
  const client = createPublicClient({ chain: sepolia, transport });
  const wallet = createWalletClient({ chain: sepolia, transport, account });
  if (await client.getChainId() !== sepolia.id) throw new AnchorError(503, 'wrong_chain');

  const block = await client.readContract({ address, abi, functionName: 'anchoredAt', args: [digest] });
  let hash;
  if (block > 0n) {
    const [event] = await client.getContractEvents({
      address, abi, eventName: 'Anchored', args: { digest }, fromBlock: block, toBlock: block, strict: true,
    });
    if (!event?.transactionHash) throw new AnchorError(502, 'anchor_unverified');
    hash = event.transactionHash;
  } else {
    const { request } = await client.simulateContract({ address, abi, functionName: 'anchor', args: [digest], account });
    countSubmission();
    hash = await wallet.writeContract(request);
  }

  let receipt;
  try {
    receipt = await client.waitForTransactionReceipt({ hash, confirmations: 1, timeout: 25_000 });
  } catch (error) {
    if (error.name === 'WaitForTransactionReceiptTimeoutError') {
      throw new AnchorError(504, 'anchor_unconfirmed');
    }
    throw error;
  }
  if (receipt.status !== 'success') throw new AnchorError(502, 'anchor_failed');
  const events = parseEventLogs({
    abi,
    eventName: 'Anchored',
    logs: receipt.logs.filter(log => log.address.toLowerCase() === address.toLowerCase()),
    strict: true,
  });
  if (!events.some(event => event.args.digest === digest)) throw new AnchorError(502, 'anchor_unverified');
  return { digest, chainId: sepolia.id, registry: address, status: 'confirmed', txHash: receipt.transactionHash };
}

async function anchorExecution(state, familyId, beneficiaryId) {
  const digest = executionDigest(state, familyId, beneficiaryId);
  if (active?.digest === digest) return active.result;
  if (active) throw new AnchorError(429, 'anchor_busy');
  const settings = configuration();
  const result = register(digest, settings);
  active = { digest, result };
  try {
    return await result;
  } catch (error) {
    if (error instanceof AnchorError) throw error;
    throw new AnchorError(502, 'blockchain_unavailable');
  } finally {
    active = undefined;
  }
}

module.exports = { anchorExecution, AnchorError };
