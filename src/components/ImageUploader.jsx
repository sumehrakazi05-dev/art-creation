import React, { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Sparkles, Camera, AlertCircle, FileCheck } from 'lucide-react';
import { createSampleAiImageFile, createSampleHumanImageFile } from '../utils/sampleImages';

export default function ImageUploader({ onImageSelected, isAnalyzing, selectedFile, imagePreview }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      onImageSelected(file, e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const loadSampleAi = () => {
    const file = createSampleAiImageFile();
    processFile(file);
  };

  const loadSampleHuman = () => {
    const file = createSampleHumanImageFile();
    processFile(file);
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
          Upload Image for <span className="text-gradient">AI Detection</span> & <span className="text-gradient-emerald">Blockchain Proof</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: '680px', margin: '0 auto' }}>
          Analyze EXIF tags, Error Level Analysis (ELA), and 2D Frequency Spectrum (FFT) to detect AI generation, then record zero-cost Proof of Creation on Solana Devnet or Polygon Amoy.
        </p>
      </div>

      {/* Drag and Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: isDragOver ? '2px dashed var(--accent-cyan)' : '2px dashed rgba(255, 255, 255, 0.15)',
          borderRadius: 'var(--radius-md)',
          padding: '2.5rem 1.5rem',
          textAlign: 'center',
          background: isDragOver ? 'rgba(0, 242, 254, 0.05)' : 'rgba(0, 0, 0, 0.25)',
          cursor: 'pointer',
          transition: 'all var(--transition-normal)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          style={{ display: 'none' }}
        />

        {isAnalyzing && <div className="scan-beam"></div>}

        {imagePreview ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ position: 'relative', maxWidth: '280px', maxHeight: '240px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
              <img src={imagePreview} alt="Target" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              {isAnalyzing && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(7, 9, 19, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ textAlign: 'center' }}>
                    <Sparkles className="pulse-dot" size={32} color="var(--accent-cyan)" style={{ margin: '0 auto 0.5rem auto' }} />
                    <p style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>Running Neural Forensics...</p>
                  </div>
                </div>
              )}
            </div>

            <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: 0, fontWeight: 600 }}>
                {selectedFile?.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({(selectedFile?.size / 1024 / 1024).toFixed(2)} MB)</span>
              </p>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click or drag to change image</p>
          </div>
        ) : (
          <div>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(0, 242, 254, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto', border: '1px solid rgba(0, 242, 254, 0.25)' }}>
              <UploadCloud size={32} color="var(--accent-cyan)" />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
              Drag & Drop artwork or photograph here
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Supports PNG, JPG, WEBP up to 25MB
            </p>
            <button type="button" className="btn-outline" style={{ fontSize: '0.85rem', padding: '0.5rem 1.25rem' }}>
              Browse File System
            </button>
          </div>
        )}
      </div>

      {/* Quick Test Demo Samples */}
      <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Instant Test Samples:</span>
        <button
          type="button"
          onClick={loadSampleAi}
          className="btn-outline"
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem', borderColor: 'rgba(255, 59, 48, 0.3)', color: '#ff453a', background: 'rgba(255, 59, 48, 0.08)' }}
        >
          <Sparkles size={14} /> Load Synthetic AI Sample
        </button>
        <button
          type="button"
          onClick={loadSampleHuman}
          className="btn-outline"
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.9rem', borderColor: 'rgba(0, 230, 118, 0.3)', color: '#00e676', background: 'rgba(0, 230, 118, 0.08)' }}
        >
          <Camera size={14} /> Load Natural Camera Sample
        </button>
      </div>

    </div>
  );
}
