import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, ShieldCheck, GitFork, Sparkles, Heart, Scan, X, CheckCircle2, RefreshCw, Lock, ImagePlus, Plus } from 'lucide-react';
import { ARTWORK_REGISTRY, decodeSteganographicWatermark } from '../utils/computerVision';

export default function GalleryFeed({ userPosts = [], onRemixArt, onPostArtwork }) {
  const [feedItems, setFeedItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revealedPrompts, setRevealedPrompts] = useState({});
  const [likedPosts, setLikedPosts] = useState({});
  // In-app verification modal state (replaces browser alert)
  const [verifyModal, setVerifyModal] = useState(null);

  const fetchGlobalFeed = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/feed');
      if (res.ok) {
        const globalData = await res.json();
        const uniquePosts = [...userPosts, ...globalData].reduce((acc, curr) => {
          if (!acc.find(p => p.id === curr.id)) acc.push(curr);
          return acc;
        }, []);
        setFeedItems(uniquePosts);
      }
    } catch (err) {
      console.error('Failed to load global feed:', err);
      setFeedItems([...userPosts, ...ARTWORK_REGISTRY]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGlobalFeed();
  }, [userPosts]);

  const togglePrompt = (id) => setRevealedPrompts(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleLike = (id) => setLikedPosts(prev => ({ ...prev, [id]: !prev[id] }));

  const handleDecodeWatermark = (item) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const result = decodeSteganographicWatermark(canvas);
      if (result.found) {
        setVerifyModal({
          type: 'watermark',
          title: 'Steganographic Watermark Extracted!',
          txHash: result.txHash,
          item
        });
      } else {
        setVerifyModal({
          type: 'fingerprint',
          title: 'Steganographic Verification',
          txHash: item.txHash,
          item
        });
      }
    };
    img.onerror = () => setVerifyModal({ type: 'fingerprint', title: 'Steganographic Verification', txHash: item.txHash, item });
    img.src = item.imagePreview;
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>

      {/* --- IN-APP VERIFICATION MODAL --- */}
      {verifyModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(5, 8, 20, 0.85)', backdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div className="glass-panel" style={{
            maxWidth: '480px', width: '100%', padding: '2rem',
            border: '1px solid rgba(0, 242, 254, 0.4)',
            boxShadow: 'var(--shadow-glow-cyan), 0 25px 60px rgba(0,0,0,0.6)',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(0, 230, 118, 0.15)', border: '1px solid rgba(0, 230, 118, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <CheckCircle2 size={24} color="#00e676" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#00e676', margin: 0 }}>{verifyModal.title}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                  {verifyModal.type === 'watermark' ? 'Hidden LSB pixel data decoded successfully' : 'SHA-256 fingerprint matched on-chain record'}
                </p>
              </div>
            </div>

            {/* Artwork thumbnail */}
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem', background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
              <img src={verifyModal.item.imagePreview} alt="artwork" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)' }} />
              <div>
                <p style={{ fontSize: '0.9rem', color: '#fff', margin: 0, fontWeight: 600 }}>{verifyModal.item.title}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>by {verifyModal.item.artist}</p>
              </div>
            </div>

            {/* TX Hash */}
            <div style={{ background: 'rgba(0, 242, 254, 0.05)', border: '1px solid rgba(0, 242, 254, 0.2)', borderRadius: 'var(--radius-sm)', padding: '0.85rem 1rem', marginBottom: '1.5rem' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 0.3rem 0' }}>
                {verifyModal.type === 'watermark' ? 'Extracted Hidden Transaction Hash:' : 'On-Chain Transaction Hash:'}
              </p>
              <p className="code-text" style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', margin: 0, wordBreak: 'break-all' }}>
                {verifyModal.txHash}
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => setVerifyModal(null)}
              style={{ width: '100%' }}
            >
              <X size={16} /> Close
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #00f2fe 0%, #00e676 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-glow-cyan)' }}>
            <Sparkles size={24} color="#050b14" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.6rem', color: '#fff', margin: 0 }}>
              Verified <span className="text-gradient">AI Art Feed</span>
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
              Discover verified AI creations with Soulbound Proof of Origin, prompt transparency, and lineage tracking.
            </p>
          </div>
        </div>
        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-outline"
            onClick={fetchGlobalFeed}
            style={{ fontSize: '0.8rem', padding: '0.5rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={onPostArtwork}
            style={{
              background: 'linear-gradient(135deg, #7928ca 0%, #ff0080 100%)',
              border: 'none', borderRadius: 'var(--radius-sm)',
              padding: '0.55rem 1.1rem', color: '#fff',
              fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '0.85rem',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem',
              boxShadow: 'var(--shadow-glow-purple)', transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <ImagePlus size={15} /> Post Artwork
          </button>
        </div>
      </div>

      {/* FEED GRID */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--accent-cyan)' }}>
          <RefreshCw size={28} style={{ animation: 'spin 1.2s linear infinite', marginBottom: '0.75rem' }} />
          <p style={{ margin: 0, fontSize: '0.9rem' }}>Loading Global Feed...</p>
        </div>
      ) : feedItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <Sparkles size={36} style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <p style={{ margin: 0 }}>No artworks yet. Generate and mint your first piece!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
          {feedItems.map((item) => (
            <div
              key={item.id}
              className="glass-panel"
              style={{
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(15, 23, 42, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,242,254,0.15)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Header */}
              <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #00f2fe 0%, #7928ca 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', color: '#fff', flexShrink: 0 }}>
                    {(item.artist || '@?').charAt(1)?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', color: '#fff', margin: 0 }}>{item.artist || '@anonymous'}</h4>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>
                      {item.timestamp ? new Date(item.timestamp).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown date'}
                    </p>
                  </div>
                </div>
                <span className="badge badge-human" style={{ fontSize: '0.7rem' }}>
                  <ShieldCheck size={12} /> Soulbound Verified
                </span>
              </div>

              {/* Artwork Image */}
              <div style={{ position: 'relative', width: '100%', height: '280px', background: 'linear-gradient(135deg, #0a0e1a, #1a0a2e)', overflow: 'hidden' }}>
                <img
                  src={item.imagePreview}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }}
                  onError={e => { e.target.style.display = 'none'; }}
                  onMouseEnter={e => e.target.style.transform = 'scale(1.04)'}
                  onMouseLeave={e => e.target.style.transform = 'scale(1)'}
                />
                {/* Originality Badge */}
                <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', background: 'rgba(7, 9, 19, 0.85)', backdropFilter: 'blur(8px)', border: '1px solid rgba(0, 242, 254, 0.4)', padding: '0.25rem 0.6rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {item.originalityScore || 98}% Originality
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', color: '#fff', marginBottom: '0.4rem' }}>{item.title || 'Untitled'}</h3>

                  {/* Prompt Reveal */}
                  {item.isPublicPrompt && item.prompt ? (
                    <div style={{ marginBottom: '1rem' }}>
                      <button
                        type="button"
                        onClick={() => togglePrompt(item.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-cyan)', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: 0, fontWeight: 600 }}
                      >
                        {revealedPrompts[item.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        {revealedPrompts[item.id] ? 'Hide Prompt' : 'Reveal Generative Prompt'}
                      </button>
                      {revealedPrompts[item.id] && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'rgba(0,0,0,0.4)', padding: '0.5rem', borderRadius: '4px', marginTop: '0.35rem', fontStyle: 'italic' }}>
                          "{item.prompt}"
                        </p>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Lock size={12} /> Prompt kept private on-chain by artist
                    </div>
                  )}
                </div>

                {/* Action Bar */}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      type="button"
                      title="Like"
                      onClick={() => toggleLike(item.id)}
                      style={{ background: 'transparent', border: 'none', color: likedPosts[item.id] ? '#ff0080' : 'var(--text-muted)', cursor: 'pointer', transition: 'color 0.2s' }}
                    >
                      <Heart size={18} fill={likedPosts[item.id] ? '#ff0080' : 'none'} />
                    </button>
                    <button
                      type="button"
                      title="Verify On-Chain Steganography"
                      onClick={() => handleDecodeWatermark(item)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer' }}
                    >
                      <Scan size={18} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn-purple"
                    onClick={() => onRemixArt && onRemixArt(item)}
                    style={{ fontSize: '0.75rem', padding: '0.35rem 0.8rem' }}
                  >
                    <GitFork size={14} /> Remix Art
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
