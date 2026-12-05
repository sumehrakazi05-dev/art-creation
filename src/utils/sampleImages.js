/**
 * Sample image generators for quick testing
 */

// Generate an AI-styled sample canvas image (Cyberpunk Neon Portrait with synthetic prompt metadata)
export function createSampleAiImageFile() {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  // Futuristic AI Cyberpunk background gradient
  const grad = ctx.createLinearGradient(0, 0, 600, 600);
  grad.addColorStop(0, '#0f0c29');
  grad.addColorStop(0.5, '#302b63');
  grad.addColorStop(1, '#24243e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 600, 600);

  // Synthetic glowing circles
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(150 + i * 80, 200 + (i % 2) * 100, 80 - i * 10, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 242, 254, 0.4)' : 'rgba(121, 40, 202, 0.4)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#00f2fe';
    ctx.stroke();
  }

  // Artificial sharp grid pattern (Diffusion artifact simulation)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 600; x += 15) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }

  // Add text watermark
  ctx.font = 'bold 28px Outfit, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('SYNTHETIC AI PORTRAIT', 300, 300);
  ctx.font = '14px Fira Code, monospace';
  ctx.fillStyle = '#00f2fe';
  ctx.fillText('Prompt: Cyberpunk android, Midjourney v6, highly detailed', 300, 340);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = dataURItoBlob(dataUrl);
  return new File([blob], 'ai_generated_cyberpunk_portrait.png', {
    type: 'image/png',
    lastModified: Date.now()
  });
}

// Generate a Natural Camera Sample Image
export function createSampleHumanImageFile() {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  // Natural warm sunset landscape gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 600);
  grad.addColorStop(0, '#ff7e5f');
  grad.addColorStop(0.6, '#feb47b');
  grad.addColorStop(1, '#2c3e50');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 600, 600);

  // Natural mountains silhouette
  ctx.fillStyle = '#1a252f';
  ctx.beginPath();
  ctx.moveTo(0, 450);
  ctx.lineTo(150, 320);
  ctx.lineTo(280, 420);
  ctx.lineTo(450, 290);
  ctx.lineTo(600, 460);
  ctx.lineTo(600, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();

  // Natural organic sun
  ctx.beginPath();
  ctx.arc(450, 240, 45, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Add text overlay
  ctx.font = 'bold 26px Outfit, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('NATURAL SUNSET PHOTO', 300, 520);
  ctx.font = '14px Inter, sans-serif';
  ctx.fillStyle = '#feb47b';
  ctx.fillText('Shot on Canon EOS R5 | 50mm f/1.8 | ISO 100', 300, 550);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const blob = dataURItoBlob(dataUrl);
  return new File([blob], 'natural_sunset_landscape_photo.jpg', {
    type: 'image/jpeg',
    lastModified: Date.now() - 86400000 * 30
  });
}

function dataURItoBlob(dataURI) {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}
