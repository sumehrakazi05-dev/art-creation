import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, Cpu, Activity, Info, Eye, Database, Code, Sliders } from 'lucide-react';

export default function AiDetector({ analysis, imagePreview, onProceedToProof }) {
  const [activeTab, setActiveTab] = useState('overview');

  if (!analysis) return null;

  const { compositeScore, verdict, verdictLabel, badgeType, summaryText, metadata, elaResults, fftResults, textureResults } = analysis;

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      {/* Top Header & Verdict Banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.5rem',
        paddingBottom: '1.5rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ flex: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span className={`badge ${badgeType}`} style={{ fontSize: '0.85rem', padding: '0.35rem 0.9rem' }}>
              {verdictLabel}
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Confidence: <strong>{compositeScore}%</strong></span>
          </div>

          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.4rem', color: '#fff' }}>
            Forensic Verdict: <span className={compositeScore >= 70 ? 'text-gradient-gold' : compositeScore >= 40 ? 'text-gradient' : 'text-gradient-emerald'}>
              {verdict === 'AI_GENERATED' ? 'Synthetic AI Image' : verdict === 'AI_ASSISTED' ? 'AI Assisted / Retouched' : 'Authentic Natural Creation'}
            </span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            {summaryText}
          </p>
        </div>

        {/* AI Confidence Meter Gauge */}
        <div style={{
          background: 'rgba(0,0,0,0.4)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.5rem',
          textAlign: 'center',
          minWidth: '180px'
        }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>AI Likelihood</p>
          <div style={{
            fontSize: '2.5rem',
            fontFamily: 'var(--font-heading)',
            fontWeight: 800,
            color: compositeScore >= 70 ? '#ff3b30' : compositeScore >= 40 ? '#ffab00' : '#00e676',
            lineHeight: 1
          }}>
            {compositeScore}<span style={{ fontSize: '1.2rem' }}>%</span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', marginTop: '0.5rem', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${compositeScore}%`,
              background: compositeScore >= 70 ? 'linear-gradient(90deg, #ffab00, #ff3b30)' : compositeScore >= 40 ? 'linear-gradient(90deg, #00f2fe, #ffab00)' : 'linear-gradient(90deg, #00f2fe, #00e676)',
              borderRadius: '3px',
              transition: 'width 1s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Forensic Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', margin: '1.5rem 0 1.5rem 0', gap: '0.5rem', overflowX: 'auto' }}>
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Activity size={16} /> Diagnostic Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'ela' ? 'active' : ''}`}
          onClick={() => setActiveTab('ela')}
        >
          <Eye size={16} /> Error Level Analysis (ELA)
        </button>
        <button
          className={`tab-btn ${activeTab === 'fft' ? 'active' : ''}`}
          onClick={() => setActiveTab('fft')}
        >
          <Cpu size={16} /> 2D Frequency Spectrum (FFT)
        </button>
        <button
          className={`tab-btn ${activeTab === 'metadata' ? 'active' : ''}`}
          onClick={() => setActiveTab('metadata')}
        >
          <Code size={16} /> EXIF & C2PA Metadata
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          
          <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <h4 style={{ fontSize: '0.95rem', color: 'var(--accent-cyan)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Code size={16} /> AI Metadata Signature
            </h4>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <p>Software Detected: <strong style={{ color: '#fff' }}>{metadata.detectedSoftware}</strong></p>
              <p style={{ marginTop: '0.35rem' }}>PNG Parameters: <span style={{ color: metadata.detectedParameters ? '#ff3b30' : 'var(--text-muted)' }}>{metadata.detectedParameters ? 'Found prompt string' : 'Clean'}</span></p>
              <p style={{ marginTop: '0.35rem' }}>Camera EXIF Header: <span style={{ color: metadata.hasExif ? '#00e676' : 'var(--text-muted)' }}>{metadata.hasExif ? 'Original EXIF Present' : 'Missing EXIF Headers'}</span></p>
            </div>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <h4 style={{ fontSize: '0.95rem', color: 'var(--accent-purple)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye size={16} /> Compression Variance (ELA)
            </h4>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <p>Mean Error Delta: <strong style={{ color: '#fff' }}>{elaResults?.meanDiff}</strong></p>
              <p style={{ marginTop: '0.35rem' }}>ELA Error Variance: <strong style={{ color: '#fff' }}>{elaResults?.elaVariance}</strong></p>
              <p style={{ marginTop: '0.35rem' }}>Inpainting Assessment: <span style={{ color: elaResults?.elaVariance > 18 ? '#ffab00' : '#00e676' }}>{elaResults?.elaVariance > 18 ? 'High Non-Uniformity' : 'Normal Compression Curve'}</span></p>
            </div>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <h4 style={{ fontSize: '0.95rem', color: 'var(--accent-emerald)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={16} /> Spectral Grid Frequency
            </h4>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <p>Grid Artifact Score: <strong style={{ color: '#fff' }}>{fftResults?.gridArtifactScore} / 100</strong></p>
              <p style={{ marginTop: '0.35rem' }}>High-Freq Ratio: <strong style={{ color: '#fff' }}>{fftResults?.gridPowerRatio}</strong></p>
              <p style={{ marginTop: '0.35rem' }}>Diffusion Grid Anomaly: <span style={{ color: fftResults?.gridArtifactScore > 40 ? '#ff3b30' : '#00e676' }}>{fftResults?.gridArtifactScore > 40 ? 'Neural Upscale Spikes' : 'Clean Spectrum'}</span></p>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: ELA HEATMAP */}
      {activeTab === 'ela' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Original Image View</p>
              <div style={{ background: '#000', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={imagePreview} alt="Original" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', marginBottom: '0.5rem', fontWeight: 600 }}>ELA Heatmap View (18x Error Scaling)</p>
              <div style={{ background: '#000', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--accent-cyan)', height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={elaResults?.elaDataUrl} alt="ELA" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
              </div>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.3)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)' }}>
            <strong>How ELA Works:</strong> Error Level Analysis resaves the image at 70% quality and calculates the error difference. Natural camera photos show uniform error brightness across textures, whereas AI generated images or pasted regions show bright uneven contrast spikes.
          </p>
        </div>
      )}

      {/* TAB 3: 2D FFT FREQUENCY SPECTRUM */}
      {activeTab === 'fft' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--accent-purple)', marginBottom: '0.5rem', fontWeight: 600 }}>2D FFT Magnitude Spectrum (128x128 Grid)</p>
              <div style={{ background: '#000', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--accent-purple)', width: '220px', height: '220px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-glow-purple)' }}>
                <img src={fftResults?.fftDataUrl} alt="FFT" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
              </div>
            </div>
            <div style={{ flex: 1, minWidth: '260px' }}>
              <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Frequency Domain Analysis</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                Generative AI models (GANs, Stable Diffusion, Midjourney) produce microscopic periodic grid artifacts during upscaling that manifest as distinct star/cross patterns or bright high-frequency dots in the 2D Fourier spectrum.
              </p>
              <div style={{ background: 'rgba(0,0,0,0.4)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontSize: '0.85rem', color: '#fff', margin: 0 }}>
                  Grid Power Ratio: <span style={{ color: 'var(--accent-cyan)' }}>{fftResults?.gridPowerRatio}</span>
                </p>
                <p style={{ fontSize: '0.85rem', color: '#fff', margin: '0.35rem 0 0 0' }}>
                  Checkerboard Artifacts: <span style={{ color: fftResults?.gridArtifactScore > 40 ? '#ff3b30' : '#00e676' }}>{fftResults?.gridArtifactScore > 40 ? 'Detected' : 'Not Detected'}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: METADATA */}
      {activeTab === 'metadata' && (
        <div style={{ background: 'rgba(0,0,0,0.4)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h4 style={{ fontSize: '1rem', marginBottom: '0.75rem', color: 'var(--accent-cyan)' }}>Image Binary Metadata Dump</h4>
          <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.85rem' }}>
            <div><span style={{ color: 'var(--text-muted)' }}>AI Software Signatures:</span> <span style={{ color: '#fff' }}>{metadata.detectedSoftware}</span></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Camera EXIF Marker:</span> <span style={{ color: '#fff' }}>{metadata.hasExif ? 'Camera Metadata Present' : 'No Standard Camera EXIF'}</span></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Prompt Parameters Chunk:</span> <span style={{ color: '#fff' }}>{metadata.detectedParameters || 'None'}</span></div>
            <div>
              <p style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Binary Header Hex Sample:</p>
              <div className="code-text" style={{ padding: '0.5rem', wordBreak: 'break-all' }}>
                {metadata.rawHeaderSample}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action to Proceed to Proof of Creation */}
      <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', color: '#fff', margin: 0 }}>Register Immutable Proof of Creation</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
            Generate cryptographic SHA-256 hash & record on zero-cost blockchain ledger with IPFS certificate.
          </p>
        </div>
        <button
          type="button"
          className="btn-purple"
          onClick={onProceedToProof}
          style={{ fontSize: '0.95rem' }}
        >
          <ShieldCheck size={18} /> Anchor on Free Blockchain Ledger
        </button>
      </div>

    </div>
  );
}
