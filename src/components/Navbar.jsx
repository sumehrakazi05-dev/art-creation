import React from 'react';
import { ShieldCheck, Palette, Sparkles, GitFork, Search, Eye, Network, Plus } from 'lucide-react';

export default function Navbar({ currentNetwork, setNetwork, activeView, setActiveView, onPostArtwork }) {
  return (
    <header className="glass-panel app-header" style={{ borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none', padding: '1rem 2rem', position: 'sticky', top: 0, zIndex: 100 }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        
        {/* Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => setActiveView('studio')}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #00f2fe 0%, #7928ca 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow-cyan)'
          }}>
            <ShieldCheck size={26} color="#050b14" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.4rem', color: '#fff', margin: 0 }}>VERIART <span className="text-gradient">AI</span></h1>
              <span className="badge badge-ai" style={{ fontSize: '0.65rem' }}>SOULBOUND PROOF</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              AI Studio • CV Originality • Zero-Gas Blockchain Ledger
            </p>
          </div>
        </div>

        {/* View Navigation Tabs */}
        <div className="nav-tabs-bar" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.4)', padding: '0.35rem', borderRadius: 'var(--radius-full)', border: '1px solid rgba(255,255,255,0.08)', maxWidth: '100%' }}>
          
          <button
            type="button"
            onClick={() => setActiveView('studio')}
            style={{
              background: activeView === 'studio' ? 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)' : 'transparent',
              color: activeView === 'studio' ? '#050b14' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Palette size={15} /> AI Studio
          </button>

          <button
            type="button"
            onClick={() => setActiveView('feed')}
            style={{
              background: activeView === 'feed' ? 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)' : 'transparent',
              color: activeView === 'feed' ? '#050b14' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Sparkles size={15} /> Verified Feed
          </button>

          <button
            type="button"
            onClick={() => setActiveView('lineage')}
            style={{
              background: activeView === 'lineage' ? 'linear-gradient(135deg, #7928ca 0%, #ff0080 100%)' : 'transparent',
              color: activeView === 'lineage' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <GitFork size={15} /> Remix Tree
          </button>

          <button
            type="button"
            onClick={() => setActiveView('detector')}
            style={{
              background: activeView === 'detector' ? 'rgba(255,255,255,0.15)' : 'transparent',
              color: activeView === 'detector' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Eye size={15} /> Forensic Detector
          </button>

          <button
            type="button"
            onClick={() => setActiveView('verify')}
            style={{
              background: activeView === 'verify' ? 'rgba(255,255,255,0.15)' : 'transparent',
              color: activeView === 'verify' ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.45rem 1rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Search size={15} /> Verifier
          </button>

        </div>

        {/* Network & Web3 Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', maxWidth: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(0,0,0,0.4)', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-full)', border: '1px solid rgba(255,255,255,0.08)', maxWidth: '100%' }}>
            <Network size={15} color="var(--accent-cyan)" />
            <select
              value={currentNetwork}
              onChange={(e) => setNetwork(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-cyan)',
                fontFamily: 'var(--font-heading)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="solana" style={{ background: '#0b0f19', color: '#fff' }}>Solana Devnet (Backend Relayer)</option>
              <option value="solana-mainnet" style={{ background: '#0b0f19', color: '#00f2fe' }}>⚡ Solana Mainnet (Phantom Wallet)</option>
              <option value="polygon-mainnet" style={{ background: '#0b0f19', color: '#9d4edd' }}>⚡ Polygon Mainnet (MetaMask)</option>
              <option value="polygon" style={{ background: '#0b0f19', color: '#fff' }}>Polygon Amoy Testnet</option>
            </select>
          </div>
          {/* Post Artwork Button */}
          <button
            type="button"
            onClick={onPostArtwork}
            style={{
              background: 'linear-gradient(135deg, #7928ca 0%, #ff0080 100%)',
              border: 'none',
              borderRadius: 'var(--radius-full)',
              padding: '0.5rem 1.1rem',
              color: '#fff',
              fontFamily: 'var(--font-heading)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: 'var(--shadow-glow-purple)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Plus size={15} /> Post Artwork
          </button>
        </div>

      </div>
    </header>
  );
}
