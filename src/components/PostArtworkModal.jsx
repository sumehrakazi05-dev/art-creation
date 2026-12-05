import React, { useState, useRef } from 'react';
import { X, Upload, ImagePlus, User, FileText, Eye, EyeOff, Sparkles, CheckCircle2, Loader, Lock, Globe } from 'lucide-react';
import { compressImageDataUrl, hashFile } from '../utils/crypto';

export default function PostArtworkModal({ onClose, onPosted }) {
  const [step, setStep] = useState(1); // 1 = upload, 2 = details, 3 = success
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [isPublicPrompt, setIsPublicPrompt] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [postedItem, setPostedItem] = useState(null);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  // --- File handling ---
  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB.');
      return;
    }
    setError('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target.result);
      setStep(2);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);

  // --- Post to Feed ---
  const handlePost = async () => {
    if (!title.trim()) { setError('Please enter a title for your artwork.'); return; }
    if (!artistName.trim()) { setError('Please enter your artist name or handle.'); return; }
    setError('');
    setIsPosting(true);

    try {
      const uploadPreview = await compressImageDataUrl(imagePreview);
      const assetHash = imageFile ? '0x' + (await hashFile(imageFile)) : undefined;

      const res = await fetch('/api/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          artist: artistName.startsWith('@') ? artistName.trim() : `@${artistName.trim()}`,
          prompt: prompt.trim() || 'No prompt provided',
          isPublicPrompt,
          finalImageBase64: uploadPreview,
          finalAssetHash: assetHash,
          aiRatio: 0,
          originalityScore: 95,
          txHash: `USR-${Date.now().toString(36).toUpperCase()}`
        })
      });

      const data = await res.json();
      const created = data.artwork || data.post;
      if (data.success && created) {
        setPostedItem(created);
        setStep(3);
        onPosted && onPosted(created);
      } else {
        throw new Error(data.error || 'Server rejected the post.');
      }
    } catch (err) {
      setError('Failed to post artwork. Make sure the backend server is running.');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(5, 8, 20, 0.88)', backdropFilter: 'blur(16px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="glass-panel"
        style={{
          maxWidth: '560px', width: '100%', padding: 0,
          border: '1px solid rgba(0, 242, 254, 0.25)',
          boxShadow: 'var(--shadow-glow-cyan), 0 30px 80px rgba(0,0,0,0.7)',
          animation: 'fadeIn 0.25s ease',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'linear-gradient(135deg, rgba(0,242,254,0.08) 0%, rgba(121,40,202,0.08) 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #00f2fe, #7928ca)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ImagePlus size={20} color="#fff" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', color: '#fff', margin: 0 }}>Post Artwork to Feed</h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Share your creation with the community</p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.4rem', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
            <X size={18} />
          </button>
        </div>

        {/* Step Indicator */}
        {step < 3 && (
          <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {[{ n: 1, label: 'Upload Image' }, { n: 2, label: 'Add Details' }].map(({ n, label }) => (
              <React.Fragment key={n}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '50%', fontSize: '0.72rem', fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: step >= n ? 'linear-gradient(135deg, #00f2fe, #4facfe)' : 'rgba(255,255,255,0.1)',
                    color: step >= n ? '#050b14' : 'var(--text-muted)'
                  }}>{n}</div>
                  <span style={{ fontSize: '0.78rem', color: step === n ? '#fff' : 'var(--text-muted)', fontWeight: step === n ? 600 : 400 }}>{label}</span>
                </div>
                {n < 2 && <div style={{ flex: 1, height: '1px', background: step > n ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)' }} />}
              </React.Fragment>
            ))}
          </div>
        )}

        <div style={{ padding: '1.5rem' }}>

          {/* ===== STEP 1: Upload ===== */}
          {step === 1 && (
            <div>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.18)'}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '3.5rem 2rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: isDragging ? 'rgba(0,242,254,0.06)' : 'rgba(0,0,0,0.25)',
                  transition: 'all 0.2s ease',
                  marginBottom: '1rem'
                }}
              >
                <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'rgba(0,242,254,0.12)', border: '1px solid rgba(0,242,254,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                  <Upload size={26} color="var(--accent-cyan)" />
                </div>
                <p style={{ fontSize: '1rem', color: '#fff', fontWeight: 600, margin: '0 0 0.4rem 0' }}>
                  {isDragging ? 'Drop it here!' : 'Drag & Drop your artwork here'}
                </p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 1.25rem 0' }}>
                  or click to browse your files
                </p>
                <span style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--radius-full)', padding: '0.35rem 1rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  PNG • JPG • WEBP • GIF — Max 10MB
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
              {error && <p style={{ color: '#ff6b6b', fontSize: '0.82rem', textAlign: 'center', marginTop: '0.5rem' }}>{error}</p>}
            </div>
          )}

          {/* ===== STEP 2: Details ===== */}
          {step === 2 && (
            <div>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                {/* Image preview */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img
                    src={imagePreview}
                    alt="preview"
                    style={{ width: '90px', height: '90px', objectFit: 'cover', borderRadius: '10px', border: '1px solid rgba(0,242,254,0.3)' }}
                  />
                  <button
                    type="button"
                    onClick={() => { setStep(1); setImagePreview(null); setImageFile(null); }}
                    style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ff0080', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}
                  >
                    <X size={11} />
                  </button>
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', margin: '0 0 0.3rem 0', fontWeight: 600 }}>✓ Image Ready</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>{imageFile?.name}</p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>{imageFile ? (imageFile.size / 1024).toFixed(1) + ' KB' : ''}</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Title */}
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.4rem' }}>
                    <FileText size={13} /> Artwork Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Cyberpunk Dragon at Midnight"
                    style={{ width: '100%', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--radius-sm)', padding: '0.7rem 1rem', color: '#fff', fontFamily: 'var(--font-body)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Artist Name */}
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.4rem' }}>
                    <User size={13} /> Your Artist Name / Handle *
                  </label>
                  <input
                    type="text"
                    value={artistName}
                    onChange={e => setArtistName(e.target.value)}
                    placeholder="e.g. @your_handle or Your Name"
                    style={{ width: '100%', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--radius-sm)', padding: '0.7rem 1rem', color: '#fff', fontFamily: 'var(--font-body)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Prompt */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      <Sparkles size={13} /> AI Prompt Used <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsPublicPrompt(!isPublicPrompt)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 600, color: isPublicPrompt ? 'var(--accent-cyan)' : 'var(--accent-purple)' }}
                    >
                      {isPublicPrompt ? <Globe size={13} /> : <Lock size={13} />}
                      {isPublicPrompt ? 'Public' : 'Private'}
                    </button>
                  </div>
                  <textarea
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    placeholder="Describe the AI prompt you used to generate this artwork..."
                    rows={2}
                    style={{ width: '100%', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--radius-sm)', padding: '0.7rem 1rem', color: '#fff', fontFamily: 'var(--font-body)', fontSize: '0.9rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                    {isPublicPrompt ? '🌍 Your prompt will be visible to everyone on the feed.' : '🔒 Prompt will be stored privately on-chain.'}
                  </p>
                </div>
              </div>

              {error && <p style={{ color: '#ff6b6b', fontSize: '0.82rem', marginTop: '0.75rem' }}>{error}</p>}

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn-outline" onClick={() => setStep(1)} style={{ fontSize: '0.85rem' }}>
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handlePost}
                  disabled={isPosting}
                  style={{ flex: 1, fontSize: '0.95rem', justifyContent: 'center' }}
                >
                  {isPosting
                    ? <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> Posting...</>
                    : <><Sparkles size={16} /> Post to Community Feed</>
                  }
                </button>
              </div>
            </div>
          )}

          {/* ===== STEP 3: Success ===== */}
          {step === 3 && postedItem && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(0,230,118,0.15)', border: '2px solid rgba(0,230,118,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto' }}>
                <CheckCircle2 size={32} color="#00e676" />
              </div>
              <h3 style={{ fontSize: '1.3rem', color: '#00e676', marginBottom: '0.5rem' }}>Artwork Posted! 🎉</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                <strong style={{ color: '#fff' }}>{postedItem.title}</strong> by{' '}
                <span style={{ color: 'var(--accent-cyan)' }}>{postedItem.artist}</span> is now live on the community feed.
              </p>

              {/* Mini preview */}
              <img
                src={imagePreview}
                alt="posted artwork"
                style={{ width: '120px', height: '120px', objectFit: 'cover', borderRadius: '12px', border: '2px solid rgba(0,230,118,0.4)', marginBottom: '1.5rem', boxShadow: '0 0 20px rgba(0,230,118,0.2)' }}
              />

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button type="button" className="btn-outline" onClick={onClose} style={{ fontSize: '0.85rem' }}>
                  Close
                </button>
                <button type="button" className="btn-primary" onClick={onClose} style={{ fontSize: '0.85rem' }}>
                  <Sparkles size={15} /> View on Feed
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
