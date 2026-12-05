/**
 * Core Cryptography and Provenance Engine Utilities (Frontend)
 */

// 1. Canonical Serialization
// Ensures that object keys are sorted alphabetically before stringifying,
// guaranteeing that identical objects produce the exact same JSON string.
export function canonicalSerialize(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    return `[${obj.map(canonicalSerialize).join(',')}]`;
  }

  const sortedKeys = Object.keys(obj).sort();
  const parts = sortedKeys.map(key => {
    return `"${key}":${canonicalSerialize(obj[key])}`;
  });

  return `{${parts.join(',')}}`;
}

// 2. SHA-256 Hashing (Web Crypto API)
// Used to detect exact binary modifications in the creation graph.
export async function sha256(data) {
  const str = typeof data === 'string' ? data : canonicalSerialize(data);
  const buffer = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function hashFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const hashBuffer = await crypto.subtle.digest('SHA-256', e.target.result);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      resolve(hashArray.map(b => b.toString(16).padStart(2, '0')).join(''));
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// 3. Provenance Hash (Graph Node Hashing)
// Links a node cryptographically to its parent to prevent history tampering.
export async function generateProvenanceHash({ assetHash, parentHash, actionType, timestamp, creatorId, metadata }) {
  const payload = {
    assetHash,
    parentHash: parentHash || 'ROOT',
    actionType,
    timestamp,
    creatorId,
    metadata
  };
  
  const serialized = canonicalSerialize(payload);
  return await sha256(serialized);
}

// 4. Difference Hash (dHash) - Perceptual Hashing
// Used to detect visually similar images, re-compressions, or resizes.
// Converts to 9x8, grayscale, and computes horizontal gradients.
export async function calculatePHash(imageElement) {
  return new Promise((resolve) => {
    const width = 9;
    const height = 8;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    // Draw and shrink image
    ctx.drawImage(imageElement, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height).data;

    let hash = '';
    
    // Convert to grayscale and compare adjacent pixels
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        const rightIdx = (y * width + (x + 1)) * 4;

        // Luminance
        const leftLum = 0.299 * imgData[idx] + 0.587 * imgData[idx+1] + 0.114 * imgData[idx+2];
        const rightLum = 0.299 * imgData[rightIdx] + 0.587 * imgData[rightIdx+1] + 0.114 * imgData[rightIdx+2];

        // 1 if left is brighter than right, else 0
        hash += leftLum > rightLum ? '1' : '0';
      }
    }

    // Convert binary string to hex (64 bits -> 16 hex chars)
    let hexHash = '';
    for (let i = 0; i < hash.length; i += 4) {
      const nibble = hash.substring(i, i + 4);
      hexHash += parseInt(nibble, 2).toString(16);
    }

    resolve(hexHash);
  });
}

// Hamming Distance for pHash comparison
export function calculateHammingDistance(hash1, hash2) {
  if (!hash1 || !hash2 || hash1.length !== hash2.length) return 64; // Max distance
  
  let distance = 0;
  for (let i = 0; i < hash1.length; i++) {
    const val1 = parseInt(hash1[i], 16);
    const val2 = parseInt(hash2[i], 16);
    // XOR and count bits
    let xor = val1 ^ val2;
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

/**
 * Ensures image data URLs stay under Vercel serverless payload limits (~4.5MB)
 * without altering the original file's SHA-256 digest computed prior to upload.
 */
export async function compressImageDataUrl(dataUrl, maxLength = 1_400_000) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  if (dataUrl.length <= maxLength) return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL('image/jpeg', 0.82);
      resolve(jpeg.length < dataUrl.length ? jpeg : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
