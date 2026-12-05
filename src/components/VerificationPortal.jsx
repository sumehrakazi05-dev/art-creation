import React, { useState } from 'react';
import { Search, ShieldCheck, CheckCircle2, AlertTriangle, FileSearch, ArrowRight } from 'lucide-react';
import { verifyCreationProof, calculateFileHash } from '../utils/blockchain';

export default function VerificationPortal() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsVerifying(true);
    setVerifyResult(null);

    setTimeout(async () => {
      const res = await verifyCreationProof(searchQuery.trim());
      setVerifyResult(res);
      setIsVerifying(false);
    }, 800);
  };

  const handleFileDrop = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsVerifying(true);
    const hash = await calculateFileHash(file);
    setSearchQuery(hash);

    setTimeout(async () => {
      const res = await verifyCreationProof(hash);
      setVerifyResult(res);
      setIsVerifying(false);
    }, 800);
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(0, 242, 254, 0.15)', border: '1px solid var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FileSearch size={22} color="var(--accent-cyan)" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: '#fff', margin: 0 }}>
            Public <span className="text-gradient">Provenance Verification</span> Portal
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Validate any digital asset, SHA-256 digest, or Transaction Hash against recorded blockchain ledgers.
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '280px', position: 'relative' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Paste SHA-256 File Hash, Solana Tx Signature, or Polygon Tx Hash..."
              style={{
                width: '100%',
                background: 'rgba(0,0,0,0.5)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem 0.75rem 2.8rem',
                color: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
                outline: 'none'
              }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={isVerifying} style={{ padding: '0.75rem 1.5rem' }}>
            {isVerifying ? 'Searching Ledger...' : 'Verify Authenticity'}
          </button>
        </div>
      </form>

      {/* Or Drag File to Verify */}
      <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px dashed rgba(255,255,255,0.1)', padding: '1rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', marginBottom: '1.5rem' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Or upload image file directly to verify matching fingerprint: </span>
        <label style={{ cursor: 'pointer', color: 'var(--accent-cyan)', fontWeight: 600, fontSize: '0.8rem', textDecoration: 'underline', marginLeft: '0.35rem' }}>
          Select File
          <input type="file" onChange={handleFileDrop} accept="image/*" style={{ display: 'none' }} />
        </label>
      </div>

      {/* Verification Results Panel */}
      {verifyResult && (
        <div style={{
          background: verifyResult.verified ? 'rgba(0, 230, 118, 0.06)' : 'rgba(255, 171, 0, 0.07)',
          border: verifyResult.verified ? '1px solid rgba(0, 230, 118, 0.3)' : '1px solid rgba(255, 171, 0, 0.35)',
          borderRadius: 'var(--radius-md)',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            {verifyResult.verified ? <CheckCircle2 size={28} color="#00e676" /> : <AlertTriangle size={28} color="#ffab00" />}
            <div>
              <h3 style={{ fontSize: '1.2rem', color: verifyResult.verified ? '#00e676' : '#ffab00', margin: 0 }}>{verifyResult.statusLabel}</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                Blockchain Ledger: <strong>{verifyResult.network}</strong> | Checked at {new Date(verifyResult.timestamp).toLocaleString()}
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.85rem' }}>
            <div><span style={{ color: 'var(--text-muted)' }}>File SHA-256 Digest:</span> <span className="code-text">{verifyResult.fileHash}</span></div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Transaction Reference:</span>{' '}
              <span className="code-text">{verifyResult.targetTxHash || 'N/A'}</span>
              {verifyResult.explorerUrl && (
                <a
                  href={verifyResult.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ marginLeft: '0.6rem', color: 'var(--accent-cyan)', textDecoration: 'underline', fontSize: '0.8rem' }}
                >
                  View on Explorer ↗
                </a>
              )}
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Integrity Verification:</span>{' '}
              <span style={{ color: verifyResult.verified ? '#00e676' : '#ffab00', fontWeight: 600 }}>
                {verifyResult.integrityScore}
              </span>
            </div>
            {verifyResult.localRecord && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Registered Artwork:</span>{' '}
                <strong style={{ color: '#fff' }}>{verifyResult.localRecord.title}</strong> by <span style={{ color: 'var(--accent-cyan)' }}>{verifyResult.localRecord.artist}</span>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
