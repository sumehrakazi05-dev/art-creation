/**
 * server.js — VeriArt Dynamic Creative Provenance Engine Backend
 * Serves AI Diffusion Proxy, Solana On-Chain Provenance API, and Built Frontend (dist/)
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

// Security middleware
import {
  httpsRedirect,
  securityHeaders,
  readLimiter,
  mintLimiter,
  generateLimiter,
  mintValidationRules,
  validateRequest,
  auditLogger
} from './middleware/security.js';

// Solana client
import { mintOnChain, verifyOnChain, getSignerBalance } from './solanaClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT || 3001;
const IS_VERCEL = Boolean(process.env.VERCEL);

const app = express();
app.set('trust proxy', 1);

app.use(httpsRedirect);
app.use(securityHeaders);
app.use(auditLogger);

const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : [];

app.use((req, res, next) => {
  const effectiveHost = req.headers['x-forwarded-host'] || req.headers.host;
  const hostOriginHttps = effectiveHost ? `https://${effectiveHost}` : null;
  const hostOriginHttp = effectiveHost ? `http://${effectiveHost}` : null;
  const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
  const vercelProdOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null;

  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        process.env.NODE_ENV !== 'production' ||
        origin === hostOriginHttps ||
        origin === hostOriginHttp ||
        origin === vercelOrigin ||
        origin === vercelProdOrigin ||
        (IS_VERCEL && ALLOWED_ORIGINS.length === 0 && origin.endsWith('.vercel.app')) ||
        ALLOWED_ORIGINS.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:')
      ) {
        return callback(null, true);
      }
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })(req, res, next);
});

app.use(express.json({ limit: '50mb' }));

const UPLOADS_DIR = IS_VERCEL ? path.join(os.tmpdir(), 'veriart_uploads') : path.join(__dirname, 'uploads');
try {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch (err) {
  console.warn('[Storage] Could not create uploads dir:', err.message);
}
app.use('/uploads', express.static(UPLOADS_DIR));

// ─── Database ─────────────────────────────────────────────────────────────────
const REPO_DB_FILE = path.join(__dirname, 'database.json');
const DB_FILE = IS_VERCEL ? path.join(os.tmpdir(), 'veriart_database.json') : REPO_DB_FILE;
const DEFAULT_DB = {
  artworks: [],
  provenance_nodes: []
};

function normalizeDB(raw) {
  const artworks = Array.isArray(raw?.artworks)
    ? raw.artworks
    : Array.isArray(raw?.feed)
      ? raw.feed
      : [];

  // Normalize legacy localhost upload URLs and ensure missing local uploads fallback cleanly
  const cleanedArtworks = artworks.map(item => {
    let preview = typeof item.imagePreview === 'string'
      ? item.imagePreview.replace(/^http:\/\/localhost:3001/, '')
      : '';
    if (preview.startsWith('/uploads/')) {
      const filename = preview.replace(/^\/uploads\//, '');
      if (!fs.existsSync(path.join(UPLOADS_DIR, filename))) {
        preview = '/assets/cyberpunk.png';
      }
    }
    return {
      ...item,
      imagePreview: preview
    };
  });

  return {
    artworks: cleanedArtworks,
    provenance_nodes: Array.isArray(raw?.provenance_nodes) ? raw.provenance_nodes : []
  };
}

if (!fs.existsSync(DB_FILE)) {
  if (IS_VERCEL && fs.existsSync(REPO_DB_FILE)) {
    try {
      const seedRaw = JSON.parse(fs.readFileSync(REPO_DB_FILE, 'utf-8'));
      fs.writeFileSync(DB_FILE, JSON.stringify(normalizeDB(seedRaw), null, 2));
    } catch {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2));
    }
  } else {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2));
  }
  console.log('[DB] Initialized Provenance database at', DB_FILE);
}

const readDB = () => {
  try {
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    return normalizeDB(raw);
  } catch (e) {
    console.error('[DB] Read error:', e);
    return { ...DEFAULT_DB };
  }
};

const writeDB = (data) => {
  const normalized = normalizeDB(data);
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(normalized, null, 2));
  fs.renameSync(tmp, DB_FILE);
};

function saveImage(imageBase64) {
  if (!imageBase64) return '';
  if (!imageBase64.startsWith('data:image')) {
    return imageBase64.replace(/^http:\/\/localhost:3001/, '');
  }
  // On Vercel serverless, keep data URL directly so images never 404 across stateless instances
  if (IS_VERCEL) {
    return imageBase64;
  }
  const matches = imageBase64.match(/^data:image\/([A-Za-z-+/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) return '';
  const ext = matches[1].split('+')[0] === 'jpeg' ? 'jpg' : matches[1].split('+')[0];
  const buffer = Buffer.from(matches[2], 'base64');
  const filename = `art_${Date.now()}_${Math.floor(Math.random() * 9999)}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

// ─── AI Image Generation Cascade (Server-side, zero CORS, multi-provider) ───

async function callGradioSpace(spaceBaseUrl, payloadData, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const callRes = await fetch(`${spaceBaseUrl}/gradio_api/call/infer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: payloadData }),
      signal: controller.signal
    });

    if (!callRes.ok) {
      throw new Error(`Gradio call failed (${callRes.status})`);
    }

    const { event_id } = await callRes.json();
    if (!event_id) {
      throw new Error('Missing Gradio event_id');
    }

    const streamRes = await fetch(`${spaceBaseUrl}/gradio_api/call/infer/${event_id}`, {
      signal: controller.signal
    });

    if (!streamRes.ok) {
      throw new Error(`Gradio stream failed (${streamRes.status})`);
    }

    const sseText = await streamRes.text();
    const lines = sseText.split('\n');
    let isComplete = false;
    let imageUrl = null;

    for (const line of lines) {
      if (line.startsWith('event: complete')) {
        isComplete = true;
      } else if (line.startsWith('event: error')) {
        throw new Error('Gradio inference returned error event');
      } else if (isComplete && line.startsWith('data: ')) {
        const parsed = JSON.parse(line.slice(6));
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        if (first?.url) {
          imageUrl = first.url;
        } else if (first?.path) {
          imageUrl = `${spaceBaseUrl}/gradio_api/file=${first.path}`;
        }
        break;
      }
    }

    if (!imageUrl) {
      throw new Error('No image URL in Gradio response');
    }

    const imgRes = await fetch(imageUrl, { signal: controller.signal });
    if (!imgRes.ok) {
      throw new Error(`Failed to download generated image (${imgRes.status})`);
    }

    const contentType = imgRes.headers.get('content-type') || 'image/webp';
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.byteLength < 1000) {
      throw new Error('Generated image payload too small');
    }

    return {
      dataUrl: `data:${contentType};base64,${buf.toString('base64')}`,
      contentType
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUrlAsDataUrl(url, headers = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      throw new Error(`Unexpected content-type: ${contentType}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 1000) {
      throw new Error('Empty image payload');
    }
    return {
      dataUrl: `data:${contentType};base64,${buf.toString('base64')}`,
      contentType
    };
  } finally {
    clearTimeout(timer);
  }
}

async function generateWithHFInference(prompt, width, height, seed) {
  const token = process.env.HF_API_TOKEN;
  if (!token) throw new Error('HF_API_TOKEN not configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { width, height, seed, num_inference_steps: 4 }
      }),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HF Router HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      dataUrl: `data:${contentType};base64,${buf.toString('base64')}`,
      contentType
    };
  } finally {
    clearTimeout(timer);
  }
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({
    status: 'Provenance Engine Online ✅',
    version: '3.1.0-DNA',
    network: process.env.SOLANA_CLUSTER || 'devnet',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/status', readLimiter, async (req, res) => {
  try {
    const balance = await getSignerBalance();
    res.json({
      online: true,
      blockchain: 'Solana',
      cluster: balance.cluster,
      signerAddress: balance.address,
      signerBalanceSOL: balance.sol,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch blockchain status', detail: err.message });
  }
});

// POST /api/generate-image -> Multi-provider AI Diffusion endpoint
app.post('/api/generate-image', generateLimiter, async (req, res) => {
  const {
    prompt,
    negativePrompt = 'blurry, deformed, bad anatomy, low quality, watermark, text',
    width = 600,
    height = 600,
    seed = 428901,
    modelType = 'flux'
  } = req.body || {};

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  const cleanPrompt = prompt.trim().slice(0, 500);
  // Align dimensions to multiples of 8 (required by diffusion UNet/VAE)
  const w = Math.max(256, Math.min(1024, Math.round(Number(width) / 8) * 8 || 512));
  const h = Math.max(256, Math.min(1024, Math.round(Number(height) / 8) * 8 || 512));
  const numSeed = Math.abs(parseInt(seed, 10) || 428901);

  const providers = [];

  if (process.env.HF_API_TOKEN) {
    providers.push({
      name: 'HF Inference (FLUX.1-schnell)',
      run: () => generateWithHFInference(cleanPrompt, w, h, numSeed)
    });
  }

  if (process.env.POLLINATIONS_API_KEY) {
    providers.push({
      name: 'Pollinations Pro',
      run: () => fetchUrlAsDataUrl(
        `https://gen.pollinations.ai/image/${encodeURIComponent(cleanPrompt)}?width=${w}&height=${h}&seed=${numSeed}&nologo=true`,
        { Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}` }
      )
    });
  }

  if (modelType === 'turbo') {
    providers.push(
      {
        name: 'SD 3.5 Large Turbo',
        run: () => callGradioSpace(
          'https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space',
          [cleanPrompt, String(negativePrompt), numSeed, false, w, h, 0, 4]
        )
      },
      {
        name: 'FLUX.1-schnell',
        run: () => callGradioSpace(
          'https://black-forest-labs-flux-1-schnell.hf.space',
          [cleanPrompt, numSeed, false, w, h, 4]
        )
      },
      {
        name: 'FLUX.1-merged',
        run: () => callGradioSpace(
          'https://multimodalart-flux-1-merged.hf.space',
          [cleanPrompt, numSeed, false, w, h, 3.5, 8]
        )
      }
    );
  } else {
    providers.push(
      {
        name: 'FLUX.1-schnell',
        run: () => callGradioSpace(
          'https://black-forest-labs-flux-1-schnell.hf.space',
          [cleanPrompt, numSeed, false, w, h, 4]
        )
      },
      {
        name: 'FLUX.1-merged',
        run: () => callGradioSpace(
          'https://multimodalart-flux-1-merged.hf.space',
          [cleanPrompt, numSeed, false, w, h, 3.5, 8]
        )
      },
      {
        name: 'SD 3.5 Large Turbo',
        run: () => callGradioSpace(
          'https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space',
          [cleanPrompt, String(negativePrompt), numSeed, false, w, h, 0, 4]
        )
      }
    );
  }

  // Classic Pollinations as final backup
  providers.push({
    name: 'Pollinations Classic',
    run: () => fetchUrlAsDataUrl(
      `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${w}&height=${h}&seed=${numSeed}&nologo=1`,
      { 'User-Agent': 'VeriArt/3.1' },
      15000
    )
  });

  const errors = [];
  for (const provider of providers) {
    try {
      const result = await provider.run();
      return res.json({
        success: true,
        provider: provider.name,
        imageBase64: result.dataUrl,
        width: w,
        height: h,
        seed: numSeed
      });
    } catch (err) {
      console.warn(`[AI Studio] Provider ${provider.name} failed:`, err.message);
      errors.push(`${provider.name}: ${err.message}`);
    }
  }

  res.status(503).json({
    success: false,
    error: 'All AI image providers are currently busy. Please retry in a few seconds.',
    details: errors
  });
});

// GET /api/feed -> returns registered artworks
app.get('/api/feed', readLimiter, (req, res) => {
  try {
    const db = readDB();
    const sorted = [...db.artworks].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read artworks' });
  }
});

// GET /api/artwork/:id/provenance -> returns the full node graph for an artwork
app.get('/api/artwork/:id/provenance', readLimiter, (req, res) => {
  try {
    const db = readDB();
    const artwork = db.artworks.find(a => a.id === req.params.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const nodes = db.provenance_nodes.filter(n => n.artworkId === req.params.id);
    res.json({ artwork, provenanceGraph: nodes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load provenance' });
  }
});

// POST /api/mint -> Register complete provenance graph and anchor root to Solana
app.post(
  '/api/mint',
  mintLimiter,
  mintValidationRules,
  validateRequest,
  async (req, res) => {
    const {
      title,
      artist,
      prompt,
      isPublicPrompt,
      finalImageBase64,
      imageBase64,
      finalAssetHash,
      provenanceRootHash,
      provenanceGraph,
      contributionProfile,
      txHash: clientTxHash,
      txExplorerUrl: clientExplorerUrl,
      signerAddress: clientSignerAddress,
      network: clientNetwork,
      confirmed: clientConfirmed
    } = req.body;

    const rawImage = finalImageBase64 || imageBase64 || '';
    const imageUrl = saveImage(rawImage);
    const artworkId = `art-${Date.now()}`;
    const computedAssetHash = finalAssetHash || (rawImage
      ? '0x' + crypto.createHash('sha256').update(rawImage).digest('hex')
      : '0x' + crypto.createHash('sha256').update(`${title}:${artist}:${Date.now()}`).digest('hex'));
    const effectiveRootHash = provenanceRootHash || computedAssetHash;

    // Anchor to blockchain unless client wallet (Phantom/MetaMask) already anchored on-chain
    let txResult = null;
    let confirmed = false;

    if (clientConfirmed && clientTxHash && !clientTxHash.startsWith('LOCAL-') && !clientTxHash.startsWith('USR-')) {
      txResult = {
        txSignature: clientTxHash,
        explorerUrl: clientExplorerUrl || '',
        provenanceRootHash: effectiveRootHash,
        signerAddress: clientSignerAddress || 'User Wallet',
        confirmed: true,
        network: clientNetwork || 'mainnet'
      };
      confirmed = true;
    } else {
      try {
        console.log(`[Provenance] Anchoring DNA for "${title}"...`);
        txResult = await mintOnChain({
          title,
          artist,
          finalAssetHash: computedAssetHash,
          provenanceRootHash: effectiveRootHash,
          versionCount: provenanceGraph ? provenanceGraph.length : 1,
          aiRatio: contributionProfile?.aiPercentage ?? req.body.aiRatio ?? 0
        });
        confirmed = txResult.confirmed;
        console.log(`[Provenance] ✅ DNA Anchored. TX: ${txResult.txSignature}`);
      } catch (chainErr) {
        console.error('[Provenance] Blockchain error:', chainErr.message);
        txResult = {
          txSignature: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
          explorerUrl: '',
          provenanceRootHash: effectiveRootHash,
          signerAddress: 'pending',
          confirmed: false,
          network: process.env.SOLANA_CLUSTER || 'devnet'
        };
      }
    }

    const newArtwork = {
      id: artworkId,
      title: title.trim(),
      artist: artist.trim().startsWith('@') ? artist.trim() : `@${artist.trim()}`,
      finalAssetHash: computedAssetHash,
      provenanceRootHash: effectiveRootHash,
      txHash: txResult.txSignature,
      txExplorerUrl: txResult.explorerUrl || '',
      signerAddress: txResult.signerAddress,
      confirmed,
      network: txResult.network,
      timestamp: new Date().toISOString(),
      prompt: prompt || '',
      isPublicPrompt: !!isPublicPrompt,
      imagePreview: imageUrl,
      contributionProfile: contributionProfile || {},
      originalityScore: req.body.originalityScore ?? 98
    };

    const db = readDB();
    db.artworks.push(newArtwork);

    if (Array.isArray(provenanceGraph)) {
      provenanceGraph.forEach(node => {
        db.provenance_nodes.push({
          ...node,
          artworkId
        });
      });
    }

    writeDB(db);
    res.status(201).json({ success: true, artwork: newArtwork });
  }
);

// GET /api/verify/:query -> Verify by Solana Tx Signature OR Asset/Root SHA-256 Hash
app.get('/api/verify/:txHash', readLimiter, async (req, res) => {
  const query = req.params.txHash;
  const db = readDB();
  const normalizedQuery = query.toLowerCase();

  const localRecord = db.artworks.find(a =>
    a.txHash === query ||
    (a.finalAssetHash && a.finalAssetHash.toLowerCase() === normalizedQuery) ||
    (a.contentHash && a.contentHash.toLowerCase() === normalizedQuery) ||
    (a.provenanceRootHash && a.provenanceRootHash.toLowerCase() === normalizedQuery) ||
    (a.finalAssetHash && a.finalAssetHash.toLowerCase().replace(/^0x/, '') === normalizedQuery.replace(/^0x/, ''))
  ) || null;

  const targetTx = localRecord?.txHash && !localRecord.txHash.startsWith('LOCAL-') ? localRecord.txHash : query;
  const onChainResult = await verifyOnChain(targetTx);

  res.json({
    verified: onChainResult.verified,
    onChain: onChainResult,
    localRecord,
    checkedAt: new Date().toISOString()
  });
});

// ─── Production Static Frontend Serving (dist/) when not on Vercel ────────────
if (!IS_VERCEL) {
  const DIST_DIR = path.join(__dirname, 'dist');
  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        status: 'Provenance Engine Online ✅ (API Mode — run `npm run build` to serve frontend)',
        version: '3.1.0-DNA',
        network: process.env.SOLANA_CLUSTER || 'devnet'
      });
    });
  }
}

app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ error: 'Internal server error' });
});

if (!IS_VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n🔗 VeriArt Provenance DNA Engine v3.1`);
    console.log(`✅ Running on port ${PORT}`);
    console.log(`⛓️  Blockchain: Solana ${(process.env.SOLANA_CLUSTER || 'devnet').toUpperCase()}`);
  });
}

export default app;
