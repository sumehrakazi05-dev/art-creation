/**
 * VeriArt Computer Vision & Originality Engine
 * 1. Perceptual Difference Hashing (dHash 64-bit)
 * 2. Hamming Distance Duplicate & Similarity Checker
 * 3. Steganographic Invisible Watermarking (LSB Pixel Encoder/Decoder)
 */

// Global registry of verified community artworks for duplicate checking
export const ARTWORK_REGISTRY = [
  {
    id: 'art-001',
    title: 'Neon Cyberpunk Valkyrie',
    artist: '@cyber_samurai',
    dHash: 'a1b2c3d4e5f67890',
    txHash: '5K9A...sol',
    timestamp: '2026-08-19T14:20:00Z',
    prompt: 'Cyberpunk valkyrie with glowing neon wings, octane render, 8k',
    isPublicPrompt: true,
    imagePreview: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    aiRatio: 85,
    originalityScore: 98,
    parentTxHash: null
  },
  {
    id: 'art-002',
    title: 'Astronaut in Floating Garden',
    artist: '@cosmic_artist',
    dHash: 'f0e1d2c3b4a59687',
    txHash: '0x7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
    timestamp: '2026-08-18T09:15:00Z',
    prompt: 'Astronaut discovering surreal floating bioluminescent garden, cinematic lighting',
    isPublicPrompt: true,
    imagePreview: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80',
    aiRatio: 90,
    originalityScore: 100,
    parentTxHash: null
  }
];

/**
 * Calculates 64-bit Perceptual Difference Hash (dHash) from Canvas / Image
 */
export function calculateDHash(imageElement) {
  const width = 9;
  const height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageElement, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height).data;
  const grayPixels = new Uint8Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    grayPixels[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }

  let hashBits = '';
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width - 1; x++) {
      const left = grayPixels[y * width + x];
      const right = grayPixels[y * width + (x + 1)];
      hashBits += left > right ? '1' : '0';
    }
  }

  // Convert 64 binary bits to 16-character hex string
  let hexHash = '';
  for (let i = 0; i < 64; i += 4) {
    const nibble = hashBits.substring(i, i + 4);
    hexHash += parseInt(nibble, 2).toString(16);
  }

  return hexHash;
}

/**
 * Computes Hamming Distance between two 64-bit hex dHashes
 */
export function calculateHammingDistance(hex1, hex2) {
  if (!hex1 || !hex2 || hex1.length !== hex2.length) return 64;
  let distance = 0;
  for (let i = 0; i < hex1.length; i++) {
    const val1 = parseInt(hex1[i], 16);
    const val2 = parseInt(hex2[i], 16);
    let xor = val1 ^ val2;
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

/**
 * Computer Vision Originality & Duplicate Analysis Engine
 */
export function analyzeOriginality(targetDHash, registry = ARTWORK_REGISTRY) {
  let minHammingDistance = 64;
  let matchedArt = null;

  for (const art of registry) {
    const dist = calculateHammingDistance(targetDHash, art.dHash);
    if (dist < minHammingDistance) {
      minHammingDistance = dist;
      matchedArt = art;
    }
  }

  // Calculate Originality Score (0-100%)
  // Distance 0..3 = Exact duplicate (>95% match)
  // Distance 4..12 = Minor modification / remix
  // Distance > 16 = Fully unique creation
  let similarityPercent = Math.max(0, Math.round(((64 - minHammingDistance) / 64) * 100));
  let originalityScore = Math.max(5, 100 - similarityPercent);

  let isDuplicate = minHammingDistance <= 4;
  let isDerivative = minHammingDistance > 4 && minHammingDistance <= 14;

  return {
    targetDHash,
    originalityScore,
    similarityPercent,
    isDuplicate,
    isDerivative,
    matchedArt: (isDuplicate || isDerivative) ? matchedArt : null,
    verdictMessage: isDuplicate
      ? `High similarity detected! Matches existing artwork "${matchedArt.title}" by ${matchedArt.artist}.`
      : isDerivative
      ? `Derivative remix detected! References "${matchedArt.title}" by ${matchedArt.artist}.`
      : `Original creation! No duplicate matches found in global database.`
  };
}

/**
 * Embeds Cryptographic Transaction Hash Invisibly using LSB Steganography
 */
export function embedSteganographicWatermark(canvas, txHash) {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imgData.data;

  // Convert txHash string to binary string
  const encoder = new TextEncoder();
  const bytes = encoder.encode('VERIART:' + txHash);
  let binaryStr = '';
  for (let b of bytes) {
    binaryStr += b.toString(2).padStart(8, '0');
  }

  // Embed binary bits in LSB of Red channel
  for (let i = 0; i < binaryStr.length && i * 4 < pixels.length; i++) {
    const bit = parseInt(binaryStr[i], 10);
    pixels[i * 4] = (pixels[i * 4] & 0xFE) | bit; // Clear last bit and set watermark bit
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Decodes Invisible Steganographic Watermark from Canvas
 */
export function decodeSteganographicWatermark(canvas) {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imgData.data;

  let binaryStr = '';
  const maxBits = 500; // Read up to 500 bits

  for (let i = 0; i < maxBits && i * 4 < pixels.length; i++) {
    const bit = pixels[i * 4] & 1;
    binaryStr += bit.toString();
  }

  // Convert binary back to ASCII text
  let decodedText = '';
  for (let i = 0; i < binaryStr.length; i += 8) {
    const byte = parseInt(binaryStr.substr(i, 8), 2);
    if (byte >= 32 && byte <= 126) {
      decodedText += String.fromCharCode(byte);
    }
  }

  if (decodedText.startsWith('VERIART:')) {
    return {
      found: true,
      txHash: decodedText.replace('VERIART:', ''),
      rawDecoded: decodedText
    };
  }

  return { found: false, txHash: null };
}
