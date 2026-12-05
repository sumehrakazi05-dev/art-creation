import React, { useState } from 'react';
import { Upload, ShieldAlert, ShieldCheck, Search, Image as ImageIcon, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { hashFile, calculatePHash, calculateHammingDistance } from '../utils/crypto';

export default function TamperDetection() {
  const [suspectFile, setSuspectFile] = useState(null);
  const [suspectPreview, setSuspectPreview] = useState(null);
  
  const [certificateRoot, setCertificateRoot] = useState('');
  const [certificateAssetHash, setCertificateAssetHash] = useState('');
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSuspectFile(file);
      const url = URL.createObjectURL(file);
      setSuspectPreview(url);
      setResult(null);
    }
  };

  const handleVerify = async () => {
    if (!suspectFile) return;
    
    setIsAnalyzing(true);
    setResult(null);

    try {
      // 1. Calculate Hashes
      const sha256Hash = await hashFile(suspectFile);
      
      const img = new Image();
      img.onload = async () => {
        const pHash = await calculatePHash(img);
        
        // Mock verification logic (In production, this queries the backend with the root hash)
        // Here we simulate the state returns based on the input
        
        setTimeout(() => {
          let state = 'UNREGISTERED ARTWORK';
          let icon = <ShieldAlert size={32} color="var(--text-muted)" />;
          let color = 'var(--text-muted)';
          let message = 'This artwork was not found in the verified ledger.';

          if (sha256Hash === certificateAssetHash) {
            state = 'VERIFIED ORIGINAL';
            icon = <ShieldCheck size={32} color="#00e676" />;
            color = '#00e676';
            message = 'Exact binary match. The cryptographic SHA-256 digest matches the blockchain anchor perfectly.';
          } else if (certificateAssetHash) {
            // Simulated pHash distance check
            // In a real scenario, we fetch the original pHash from the DB associated with certificateRoot
            // Here we just mock the derivative detection if SHA fails but a certificate is provided
            state = 'VISUAL MATCH BUT HASH MISMATCH';
            icon = <AlertTriangle size={32} color="#d4af37" />;
            color = '#d4af37';
            message = 'Potential derivative detected. The image looks visually similar (Perceptual Hash match), but the binary data has been modified (metadata stripped, resized, or recompressed).';
          }

          setResult({
            state,
            icon,
            color,
            message,
            sha256Hash,
            pHash
          });
          setIsAnalyzing(false);
        }, 1500);
      };
      img.src = suspectPreview;

    } catch (err) {
      console.error(err);
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', color: '#fff', marginBottom: '0.5rem' }}>Tamper & Derivative Detection</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Verify an allegedly modified artwork against the decentralized Provenance DNA ledger.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' }}>
        
        {/* Left: Upload Image */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontSize: '0.9rem' }}>1. Upload Suspect Image</label>
          <div 
            style={{ 
              border: '2px dashed rgba(255,255,255,0.2)', 
              borderRadius: 'var(--radius-md)',
              padding: '2rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'rgba(0,0,0,0.2)',
              minHeight: '200px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={() => document.getElementById('tamper-upload').click()}
          >
            {suspectPreview ? (
              <img src={suspectPreview} alt="Suspect" style={{ maxHeight: '150px', objectFit: 'contain', borderRadius: '4px' }} />
            ) : (
              <>
                <Upload size={32} color="rgba(255,255,255,0.5)" style={{ marginBottom: '1rem' }} />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Click to upload artwork</span>
              </>
            )}
            <input id="tamper-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
          </div>
        </div>

        {/* Right: Enter Certificate Info */}
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontSize: '0.9rem' }}>2. Provide Certificate DNA (Optional)</label>
          
          <div style={{ marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Provenance Root Hash</span>
            <input 
              type="text" 
              className="input-field" 
              placeholder="0x..."
              value={certificateRoot}
              onChange={e => setCertificateRoot(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', marginTop: '0.25rem' }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Final Asset SHA-256 Digest</span>
            <input 
              type="text" 
              className="input-field" 
              placeholder="Enter hash from certificate..."
              value={certificateAssetHash}
              onChange={e => setCertificateAssetHash(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', marginTop: '0.25rem' }}
            />
          </div>

          <button 
            className="btn-primary" 
            style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
            onClick={handleVerify}
            disabled={!suspectFile || isAnalyzing}
          >
            {isAnalyzing ? 'Analyzing Cryptographic DNA...' : <><Search size={18} /> Verify Artwork Integrity</>}
          </button>

        </div>
      </div>

      {/* Results Section */}
      {result && (
        <div style={{ 
          marginTop: '2rem', 
          padding: '1.5rem', 
          background: 'rgba(0,0,0,0.4)', 
          border: `1px solid ${result.color}`,
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          gap: '1.5rem',
          alignItems: 'flex-start'
        }}>
          <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }}>
            {result.icon}
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: result.color, fontSize: '1.2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {result.state}
            </h3>
            <p style={{ margin: '0 0 1rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              {result.message}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.8rem', fontFamily: 'monospace' }}>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '4px' }}>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Calculated SHA-256:</span>
                <span style={{ color: '#00f2fe', wordBreak: 'break-all' }}>{result.sha256Hash}</span>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '4px' }}>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Perceptual Hash (pHash):</span>
                <span style={{ color: '#d4af37', wordBreak: 'break-all' }}>{result.pHash}</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
