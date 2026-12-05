import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Palette, Sparkles, Sliders, Eye, EyeOff, ShieldCheck, Cpu, RefreshCw, Wand2, ArrowRight, Paintbrush } from 'lucide-react';
import { calculateDHash, analyzeOriginality } from '../utils/computerVision';
import { sha256, generateProvenanceHash } from '../utils/crypto';

const STYLE_PRESETS = [
  {
    id: 'flux-realism',
    name: '8K Hyper-Realism',
    model: 'flux',
    promptSuffix: 'photorealistic, 8k raw photo, Hasselblad 85mm, studio lighting',
    fallbackImg: '/assets/photorealistic.png',
    accent: '#00f2fe',
    category: 'Realism'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon Metropolis',
    model: 'flux',
    promptSuffix: 'cyberpunk city, neon volumetric lights, octane render, 8k ray tracing',
    fallbackImg: '/assets/cyberpunk.png',
    accent: '#00f2fe',
    category: 'Sci-Fi'
  },
  {
    id: 'dark-fantasy',
    name: 'Mythic Dark Fantasy',
    model: 'flux',
    promptSuffix: 'epic dark fantasy, mystical glowing runes, dramatic chiaroscuro, 8k',
    fallbackImg: '/assets/fantasy.png',
    accent: '#ff0055',
    category: 'Fantasy'
  },
  {
    id: 'anime-ghibli',
    name: 'Studio Ghibli & Shinkai',
    model: 'flux',
    promptSuffix: 'Studio Ghibli anime aesthetic, vibrant scenery, Makoto Shinkai sky, 4k',
    fallbackImg: '/assets/anime.png',
    accent: '#89f7fe',
    category: 'Anime'
  },
  {
    id: 'renaissance-oil',
    name: 'Classical Renaissance Oil',
    model: 'flux',
    promptSuffix: 'classical Renaissance oil painting, Rembrandt lighting, museum fine art',
    fallbackImg: '/assets/fantasy.png',
    accent: '#d4af37',
    category: 'Fine Art'
  },
  {
    id: 'surrealism-dali',
    name: 'Surrealist Dreamscape',
    model: 'flux',
    promptSuffix: 'surrealist Salvador Dali style, dreamscape, floating geometry, vivid art',
    fallbackImg: '/assets/photorealistic.png',
    accent: '#ff7700',
    category: 'Fine Art'
  },
  {
    id: 'ukiyo-e',
    name: 'Japanese Ukiyo-e Woodblock',
    model: 'flux',
    promptSuffix: 'Japanese Ukiyo-e woodblock print, Hokusai sumi-e ink, Edo art',
    fallbackImg: '/assets/anime.png',
    accent: '#e63946',
    category: 'Fine Art'
  },
  {
    id: 'isometric-3d',
    name: '3D Isometric Voxel World',
    model: 'flux',
    promptSuffix: '3D isometric diorama, Blender Cycles 3D render, tilt-shift, 8k',
    fallbackImg: '/assets/cyberpunk.png',
    accent: '#06d6a0',
    category: '3D / Digital'
  },
  {
    id: 'cinematic-scifi',
    name: 'Cinematic Sci-Fi Film (Arri 65)',
    model: 'flux',
    promptSuffix: 'cinematic sci-fi film still, Arri 65, anamorphic flare, 8k movie render',
    fallbackImg: '/assets/cyberpunk.png',
    accent: '#3a86ff',
    category: 'Sci-Fi'
  },
  {
    id: 'charcoal-sketch',
    name: 'Expressive Ink & Charcoal',
    model: 'flux',
    promptSuffix: 'charcoal sketch, ink splatter, cross-hatching, high-contrast black white',
    fallbackImg: '/assets/fantasy.png',
    accent: '#f8f9fa',
    category: 'Sketch'
  }
];

const ASPECT_RATIOS = [
  { label: '1:1 Square (1024×1024)', width: 1024, height: 1024, displayW: 600, displayH: 600 },
  { label: '16:9 Landscape (1280×720)', width: 1280, height: 720, displayW: 640, displayH: 360 },
  { label: '9:16 Portrait (720×1280)', width: 720, height: 1280, displayW: 360, displayH: 640 }
];

export default function AiStudio({ onArtCreated, currentNetwork }) {
  const [prompt, setPrompt] = useState('Cybernetic bioluminescent dragon soaring over neon city at midnight');
  const [selectedStyle, setSelectedStyle] = useState('flux-realism');
  const [selectedRatio, setSelectedRatio] = useState(0); // index in ASPECT_RATIOS
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [modelType, setModelType] = useState('flux'); // 'flux' | 'turbo'
  const [negativePrompt, setNegativePrompt] = useState('blurry, deformed, bad anatomy, low quality, artifacts, watermark, text');
  const [isPublicPrompt, setIsPublicPrompt] = useState(true);
  const [aiRatio, setAiRatio] = useState(100);
  const [seed, setSeed] = useState(428901);
  const [isGenerating, setIsGenerating] = useState(false);

  const [generatedDataUrl, setGeneratedDataUrl] = useState('/assets/cyberpunk.png');
  const [generatedFile, setGeneratedFile] = useState(null);
  const [cvAnalysis, setCvAnalysis] = useState(null);
  const [genError, setGenError] = useState('');
  const [activeProvider, setActiveProvider] = useState('');
  
  // Provenance DNA State
  const [provenanceGraph, setProvenanceGraph] = useState([]);
  
  const canvasRef = useRef(null);
  const baseImgRef = useRef(null); // stores the pure image for edits
  const abortControllerRef = useRef(null);
  const requestSeqRef = useRef(0);

  const categories = ['All', 'Realism', 'Sci-Fi', 'Fantasy', 'Anime', 'Fine Art', '3D / Digital', 'Sketch'];
  const filteredPresets = selectedCategory === 'All' 
    ? STYLE_PRESETS 
    : STYLE_PRESETS.filter(s => s.category === selectedCategory);

  const generateArt = useCallback(async (customPrompt = null, customStyleId = null, customSeed = null) => {
    const reqId = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setGenError('');
    setProvenanceGraph([]);

    const activeStyleId = typeof customStyleId === 'string' ? customStyleId : selectedStyle;
    const activePromptText = typeof customPrompt === 'string' ? customPrompt : prompt;
    const activeSeed = typeof customSeed === 'number' ? customSeed : seed;
    const style = STYLE_PRESETS.find(s => s.id === activeStyleId) || STYLE_PRESETS[0];
    const ratio = ASPECT_RATIOS[selectedRatio] || ASPECT_RATIOS[0];
    
    // Clean, high-impact prompt engineering tailored for diffusion models
    const safePrompt = (activePromptText || 'Cybernetic bioluminescent dragon soaring over neon city at midnight').trim();
    const fullPrompt = `${safePrompt}, in the style of ${style.name}, ${style.promptSuffix}`;

    try {
      const timeoutId = setTimeout(() => controller.abort(), 50000);
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          negativePrompt,
          width: ratio.displayW,
          height: ratio.displayH,
          seed: activeSeed,
          modelType
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (reqId !== requestSeqRef.current) return;

      const data = await res.json();
      if (!res.ok || !data.success || !data.imageBase64) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to decode generated image'));
        img.src = data.imageBase64;
      });

      if (reqId !== requestSeqRef.current) return;

      setActiveProvider(data.provider || 'FLUX.1');
      baseImgRef.current = img;
      await renderImageToCanvas(img, style, ratio, fullPrompt, null, activeSeed);
    } catch (err) {
      if (err.name === 'AbortError' || reqId !== requestSeqRef.current) return;
      console.warn('AI generation note:', err.message);
      setGenError(err.message || 'AI generation service temporarily busy.');
      setActiveProvider('Theme Fallback');
      loadFallback(style, ratio, fullPrompt, activeSeed);
    }
  }, [prompt, negativePrompt, selectedStyle, selectedRatio, seed, modelType]);

  const loadFallback = (style, ratio, fullPrompt, activeSeed = seed) => {
    const fallback = new Image();
    fallback.crossOrigin = 'Anonymous';
    fallback.onload = () => {
      baseImgRef.current = fallback;
      renderImageToCanvas(fallback, style, ratio, fullPrompt, null, activeSeed);
    };
    fallback.onerror = () => {
      // Procedural canvas fallback if local asset missing
      const width = ratio.displayW;
      const height = ratio.displayH;
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#0a0e1c');
      grad.addColorStop(0.5, style.accent || '#1a1030');
      grad.addColorStop(1, '#050814');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      
      renderImageToCanvas(canvas, style, ratio, fullPrompt, null, activeSeed);
    };
    fallback.src = style.fallbackImg;
  };

  const renderImageToCanvas = async (imgElement, style, ratio, fullPrompt, applyFilter = null, activeSeed = seed) => {
    const width = ratio.displayW;
    const height = ratio.displayH;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (applyFilter) {
      ctx.filter = applyFilter;
    } else {
      ctx.filter = 'none';
    }

    ctx.drawImage(imgElement, 0, 0, width, height);
    ctx.filter = 'none';

    // Signature Telemetry Badge
    ctx.fillStyle = 'rgba(7, 9, 19, 0.82)';
    ctx.fillRect(15, height - 60, width - 30, 45);
    ctx.strokeStyle = style.accent || '#d4af37';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(15, height - 60, width - 30, 45);

    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(`VERIART DNA • ${style.name.toUpperCase()}`, 25, height - 35);

    ctx.font = '11px monospace';
    ctx.fillStyle = style.accent || '#00f2fe';
    ctx.textAlign = 'right';
    ctx.fillText(`Theme: ${style.category} | Seed: ${activeSeed}`, width - 25, height - 35);

    const dataUrl = canvas.toDataURL('image/png');
    setGeneratedDataUrl(dataUrl);

    const blob = dataURItoBlob(dataUrl);
    const file = new File([blob], `veriart_${style.id}_${activeSeed}.png`, { type: 'image/png' });
    setGeneratedFile(file);

    // Originality Check
    const dHash = calculateDHash(canvas);
    const cvRes = analyzeOriginality(dHash);
    setCvAnalysis(cvRes);

    // Cryptographic Provenance Event
    const assetHash = await sha256(dataUrl);
    const timestamp = new Date().toISOString();
    
    setProvenanceGraph(prev => {
      let parentHash = 'ROOT';
      let actionType = 'AI_GENERATION';
      let metadata = { prompt: fullPrompt, model: `FLUX-AI-${style.id.toUpperCase()}`, seed: activeSeed, ratio: ratio.label };
      
      if (prev.length > 0) {
        parentHash = prev[prev.length - 1].nodeHash;
        actionType = applyFilter ? 'HUMAN_COLOR_EDIT' : 'TRANSFORMATION';
        metadata = { filterApplied: applyFilter || 'none' };
      }

      generateProvenanceHash({ assetHash, parentHash, actionType, timestamp, creatorId: 'user_123', metadata })
        .then(nodeHash => {
          setProvenanceGraph(current => [...current, {
            assetHash,
            parentHash,
            nodeHash,
            actionType,
            timestamp,
            creatorId: 'user_123',
            metadata
          }]);
        });
        
      return prev;
    });

    setIsGenerating(false);
  };

  const handleApplyHumanEdit = () => {
    if (!baseImgRef.current) return;
    setIsGenerating(true);
    setAiRatio(prev => Math.max(10, prev - 30));
    
    const style = STYLE_PRESETS.find(s => s.id === selectedStyle) || STYLE_PRESETS[0];
    const ratio = ASPECT_RATIOS[selectedRatio] || ASPECT_RATIOS[0];
    
    const edits = [
      'saturate(160%) contrast(125%) brightness(105%)',
      'hue-rotate(60deg) saturate(140%)',
      'sepia(50%) contrast(135%) brightness(95%)'
    ];
    const filter = edits[provenanceGraph.length % edits.length];
    
    setTimeout(() => {
      renderImageToCanvas(baseImgRef.current, style, ratio, prompt, filter, seed);
    }, 300);
  };

  // Generate initially on mount (with clean abort on StrictMode unmount)
  useEffect(() => {
    generateArt();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleStyleSelect = (styleId) => {
    setSelectedStyle(styleId);
    generateArt(prompt, styleId, seed);
  };

  const handleRandomizeSeed = () => {
    const nextSeed = Math.floor(Math.random() * 900000) + 100000;
    setSeed(nextSeed);
    generateArt(prompt, selectedStyle, nextSeed);
  };

  const handleProceedToMint = () => {
    let exportFile = generatedFile;
    if (!exportFile && generatedDataUrl?.startsWith('data:image')) {
      const blob = dataURItoBlob(generatedDataUrl);
      exportFile = new File([blob], `veriart_${selectedStyle}_${seed}.png`, { type: 'image/png' });
    }
    onArtCreated({
      file: exportFile,
      dataUrl: generatedDataUrl,
      prompt,
      isPublicPrompt,
      aiRatio,
      selectedStyle,
      seed,
      cvAnalysis,
      provenanceGraph
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #d4af37 0%, #aa8022 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 15px rgba(212,175,55,0.4)' }}>
            <Palette size={24} color="#050b14" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', color: '#fff', margin: 0 }}>
              Dynamic Provenance <span style={{ color: '#d4af37' }}>Studio</span>
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              State-of-the-Art Generative Diffusion • 10 Unique Art Styles • Real-time Lineage DAG
            </p>
          </div>
        </div>

        {/* AI Model Selector Engine */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', background: 'rgba(0,0,0,0.5)', padding: '0.35rem 0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.1)', maxWidth: '100%' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Model Engine:</span>
          <button
            type="button"
            onClick={() => setModelType('flux')}
            style={{
              background: modelType === 'flux' ? 'linear-gradient(135deg, #00f2fe, #4facfe)' : 'transparent',
              color: modelType === 'flux' ? '#050b14' : '#fff',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            FLUX.1 Ultra (Highest Accuracy)
          </button>
          <button
            type="button"
            onClick={() => setModelType('turbo')}
            style={{
              background: modelType === 'turbo' ? 'linear-gradient(135deg, #ff0080, #7928ca)' : 'transparent',
              color: modelType === 'turbo' ? '#fff' : '#fff',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            SDXL Turbo (Fast)
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
        
        {/* LEFT COLUMN: CONTROLS & PROMPT ENGINE */}
        <div>
          
          {/* Prompt Box */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Generative AI Prompt
              </label>
              
              <button
                type="button"
                onClick={() => setIsPublicPrompt(!isPublicPrompt)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: isPublicPrompt ? 'var(--accent-cyan)' : 'var(--accent-purple)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
              >
                {isPublicPrompt ? <Eye size={14} /> : <EyeOff size={14} />}
                {isPublicPrompt ? 'Public Prompt' : 'Private Hashed Prompt'}
              </button>
            </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Describe what you want to create..."
              style={{
                width: '100%',
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem',
                color: '#fff',
                fontFamily: 'var(--font-body)',
                fontSize: '0.9rem',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Aspect Ratio Selector */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
              Aspect Ratio & Dimensions
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {ASPECT_RATIOS.map((ratio, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedRatio(idx)}
                  style={{
                    flex: 1,
                    minWidth: '120px',
                    background: selectedRatio === idx ? 'rgba(0, 242, 254, 0.15)' : 'rgba(0,0,0,0.3)',
                    border: selectedRatio === idx ? '1px solid var(--accent-cyan)' : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.5rem',
                    color: selectedRatio === idx ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme Category Filter */}
          <div style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Art Style Presets ({STYLE_PRESETS.length} Themes)
              </label>
            </div>
            
            <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', paddingBottom: '0.4rem', marginBottom: '0.5rem' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    background: selectedCategory === cat ? 'rgba(212, 175, 55, 0.2)' : 'rgba(255,255,255,0.05)',
                    border: selectedCategory === cat ? '1px solid #d4af37' : '1px solid transparent',
                    color: selectedCategory === cat ? '#d4af37' : 'var(--text-muted)',
                    borderRadius: 'var(--radius-full)',
                    padding: '0.2rem 0.6rem',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {filteredPresets.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => handleStyleSelect(style.id)}
                  style={{
                    background: selectedStyle === style.id ? 'rgba(0, 242, 254, 0.15)' : 'rgba(0,0,0,0.3)',
                    border: selectedStyle === style.id ? `1px solid ${style.accent}` : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.6rem 0.5rem',
                    color: selectedStyle === style.id ? style.accent : 'var(--text-secondary)',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'center'
                  }}
                >
                  {style.name}
                </button>
              ))}
            </div>
          </div>

          {/* AI vs Human Manual Editing Slider */}
          <div style={{ marginBottom: '1.25rem', background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>AI vs Manual Edit Ratio:</span>
              <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
                {aiRatio}% AI / {100 - aiRatio}% Human Edit
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={aiRatio}
              onChange={(e) => setAiRatio(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
            />
          </div>

          {/* Seed Control & Generate Button */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline"
              onClick={handleRandomizeSeed}
              style={{ padding: '0.75rem 1rem', fontSize: '0.85rem' }}
            >
              <RefreshCw size={16} /> Seed ({seed})
            </button>

            <button
              type="button"
              className="btn-outline"
              onClick={handleApplyHumanEdit}
              disabled={isGenerating || !baseImgRef.current}
              style={{ padding: '0.75rem 1rem', fontSize: '0.85rem' }}
            >
              <Paintbrush size={16} /> Simulate Human Edit
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={() => generateArt()}
              disabled={isGenerating}
              style={{ flex: 1, minWidth: '160px' }}
            >
              <Wand2 size={18} /> {isGenerating ? 'Rendering...' : 'Generate Artwork'}
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: REAL AI ART PREVIEW CONTAINER */}
        <div style={{ textAlign: 'center' }}>
          
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <span>AI Studio Generated Artwork</span>
            {activeProvider && (
              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem', borderRadius: '999px', background: 'rgba(0, 242, 254, 0.12)', border: '1px solid rgba(0, 242, 254, 0.35)', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                {activeProvider}
              </span>
            )}
          </p>

          {genError && (
            <div style={{ padding: '0.5rem', marginBottom: '1rem', background: 'rgba(255,0,0,0.2)', border: '1px solid red', borderRadius: '4px', color: '#ff6b6b', fontSize: '0.8rem' }}>
              Error: {genError} (Showing Fallback Image)
            </div>
          )}

          <div style={{
            background: '#050814',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            border: '2px solid var(--accent-cyan)',
            boxShadow: 'var(--shadow-glow-cyan)',
            minHeight: '300px',
            maxHeight: '350px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '1rem',
            padding: '0.5rem',
            position: 'relative'
          }}>
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Direct High-Resolution AI Image Display */}
            <img
              src={generatedDataUrl || '/assets/cyberpunk.png'}
              alt="Generated AI Artwork"
              style={{
                maxWidth: '100%',
                maxHeight: '330px',
                objectFit: 'contain',
                borderRadius: 'var(--radius-sm)'
              }}
            />

            {isGenerating && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(5, 8, 20, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                  <Sparkles className="pulse-dot" size={32} color="var(--accent-cyan)" style={{ margin: '0 auto 0.5rem auto' }} />
                  <p style={{ color: 'var(--accent-cyan)', fontSize: '0.9rem', fontWeight: 600 }}>Synthesizing FLUX AI Image...</p>
                </div>
              </div>
            )}
          </div>

          {/* Computer Vision Originality Pre-Check Badge */}
          {cvAnalysis && (
            <div style={{
              background: cvAnalysis.isDuplicate ? 'rgba(255,59,48,0.1)' : 'rgba(0, 230, 118, 0.1)',
              border: cvAnalysis.isDuplicate ? '1px solid rgba(255,59,48,0.3)' : '1px solid rgba(0, 230, 118, 0.3)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Computer Vision (dHash 64-bit):</span>
                <span style={{ fontSize: '0.85rem', color: cvAnalysis.isDuplicate ? '#ff3b30' : '#00e676', fontWeight: 700 }}>
                  Originality: {cvAnalysis.originalityScore}%
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#fff', margin: 0 }}>
                {cvAnalysis.verdictMessage}
              </p>
            </div>
          )}

          <button
            type="button"
            className="btn-purple"
            onClick={handleProceedToMint}
            style={{ width: '100%', padding: '0.85rem 1.5rem', fontSize: '1rem' }}
          >
            <ShieldCheck size={20} /> Mint Soulbound Proof of Creation <ArrowRight size={18} />
          </button>

        </div>

      </div>

    </div>
  );
}

function pseudoRandom(seed) {
  let value = seed;
  return function() {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function dataURItoBlob(dataURI) {
  if (!dataURI || !dataURI.includes(',')) {
    return new Blob([], { type: 'image/png' });
  }
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}
