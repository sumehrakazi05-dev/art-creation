/**
 * solanaClient.js — Real Solana Devnet / Mainnet Integration
 * Uses Solana Memo Program to permanently stamp proof-of-creation on-chain.
 * Zero cost on devnet. ~0.000005 SOL (~$0.001) on mainnet per mint.
 */
import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  TransactionInstruction,
  clusterApiUrl,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import crypto from 'crypto';

// ─── Solana Memo Program (official, deployed on all clusters) ─────────────────
const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

// ─── Connection singleton ─────────────────────────────────────────────────────
let _connection = null;
let _keypair = null;

function getConnection() {
  if (!_connection) {
    const cluster = process.env.SOLANA_CLUSTER || 'devnet';
    const rpcUrl = process.env.SOLANA_RPC_URL || clusterApiUrl(cluster);
    _connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000
    });
    console.log(`[Solana] Connected to ${cluster.toUpperCase()} at ${rpcUrl}`);
  }
  return _connection;
}

/**
 * Returns the signing keypair.
 * - On devnet with no SOLANA_PRIVATE_KEY set: generates a fresh keypair + airdrops 1 SOL.
 * - With SOLANA_PRIVATE_KEY (JSON array): uses that keypair on any cluster.
 */
async function getKeypair() {
  if (_keypair) return _keypair;

  const rawKey = process.env.SOLANA_PRIVATE_KEY;
  if (rawKey) {
    try {
      const secretKey = new Uint8Array(JSON.parse(rawKey));
      _keypair = Keypair.fromSecretKey(secretKey);
      console.log(`[Solana] Loaded keypair: ${_keypair.publicKey.toBase58()}`);
      return _keypair;
    } catch (e) {
      console.error('[Solana] Invalid SOLANA_PRIVATE_KEY format:', e.message);
    }
  }

  // Auto-generate an ephemeral keypair and airdrop SOL (devnet only)
  const cluster = process.env.SOLANA_CLUSTER || 'devnet';
  if (cluster !== 'devnet' && cluster !== 'testnet') {
    throw new Error('SOLANA_PRIVATE_KEY is required for mainnet-beta. Please set it in .env');
  }

  _keypair = Keypair.generate();
  console.log(`[Solana] Generated ephemeral keypair: ${_keypair.publicKey.toBase58()}`);

  const conn = getConnection();
  try {
    console.log('[Solana] Requesting devnet airdrop (1 SOL)...');
    const airdropSig = await conn.requestAirdrop(_keypair.publicKey, LAMPORTS_PER_SOL);
    await conn.confirmTransaction(airdropSig, 'confirmed');
    console.log('[Solana] Airdrop confirmed ✅');
  } catch (airdropErr) {
    // Airdrop may fail due to rate limits — proceed anyway, we may have balance
    console.warn('[Solana] Airdrop warning (non-fatal):', airdropErr.message);
  }

  return _keypair;
}

// ─── SHA-256 hash helper ───────────────────────────────────────────────────────
export function sha256(input) {
  return crypto.createHash('sha256').update(typeof input === 'string' ? input : JSON.stringify(input)).digest('hex');
}

/**
 * Mint an artwork proof onto the Solana blockchain via the Memo Program.
 *
 * @param {Object} metadata  - { title, artist, fileHash, cid, aiRatio, originalityScore }
 * @returns {Object}         - { txSignature, explorerUrl, contentHash, signerAddress, confirmed, network }
 */
export async function mintOnChain(metadata) {
  const conn = getConnection();
  const keypair = await getKeypair();

  // 1. Build canonical proof payload (max 566 bytes for Memo Program)
  const proofPayload = JSON.stringify({
    protocol: 'VERIART-DNA',
    action: 'PROVENANCE_ANCHOR',
    v: '3.0',
    root: metadata.provenanceRootHash || '',
    finalHash: metadata.finalAssetHash || '',
    title: String(metadata.title || '').slice(0, 64),
    artist: String(metadata.artist || '').slice(0, 64),
    versions: metadata.versionCount ?? 1,
    aiRatio: metadata.aiRatio ?? 0,
    ts: new Date().toISOString()
  });

  // Ensure payload fits Memo program limit (566 bytes)
  const payloadBytes = Buffer.from(proofPayload, 'utf-8');
  if (payloadBytes.length > 566) {
    throw new Error(`Proof payload too large: ${payloadBytes.length} bytes (max 566)`);
  }

  // 2. Build transaction
  const instruction = new TransactionInstruction({
    keys: [{ pubkey: keypair.publicKey, isSigner: true, isWritable: false }],
    programId: MEMO_PROGRAM_ID,
    data: payloadBytes
  });

  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('finalized');
  const transaction = new Transaction({
    recentBlockhash: blockhash,
    feePayer: keypair.publicKey
  }).add(instruction);

  // 3. Sign & send
  transaction.sign(keypair);
  const rawTx = transaction.serialize();

  let txSignature;
  try {
    txSignature = await conn.sendRawTransaction(rawTx, {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
      maxRetries: 3
    });
  } catch (sendErr) {
    // Enrich error message
    const msg = sendErr?.message || String(sendErr);
    throw new Error(`[Solana] Failed to broadcast transaction: ${msg}`);
  }

  // 4. Await confirmation
  const confirmResult = await conn.confirmTransaction(
    { signature: txSignature, blockhash, lastValidBlockHeight },
    'confirmed'
  );

  if (confirmResult.value?.err) {
    throw new Error(`[Solana] Transaction failed on-chain: ${JSON.stringify(confirmResult.value.err)}`);
  }

  const cluster = process.env.SOLANA_CLUSTER || 'devnet';
  const explorerCluster = cluster === 'mainnet-beta' ? '' : `?cluster=${cluster}`;
  const explorerUrl = `https://explorer.solana.com/tx/${txSignature}${explorerCluster}`;

  console.log(`[Solana] ✅ Minted! TX: ${txSignature}`);
  console.log(`[Solana] 🔗 ${explorerUrl}`);

  return {
    txSignature,
    explorerUrl,
    provenanceRootHash: metadata.provenanceRootHash || '',
    signerAddress: keypair.publicKey.toBase58(),
    confirmed: true,
    network: cluster,
    proofPayload
  };
}

/**
 * Verify an existing on-chain transaction and return its memo payload.
 *
 * @param {string} txSignature  - The transaction signature to verify
 * @returns {Object}            - { verified, payload, network, blockTime, explorerUrl }
 */
export async function verifyOnChain(txSignature) {
  const conn = getConnection();
  const cluster = process.env.SOLANA_CLUSTER || 'devnet';

  try {
    const tx = await conn.getTransaction(txSignature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0
    });

    if (!tx) {
      return { verified: false, reason: 'Transaction not found on-chain' };
    }

    // Extract memo data from transaction instructions
    let decodedPayload = null;
    try {
      const accountKeys = tx.transaction.message.staticAccountKeys ?? tx.transaction.message.accountKeys;
      const memoInstructions = tx.transaction.message.instructions?.filter(ix => {
        const programKey = accountKeys?.[ix.programIdIndex];
        return programKey?.toBase58() === MEMO_PROGRAM_ID.toBase58();
      });
      if (memoInstructions?.length > 0) {
        const rawData = memoInstructions[0].data;
        const bytes = typeof rawData === 'string'
          ? Buffer.from(rawData, 'base58')
          : Buffer.from(rawData);
        decodedPayload = JSON.parse(bytes.toString('utf-8'));
      }
    } catch (_) {
      // Parsing best-effort
    }

    const explorerCluster = cluster === 'mainnet-beta' ? '' : `?cluster=${cluster}`;
    return {
      verified: true,
      payload: decodedPayload,
      network: cluster,
      blockTime: tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null,
      slot: tx.slot,
      explorerUrl: `https://explorer.solana.com/tx/${txSignature}${explorerCluster}`,
      integrityScore: decodedPayload?.protocol === 'VERIART-DNA' ? 99 : 80
    };
  } catch (err) {
    return { verified: false, reason: err.message };
  }
}

/**
 * Get the current SOL balance of the signing keypair (useful for devnet checks).
 */
export async function getSignerBalance() {
  const conn = getConnection();
  const keypair = await getKeypair();
  const lamports = await conn.getBalance(keypair.publicKey);
  return {
    address: keypair.publicKey.toBase58(),
    lamports,
    sol: lamports / LAMPORTS_PER_SOL,
    cluster: process.env.SOLANA_CLUSTER || 'devnet'
  };
}
