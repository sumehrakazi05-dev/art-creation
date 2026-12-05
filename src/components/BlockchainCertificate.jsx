import React, { useEffect, useRef } from 'react';
import { X, Printer, ShieldCheck, Download, Award, GitMerge, FileCheck } from 'lucide-react';
import QRCode from 'qrcode';

export default function BlockchainCertificate({ record, onClose, imagePreview }) {
  const qrCanvasRef = useRef(null);
  const displayImage = record?.imagePreview || imagePreview;

  useEffect(() => {
    if (record && qrCanvasRef.current) {
      const verifyUrl = record.txResult?.explorerUrl || `https://explorer.solana.com/tx/${record.txHash}?cluster=devnet`;
      QRCode.toCanvas(qrCanvasRef.current, verifyUrl, {
        width: 140,
        margin: 1,
        color: {
          dark: '#d4af37', // Gold color for QR
          light: '#070913'
        }
      });
    }
  }, [record]);

  if (!record) return null;

  const handlePrint = () => {
    window.print();
  };

  const isAiDominant = record.contributionProfile?.isAiDominant ?? true;
  
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(5, 8, 20, 0.92)',
      backdropFilter: 'blur(20px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem',
      overflowY: 'auto'
    }}>
      
      {/* Exquisite Certificate Container */}
      <div className="glass-panel certificate-container" style={{
        maxWidth: '900px',
        width: '100%',
        background: 'linear-gradient(145deg, #0a0e1c 0%, #030409 100%)',
        border: '1px solid rgba(212, 175, 55, 0.4)',
        boxShadow: '0 0 80px rgba(212, 175, 55, 0.15), inset 0 0 40px rgba(212, 175, 55, 0.05)',
        borderRadius: '2px', // Sharp corners for certificate feel
        padding: '3.5rem',
        position: 'relative',
        color: '#f5f5f5'
      }}>
        
        {/* Ornate Corner Accents */}
        <div style={{ position: 'absolute', top: 10, left: 10, width: 30, height: 30, borderTop: '2px solid #d4af37', borderLeft: '2px solid #d4af37' }} />
        <div style={{ position: 'absolute', top: 10, right: 10, width: 30, height: 30, borderTop: '2px solid #d4af37', borderRight: '2px solid #d4af37' }} />
        <div style={{ position: 'absolute', bottom: 10, left: 10, width: 30, height: 30, borderBottom: '2px solid #d4af37', borderLeft: '2px solid #d4af37' }} />
        <div style={{ position: 'absolute', bottom: 10, right: 10, width: 30, height: 30, borderBottom: '2px solid #d4af37', borderRight: '2px solid #d4af37' }} />

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '2rem',
            right: '2rem',
            background: 'transparent',
            border: 'none',
            color: 'rgba(255,255,255,0.5)',
            width: '36px',
            height: '36px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.color = '#d4af37'}
          onMouseOut={e => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}
        >
          <X size={24} />
        </button>

        {/* PRINTABLE AREA */}
        <div id="certificate-print-area">
          
          {/* Lavish Header */}
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #d4af37 0%, #aa8022 100%)', boxShadow: '0 0 30px rgba(212,175,55,0.4)', marginBottom: '1.5rem' }}>
              <ShieldCheck size={42} color="#050b14" />
            </div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '300', letterSpacing: '0.15em', color: '#d4af37', margin: '0 0 0.5rem 0', fontFamily: 'serif' }}>
              CERTIFICATE OF PROVENANCE
            </h1>
            <div style={{ width: '150px', height: '2px', background: 'linear-gradient(90deg, transparent, #d4af37, transparent)', margin: '0 auto 1rem auto' }} />
            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.7)', letterSpacing: '0.2em', textTransform: 'uppercase', margin: 0 }}>
              Immutable Cryptographic Proof of Creation
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '2rem', marginBottom: '2.5rem' }}>
            
            {/* Left Column: Image & Visuals */}
            <div>
              <div style={{ 
                background: '#000', 
                padding: '1rem', 
                border: '1px solid rgba(212,175,55,0.2)', 
                boxShadow: 'inset 0 0 20px rgba(212,175,55,0.05)',
                textAlign: 'center',
                marginBottom: '1.5rem',
                position: 'relative'
              }}>
                {displayImage ? (
                  <img src={displayImage} alt="Artwork" style={{ width: '100%', maxHeight: '300px', objectFit: 'contain' }} />
                ) : (
                  <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.3)' }}>
                    Artwork Fingerprint Enshrined
                  </div>
                )}
                
                {/* Watermark overlay */}
                <div style={{ position: 'absolute', bottom: '1rem', right: '1rem', fontSize: '0.7rem', color: 'rgba(212,175,55,0.8)', letterSpacing: '2px', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
                  SECURED BY VERIART
                </div>
              </div>

              {/* Contribution Profile Seal */}
              <div style={{ background: 'rgba(212,175,55,0.03)', border: '1px solid rgba(212,175,55,0.15)', padding: '1.5rem', display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <Award size={48} color={isAiDominant ? '#00f2fe' : '#d4af37'} style={{ opacity: 0.8 }} />
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.25rem 0' }}>
                    Workflow Contribution Estimate
                  </p>
                  <p style={{ fontSize: '1.2rem', fontWeight: 300, color: '#fff', margin: '0 0 0.5rem 0', fontFamily: 'serif' }}>
                    {isAiDominant ? 'AI-Assisted Creation' : 'Human-Dominant Creation'}
                  </p>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                    <span style={{ color: '#00f2fe' }}>AI: {record.contributionProfile?.aiPercentage || 90}%</span>
                    <span style={{ color: '#d4af37' }}>Human: {record.contributionProfile?.humanPercentage || 10}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Cryptographic Details */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              
              <h2 style={{ fontSize: '2.2rem', color: '#fff', marginBottom: '0.5rem', fontWeight: 300, fontFamily: 'serif' }}>
                {record.title || 'Untitled Creation'}
              </h2>
              <p style={{ fontSize: '1.2rem', color: '#d4af37', marginBottom: '2rem', letterSpacing: '0.05em' }}>
                Created by {record.artistName || record.artist || 'Anonymous'}
              </p>

              <div style={{ display: 'grid', gap: '1.5rem' }}>
                
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <GitMerge size={14} color="rgba(255,255,255,0.5)" />
                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Provenance DNA Root Hash</span>
                  </div>
                  <p style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: '#00f2fe', wordBreak: 'break-all', margin: 0, padding: '0.5rem', background: 'rgba(0,242,254,0.05)', border: '1px solid rgba(0,242,254,0.2)' }}>
                    {record.provenanceRootHash || record.contentHash || '0x...'}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <FileCheck size={14} color="rgba(255,255,255,0.5)" />
                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Final Asset SHA-256 Digest</span>
                  </div>
                  <p style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)', wordBreak: 'break-all', margin: 0 }}>
                    {record.finalAssetHash || 'Pending calculation...'}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <ShieldCheck size={14} color="rgba(255,255,255,0.5)" />
                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>On-Chain Solana Transaction</span>
                  </div>
                  <p style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: '#d4af37', wordBreak: 'break-all', margin: 0 }}>
                    {record.txResult?.txHash || record.txHash || 'Pending anchor...'}
                  </p>
                </div>

              </div>

              {/* QR & Timestamp */}
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '2rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.5rem 0' }}>Anchored On</p>
                  <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.9)', margin: 0 }}>
                    {new Date(record.timestamp || record.createdAt || Date.now()).toLocaleDateString(undefined, { dateStyle: 'long' })}
                  </p>
                </div>
                
                <div style={{ textAlign: 'center' }}>
                  <div style={{ padding: '0.25rem', background: '#000', border: '1px solid #d4af37', display: 'inline-block' }}>
                    <canvas ref={qrCanvasRef} />
                  </div>
                  <p style={{ fontSize: '0.6rem', color: '#d4af37', marginTop: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    Scan to Verify Ledger
                  </p>
                </div>
              </div>

            </div>

          </div>

          {/* Lavish Footer Signature Area */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid rgba(212,175,55,0.2)', paddingTop: '1.5rem' }}>
            <div style={{ width: '200px', textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.3)', paddingBottom: '0.5rem', marginBottom: '0.5rem', fontFamily: 'serif', fontStyle: 'italic', color: '#d4af37' }}>
                VeriArt DNA Protocol
              </div>
              <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Issuing Authority</span>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '0.7rem', color: 'rgba(212,175,55,0.6)', letterSpacing: '0.3em', textTransform: 'uppercase' }}>
                VERIART • TAMPER-EVIDENT • DECENTRALIZED
              </span>
            </div>

            <div style={{ width: '200px', textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.3)', paddingBottom: '0.5rem', marginBottom: '0.5rem', fontFamily: 'monospace', color: '#00f2fe', fontSize: '0.8rem' }}>
                {record.txResult?.network || 'devnet'}-v3.0
              </div>
              <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Network Designation</span>
            </div>
          </div>

        </div>

        {/* Action Buttons (Not printed) */}
        <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
          <button 
            onClick={onClose}
            style={{ padding: '0.75rem 2rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '4px', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.8rem' }}
          >
            Return
          </button>
          <button 
            onClick={handlePrint}
            style={{ padding: '0.75rem 2rem', background: 'linear-gradient(90deg, #d4af37 0%, #aa8022 100%)', border: 'none', color: '#000', borderRadius: '4px', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.8rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Printer size={16} /> Print Official Copy
          </button>
        </div>

      </div>
    </div>
  );
}
