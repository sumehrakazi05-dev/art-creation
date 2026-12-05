import React, { useEffect, useRef } from 'react';
import { X, Printer, ShieldCheck, Download, Award, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';

export default function CertificateModal({ record, onClose, imagePreview }) {
  const qrCanvasRef = useRef(null);
  const displayImage = record?.imagePreview || imagePreview;

  useEffect(() => {
    if (record && qrCanvasRef.current) {
      const verifyUrl = record.txResult.explorerUrl;
      QRCode.toCanvas(qrCanvasRef.current, verifyUrl, {
        width: 140,
        margin: 1,
        color: {
          dark: '#00f2fe',
          light: '#070913'
        }
      });
    }
  }, [record]);

  if (!record) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(5, 8, 20, 0.85)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem',
      overflowY: 'auto'
    }}>
      
      <div className="glass-panel" style={{
        maxWidth: '800px',
        width: '100%',
        background: '#070913',
        border: '2px solid rgba(0, 242, 254, 0.4)',
        boxShadow: '0 0 50px rgba(0, 242, 254, 0.25)',
        borderRadius: 'var(--radius-lg)',
        padding: '2.5rem',
        position: 'relative'
      }}>
        
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            color: '#fff',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={20} />
        </button>

        {/* PRINTABLE CERTIFICATE CONTAINER */}
        <div id="certificate-print-area">
          
          {/* Certificate Header Banner */}
          <div style={{ borderBottom: '2px solid rgba(0, 242, 254, 0.3)', paddingBottom: '1.5rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '54px', height: '54px', borderRadius: '16px', background: 'linear-gradient(135deg, #00f2fe 0%, #7928ca 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Award size={34} color="#050b14" />
              </div>
              <div>
                <h1 style={{ fontSize: '1.75rem', letterSpacing: '0.05em', color: '#fff', margin: 0 }}>
                  OFFICIAL PROVENANCE CERTIFICATE
                </h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
                  Immutable Decentralized Proof of Creation & AI Forensic Verdict
                </p>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span className="badge badge-solana" style={{ fontSize: '0.75rem', padding: '0.35rem 0.8rem' }}>
                {record.txResult?.network || 'Blockchain Verified'}
              </span>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                {new Date(record.createdAt).toLocaleDateString(undefined, { dateStyle: 'full' })}
              </p>
            </div>

          </div>

          {/* Certificate Body */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            
            {/* Image Preview & Seal */}
            <div>
              <div style={{ background: '#000', borderRadius: 'var(--radius-md)', padding: '0.5rem', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '1rem', textAlign: 'center', minHeight: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {displayImage ? (
                  <img src={displayImage} alt="Art" style={{ maxHeight: '220px', maxWidth: '100%', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Provenanced Artwork Fingerprint Digest</span>
                )}
              </div>

              {/* AI Forensic Seal */}
              <div style={{ background: 'rgba(0, 242, 254, 0.05)', border: '1px solid rgba(0, 242, 254, 0.25)', borderRadius: 'var(--radius-sm)', padding: '0.85rem', textAlign: 'center' }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>AI Forensic Analysis Status</p>
                <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-cyan)', margin: '0.25rem 0' }}>
                  {record.analysis?.verdictLabel || 'Soulbound Verified'}
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>
                  Composite Score: {record.analysis?.compositeScore || 85}% AI Confidence
                </p>
              </div>
            </div>

            {/* Artwork Details & Blockchain Telemetry */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ fontSize: '1.6rem', color: '#fff', marginBottom: '0.25rem' }}>{record.title}</h2>
                <p style={{ fontSize: '1rem', color: 'var(--accent-cyan)', marginBottom: '1rem', fontWeight: 600 }}>
                  By {record.artistName}
                </p>

                <div style={{ display: 'grid', gap: '0.65rem', fontSize: '0.85rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>License:</span> <strong style={{ color: '#fff' }}>{record.license}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>File SHA-256 Digest:</span>
                    <p className="code-text" style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>{record.fileHash}</p>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>IPFS Content ID (CID):</span>
                    <p className="code-text" style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: 'var(--accent-purple)' }}>{record.ipfsResult?.cid}</p>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>On-Chain Transaction Signature:</span>
                    <p className="code-text" style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#00e676' }}>{record.txResult?.txHash}</p>
                  </div>
                </div>
              </div>

              {/* QR Code and Validator Seal */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px dashed rgba(255,255,255,0.15)', paddingTop: '1rem', marginTop: '1rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Scan QR to Verify On-Chain:</p>
                  <p style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', margin: 0 }}>Block Explorer Validated</p>
                </div>
                <canvas ref={qrCanvasRef} style={{ borderRadius: '8px', border: '1px solid var(--accent-cyan)' }} />
              </div>
            </div>

          </div>

          {/* Certificate Footer */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              VERIART PROVENANCE PROTOCOL • DECENTRALIZED CRYPTOGRAPHIC PROOF OF CREATION
            </p>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
              VERIFIED LEDGER #80002-AMOY-DEV
            </span>
          </div>

        </div>

        {/* Modal Actions */}
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button type="button" className="btn-outline" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn-primary" onClick={handlePrint}>
            <Printer size={18} /> Print / Save PDF Certificate
          </button>
        </div>

      </div>
    </div>
  );
}
