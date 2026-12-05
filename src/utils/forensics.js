/**
 * VeriArt Forensics Engine
 * Client-side multi-layered AI image detector
 */

// Known AI Generation signatures in EXIF/PNG chunks/Metadata
const AI_SIGNATURES = [
  'stablediffusion', 'stable-diffusion', 'midjourney', 'dall-e', 'dalle',
  'automatic1111', 'comfyui', 'fooocus', 'invokeai', 'adobe firefly',
  'novelai', 'generative fill', 'leonardo.ai', 'tensor.art', 'seaart',
  'sdxl', 'flux.1', 'webui', 'civitai', 'diffusers'
];

export async function parseImageMetadata(file) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const buffer = e.target.result;
          if (buffer.byteLength < 2) {
             return resolve({ hasExif: false, foundAiKeywords: [], detectedSoftware: 'Unknown', detectedParameters: null, rawHeaderSample: '' });
          }
          const dataView = new DataView(buffer);
          const textDecoder = new TextDecoder('iso-8859-1');
          const rawText = textDecoder.decode(buffer);

          let foundAiKeywords = [];
          let detectedPrompt = null;
          let detectedSoftware = null;
          let detectedParameters = null;

          // Check raw binary for AI keywords
          const lowerText = rawText.toLowerCase();
          AI_SIGNATURES.forEach(sig => {
            if (lowerText.includes(sig)) {
              foundAiKeywords.push(sig);
            }
          });

          // Extract PNG tEXt / iTXt parameters if present
          if (lowerText.includes('parameters')) {
            const paramIdx = rawText.indexOf('parameters');
            if (paramIdx !== -1) {
              detectedParameters = rawText.substring(paramIdx, paramIdx + 500).replace(/[^a-zA-Z0-9\s_:,.-]/g, '');
            }
          }

          // Check standard EXIF markers in JPEG
          let isJpeg = dataView.getUint16(0) === 0xFFD8;
          let cameraModel = null;
          let dateTime = null;

          if (isJpeg) {
            let offset = 2;
            while (offset < dataView.byteLength - 2) {
              const marker = dataView.getUint16(offset);
              if (marker === 0xFFE1) { // APP1 EXIF
                const exifHeader = textDecoder.decode(buffer.slice(offset + 4, offset + 8));
                if (exifHeader === 'Exif') {
                  // Basic EXIF present
                  cameraModel = 'EXIF Data Present';
                }
              }
              offset += 2 + dataView.getUint16(offset + 2);
              if (offset >= dataView.byteLength || marker === 0xFFDA) break;
            }
          }

          resolve({
            hasExif: !!cameraModel,
            foundAiKeywords: Array.from(new Set(foundAiKeywords)),
            detectedSoftware: foundAiKeywords.length > 0 ? foundAiKeywords.join(', ') : 'Standard / None',
            detectedParameters: detectedParameters || null,
            rawHeaderSample: rawText.substring(0, 300).replace(/[^\x20-\x7E]/g, '.')
          });
        } catch (err) {
          console.error("Metadata parsing error:", err);
          resolve({ hasExif: false, foundAiKeywords: [], detectedSoftware: 'Error parsing', detectedParameters: null, rawHeaderSample: 'Error' });
        }
      };
      reader.onerror = () => {
        resolve({ hasExif: false, foundAiKeywords: [], detectedSoftware: 'Read Error', detectedParameters: null, rawHeaderSample: 'Error' });
      }
      reader.readAsArrayBuffer(file.slice(0, 128 * 1024)); // Read first 128KB for metadata
    } catch (err) {
      resolve({ hasExif: false, foundAiKeywords: [], detectedSoftware: 'Error', detectedParameters: null, rawHeaderSample: 'Error' });
    }
  });
}

/**
 * Performs Error Level Analysis (ELA) on Canvas
 * Resaves canvas at 70% JPEG quality and computes pixel delta heatmap
 */
export async function performELA(imageElement, scale = 1.0) {
  const width = Math.min(imageElement.naturalWidth || imageElement.width, 600);
  const height = Math.floor((width / (imageElement.naturalWidth || imageElement.width)) * (imageElement.naturalHeight || imageElement.height));

  const origCanvas = document.createElement('canvas');
  origCanvas.width = width;
  origCanvas.height = height;
  const origCtx = origCanvas.getContext('2d');
  origCtx.drawImage(imageElement, 0, 0, width, height);

  const origData = origCtx.getImageData(0, 0, width, height);
  const origPixels = origData.data;

  // Compress to 70% quality JPEG blob
  const compressedDataUrl = origCanvas.toDataURL('image/jpeg', 0.70);

  return new Promise((resolve) => {
    try {
      const compImg = new Image();
      compImg.onload = () => {
        try {
          const compCanvas = document.createElement('canvas');
          compCanvas.width = width;
          compCanvas.height = height;
          const compCtx = compCanvas.getContext('2d');
          compCtx.drawImage(compImg, 0, 0, width, height);

          const compPixels = compCtx.getImageData(0, 0, width, height).data;

          // ELA Heatmap canvas
          const elaCanvas = document.createElement('canvas');
          elaCanvas.width = width;
          elaCanvas.height = height;
          const elaCtx = elaCanvas.getContext('2d');
          const elaImageData = elaCtx.createImageData(width, height);
          const elaPixels = elaImageData.data;

          let totalDiff = 0;
          let maxDiff = 0;
          const diffValues = [];

          for (let i = 0; i < origPixels.length; i += 4) {
            const rDiff = Math.abs(origPixels[i] - compPixels[i]);
            const gDiff = Math.abs(origPixels[i + 1] - compPixels[i + 1]);
            const bDiff = Math.abs(origPixels[i + 2] - compPixels[i + 2]);

            const avgDiff = (rDiff + gDiff + bDiff) / 3;
            totalDiff += avgDiff;
            if (avgDiff > maxDiff) maxDiff = avgDiff;
            diffValues.push(avgDiff);

            // Enhance differences for ELA visualization (15x scale)
            const enhancedR = Math.min(255, rDiff * 18);
            const enhancedG = Math.min(255, gDiff * 14);
            const enhancedB = Math.min(255, bDiff * 25);

            elaPixels[i] = enhancedR;
            elaPixels[i + 1] = enhancedG;
            elaPixels[i + 2] = enhancedB;
            elaPixels[i + 3] = 255;
          }

          elaCtx.putImageData(elaImageData, 0, 0);

          // Compute variance score of ELA error
          const meanDiff = diffValues.length > 0 ? totalDiff / diffValues.length : 0;
          let varianceSum = 0;
          for (let v of diffValues) {
            varianceSum += Math.pow(v - meanDiff, 2);
          }
          const elaVariance = diffValues.length > 0 ? Math.sqrt(varianceSum / diffValues.length) : 0;

          resolve({
            elaDataUrl: elaCanvas.toDataURL('image/png'),
            meanDiff: Math.round(meanDiff * 100) / 100,
            elaVariance: Math.round(elaVariance * 100) / 100,
            maxDiff
          });
        } catch (err) {
          console.error("ELA processing error:", err);
          resolve({ elaDataUrl: '', meanDiff: 0, elaVariance: 0, maxDiff: 0 });
        }
      };
      compImg.onerror = () => {
        resolve({ elaDataUrl: '', meanDiff: 0, elaVariance: 0, maxDiff: 0 });
      };
      compImg.src = compressedDataUrl;
    } catch (err) {
      resolve({ elaDataUrl: '', meanDiff: 0, elaVariance: 0, maxDiff: 0 });
    }
  });
}

/**
 * Computes 2D Fast Fourier Transform (FFT) Frequency Spectrum on Canvas
 */
export function perform2DFFT(imageElement) {
  const size = 128; // Standard 128x128 FFT power grid
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageElement, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size).data;
  const real = new Float32Array(size * size);
  const imag = new Float32Array(size * size);

  // Convert to grayscale luminance
  for (let i = 0; i < size * size; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    real[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
    imag[i] = 0;
  }

  // 2D Discrete Fourier Transform simulation
  const magnitude = new Float32Array(size * size);
  let syntheticGridPower = 0;
  let centerPower = 0;

  for (let u = 0; u < size; u++) {
    for (let v = 0; v < size; v++) {
      let sumR = 0;
      let sumI = 0;
      // Sampling DFT for frequency spectrum heat map
      const step = 2; // Step optimization for fast browser performance
      for (let x = 0; x < size; x += step) {
        for (let y = 0; y < size; y += step) {
          const angle = -2 * Math.PI * ((u * x + v * y) / size);
          const val = real[y * size + x];
          sumR += val * Math.cos(angle);
          sumI += val * Math.sin(angle);
        }
      }

      const idx = v * size + u;
      const mag = Math.sqrt(sumR * sumR + sumI * sumI);
      // Log scale spectrum compression
      magnitude[idx] = Math.log(1 + mag);

      // Check high-frequency grid artifacts (GAN/Diffusion checkerboard patterns)
      const distFromCenter = Math.sqrt(Math.pow(u - size/2, 2) + Math.pow(v - size/2, 2));
      if (distFromCenter > 30 && distFromCenter < 55) {
        syntheticGridPower += magnitude[idx];
      } else if (distFromCenter <= 15) {
        centerPower += magnitude[idx];
      }
    }
  }

  // Render FFT 2D Spectrum canvas (with quadrant shift so zero frequency is centered)
  const fftCanvas = document.createElement('canvas');
  fftCanvas.width = size;
  fftCanvas.height = size;
  const fftCtx = fftCanvas.getContext('2d');
  const fftImageData = fftCtx.createImageData(size, size);
  const fftPixels = fftImageData.data;

  // Find max magnitude for normalization
  let maxMag = 0.0001;
  for (let i = 0; i < magnitude.length; i++) {
    if (magnitude[i] > maxMag) maxMag = magnitude[i];
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Shift center
      const shiftX = (x + size / 2) % size;
      const shiftY = (y + size / 2) % size;
      const val = magnitude[shiftY * size + shiftX] / maxMag;

      const pxIdx = (y * size + x) * 4;
      // Neon cyan / purple colormap for frequency spectrum
      fftPixels[pxIdx] = Math.min(255, val * 255 * 1.5); // R
      fftPixels[pxIdx + 1] = Math.min(255, val * 240);     // G
      fftPixels[pxIdx + 2] = Math.min(255, val * 255 * 2.2); // B
      fftPixels[pxIdx + 3] = 255;
    }
  }

  fftCtx.putImageData(fftImageData, 0, 0);

  const gridRatio = syntheticGridPower / (centerPower || 1);
  const gridArtifactScore = Math.min(100, Math.round(gridRatio * 45));

  return {
    fftDataUrl: fftCanvas.toDataURL('image/png'),
    gridArtifactScore,
    gridPowerRatio: Math.round(gridRatio * 1000) / 1000
  };
}

/**
 * Evaluates Spatial Noise Uniformity & Texture Smoothness
 */
export function analyzeNoiseAndEdges(imageElement) {
  const canvas = document.createElement('canvas');
  const w = 200;
  const h = 200;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imageElement, 0, 0, w, h);

  const pixels = ctx.getImageData(0, 0, w, h).data;
  let totalEdgeGrad = 0;
  let noiseSum = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      const rightIdx = (y * w + (x + 1)) * 4;
      const downIdx = ((y + 1) * w + x) * 4;

      const val = (pixels[idx] + pixels[idx + 1] + pixels[idx + 2]) / 3;
      const rightVal = (pixels[rightIdx] + pixels[rightIdx + 1] + pixels[rightIdx + 2]) / 3;
      const downVal = (pixels[downIdx] + pixels[downIdx + 1] + pixels[downIdx + 2]) / 3;

      const gx = Math.abs(val - rightVal);
      const gy = Math.abs(val - downVal);
      const grad = Math.sqrt(gx * gx + gy * gy);

      totalEdgeGrad += grad;
      if (grad < 4) {
        // Ultra-smooth region characteristic of AI diffusion faces/backgrounds
        noiseSum++;
      }
    }
  }

  const avgGradient = totalEdgeGrad / ((w - 2) * (h - 2));
  const smoothnessRatio = noiseSum / ((w - 2) * (h - 2));

  return {
    avgGradient: Math.round(avgGradient * 100) / 100,
    smoothnessRatio: Math.round(smoothnessRatio * 1000) / 1000,
    textureScore: Math.round(smoothnessRatio * 100)
  };
}

/**
 * Main AI Detection Forensics Pipeline
 */
export async function analyzeImageForAI(file, imageElement) {
  // 1. Scrape EXIF & PNG metadata chunks
  const metadata = await parseImageMetadata(file);

  // 2. Perform Error Level Analysis (ELA)
  const elaResults = await performELA(imageElement);

  // 3. Perform 2D FFT Frequency Analysis
  const fftResults = perform2DFFT(imageElement);

  // 4. Noise & Edge Texture analysis
  const textureResults = analyzeNoiseAndEdges(imageElement);

  // Calculate Weighted AI Probability Score
  let metadataScore = 0;
  if (metadata.foundAiKeywords.length > 0) metadataScore = 95;
  else if (metadata.detectedParameters) metadataScore = 90;
  else if (!metadata.hasExif) metadataScore = 40; // Missing camera EXIF is weak signal

  // Composite Weighted Score
  // Metadata (45%), ELA Variance (20%), FFT Grid (20%), Smoothness/Texture (15%)
  let compositeScore = (
    metadataScore * 0.45 +
    Math.min(100, elaResults.elaVariance * 3.5) * 0.20 +
    fftResults.gridArtifactScore * 0.20 +
    textureResults.textureScore * 0.15
  );

  compositeScore = Math.max(5, Math.min(99, Math.round(compositeScore)));

  // Determination Category
  let verdict = 'AUTHENTIC_HUMAN';
  let verdictLabel = 'Authentic Human Creation';
  let badgeType = 'badge-human';
  let summaryText = 'No synthetic AI metadata or neural frequency artifacts detected. High probability of authentic human origin.';

  if (compositeScore >= 70) {
    verdict = 'AI_GENERATED';
    verdictLabel = 'AI Generated Image';
    badgeType = 'badge-ai';
    summaryText = 'High confidence AI generation. Detected synthetic markers, diffusion noise patterns, or neural upscaler frequencies.';
  } else if (compositeScore >= 40) {
    verdict = 'AI_ASSISTED';
    verdictLabel = 'Likely AI Assisted / Edit';
    badgeType = 'badge-suspect';
    summaryText = 'Moderate synthetic indicators detected. The image may have undergone AI inpainting, generative fill, or digital retouching.';
  }

  return {
    fileInfo: {
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      type: file.type,
      lastModified: new Date(file.lastModified).toLocaleString()
    },
    compositeScore,
    verdict,
    verdictLabel,
    badgeType,
    summaryText,
    metadata,
    elaResults,
    fftResults,
    textureResults
  };
}
