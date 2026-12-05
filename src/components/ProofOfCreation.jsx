import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, Lock, Link, ExternalLink, Cpu, Copy, Check, Download, FileText, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { calculateFileHash, generateIPFSContentIdentifier, registerOnSolanaDevnet, registerOnPolygonAmoy } from '../utils/blockchain';
import { compressImageDataUrl } from '../utils/crypto';

export default function ProofOfCreation({ selectedFile, imagePreview, provenanceData, analysis, currentNetwork, onCertificateGenerated }) {
  const [title, setTitle] = useState(selectedFile?.name ? selectedFile.name.replace(/\.[^/.]+$/, '') : '');
  const [artistName, setArtistName] = useState('');
  const [license, setLicense] = useState('CC-BY-4.0');
  const [description, setDescription] = useState('');
  
  const [isMinting, setIsMinting] = useState(false);
  const [mintProgress, setMintProgress] = useState('');
  const [proofRecord, setProofRecord] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleMintProof = async (e) => {
    e.preventDefault();
    if (!artistName.trim()) {
      alert('Please enter your Artist / Creator Name.');
      return;
    }

    setIsMinting(true);
    setMintProgress('1. Computing Cryptographic Proof & DNA Digest...');

    try {
      // 1. Calculate File Hash
      const fileHash = await calculateFileHash(selectedFile);

      setMintProgress('2. Formatting Decentralized IPFS Provenance Certificate...');
      
      const metadataPayload = {
        name: title || 'Untitled Creation',
        artist: artistName,
        description: description || 'Digital Artwork Provenance Record',
        license: license,
        image_hash_sha256: fileHash,
        file_size: selectedFile.size,
        file_mime: selectedFile.type,
        created_at: new Date().toISOString(),
        ai_forensics: {
          composite_score: analysis.compositeScore,
          verdict: analysis.verdictLabel,
          ela_variance: analysis.elaResults?.elaVariance,
          fft_grid_score: analysis.fftResults?.gridArtifactScore
        }
      };

      const ipfsResult = await generateIPFSContentIdentifier(metadataPayload);

      setMintProgress(`3. Anchoring Provenance on ${currentNetwork === 'solana' ? 'Solana Blockchain' : 'Polygon Amoy'}...`);

      let txResult = null;
      
      // 1. Direct Phantom Wallet -> Real Solana Mainnet
      if (currentNetwork === 'solana-mainnet') {
        const { registerOnSolanaMainnet } = await import('../utils/blockchain');
        setMintProgress('Connecting Phantom Wallet & broadcasting to Solana Mainnet...');
        txResult = await registerOnSolanaMainnet(fileHash, ipfsResult.cid, { title, artistName });
      }
      // 2. Direct MetaMask Wallet -> Real Polygon Mainnet
      else if (currentNetwork === 'polygon-mainnet') {
        const { registerOnPolygonMainnet } = await import('../utils/blockchain');
        setMintProgress('Connecting MetaMask & broadcasting to Polygon Mainnet...');
        txResult = await registerOnPolygonMainnet(fileHash, ipfsResult.cid, { title, artistName });
      }
      // 3. Backend Relayer on Solana Devnet
      else if (currentNetwork === 'solana') {
        try {
          const rootHash = provenanceData && provenanceData.length > 0
            ? provenanceData[provenanceData.length - 1].nodeHash
            : fileHash;

          const uploadPreview = await compressImageDataUrl(imagePreview);

          const res = await fetch('/api/mint', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title,
              artist: artistName,
              prompt: description || 'AI Art Creation',
              isPublicPrompt: true,
              finalImageBase64: uploadPreview,
              finalAssetHash: fileHash,
              provenanceRootHash: rootHash,
              provenanceGraph: provenanceData || [],
              contributionProfile: { aiPercentage: analysis.compositeScore || 90 }
            })
          });

          if (res.ok) {
            const data = await res.json();
            if (data.success && data.artwork) {
              txResult = {
                success: true,
                network: data.artwork.confirmed ? 'Solana Devnet (Confirmed)' : 'Solana Devnet (Recorded)',
                txHash: data.artwork.txHash,
                explorerUrl: data.artwork.txExplorerUrl || `https://explorer.solana.com/tx/${data.artwork.txHash}?cluster=devnet`,
                signerAddress: data.artwork.signerAddress || 'Backend Relayer',
                confirmed: !!data.artwork.confirmed,
                persistedArtwork: data.artwork
              };
            }
          }
        } catch (backendErr) {
          console.warn('[Mint] Backend relayer unreachable, using direct browser fallback:', backendErr);
        }
      }

      // 4. Testnet Fallback if not on real mainnet
      if (!txResult) {
        if (currentNetwork === 'solana') {
          txResult = await registerOnSolanaDevnet(fileHash, ipfsResult.cid, { title, artistName });
        } else {
          txResult = await registerOnPolygonAmoy(fileHash, ipfsResult.cid, { title, artistName });
        }
      }

      setMintProgress('4. Confirmation Complete! Block Recorded.');

      const fullRecord = {
        title,
        artistName,
        license,
        description,
        fileHash,
        ipfsResult,
        txResult,
        createdAt: new Date().toISOString(),
        analysis
      };

      setProofRecord(fullRecord);
      setIsMinting(false);

      // Trigger Confetti Celebration
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });

    } catch (err) {
      console.error('Minting failed:', err);
      alert('Blockchain registration encountered an error: ' + err.message);
      setIsMinting(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-panel glass-panel-glow" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(121, 40, 202, 0.2)', border: '1px solid var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ShieldCheck size={22} color="var(--accent-purple)" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: '#fff', margin: 0 }}>
            Free Blockchain <span className="text-gradient">Proof of Creation</span>
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Anchor unalterable ownership fingerprint on {currentNetwork === 'solana' ? 'Solana Devnet' : 'Polygon Amoy Testnet'} with $0 gas fees.
          </p>
        </div>
      </div>

      {!proofRecord ? (
        <form onSubmit={handleMintProof}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
                Artwork / Creation Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cybernetic Sunrise #1"
                required
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
                Creator / Artist Name or Handle *
              </label>
              <input
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Sumeh Art / @creator"
                required
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
                Copyright License Type
              </label>
              <select
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              >
                <option value="CC-BY-4.0" style={{ background: '#0b0f19' }}>Creative Commons (CC BY 4.0)</option>
                <option value="ALL-RIGHTS-RESERVED" style={{ background: '#0b0f19' }}>All Rights Reserved (Full Copyright)</option>
                <option value="CC0-PUBLIC-DOMAIN" style={{ background: '#0b0f19' }}>Public Domain (CC0)</option>
                <option value="COMMERCIAL-USE" style={{ background: '#0b0f19' }}>Commercial Distribution Authorized</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
                Creation Description / Notes
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes or software specs..."
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.75rem 1rem',
                  color: '#fff',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>

          </div>

          {/* Minting status loader */}
          {isMinting && (
            <div style={{ background: 'rgba(0, 242, 254, 0.08)', border: '1px solid var(--accent-cyan)', padding: '1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', textAlign: 'center' }}>
              <Sparkles className="pulse-dot" size={24} color="var(--accent-cyan)" style={{ margin: '0 auto 0.5rem auto' }} />
              <p style={{ color: 'var(--accent-cyan)', fontSize: '0.9rem', fontWeight: 600, margin: 0 }}>{mintProgress}</p>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={isMinting}
              className="btn-primary"
              style={{ fontSize: '1rem', padding: '0.85rem 2rem' }}
            >
              <Lock size={18} /> {isMinting ? 'Recording on Ledger...' : 'Mint Zero-Cost Proof of Creation'}
            </button>
          </div>

        </form>
      ) : (
        
        /* SUCCESS RECEIPT */
        <div>
          <div style={{ background: 'rgba(0, 230, 118, 0.08)', border: '1px solid rgba(0, 230, 118, 0.3)', borderRadius: 'var(--radius-md)', padding: '1.5rem', marginBottom: '1.5rem' }}>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <CheckCircle2 size={32} color="#00e676" />
              <div>
                <h3 style={{ fontSize: '1.25rem', color: '#00e676', margin: 0 }}>Proof of Creation Successfully Minted!</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                  Recorded on <strong style={{ color: '#fff' }}>{proofRecord.txResult.network}</strong>
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.85rem' }}>
              
              <div style={{ background: 'rgba(0,0,0,0.4)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>SHA-256 File Digest:</span>
                <span className="code-text">{proofRecord.fileHash}</span>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.4)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Transaction Hash:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="code-text">{proofRecord.txResult.txHash.substring(0, 20)}...</span>
                  <a
                    href={proofRecord.txResult.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--accent-cyan)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', textDecoration: 'none' }}
                  >
                    Explorer <ExternalLink size={14} />
                  </a>
                </div>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.4)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>IPFS Metadata CID:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="code-text">{proofRecord.ipfsResult.cid}</span>
                  <a
                    href={proofRecord.ipfsResult.gatewayUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--accent-purple)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', textDecoration: 'none' }}
                  >
                    IPFS Gateway <ExternalLink size={14} />
                  </a>
                </div>
              </div>

            </div>

          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn-outline"
              onClick={() => copyToClipboard(proofRecord.txResult.txHash)}
            >
              {copied ? <Check size={16} color="#00e676" /> : <Copy size={16} />}
              {copied ? 'Copied Hash!' : 'Copy Transaction Hash'}
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={() => onCertificateGenerated(proofRecord)}
            >
              <FileText size={18} /> View & Print Provenance Certificate
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
