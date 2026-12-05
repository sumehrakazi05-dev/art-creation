import React, { useState } from 'react';
import Navbar from './components/Navbar';
import AiStudio from './components/AiStudio';
import GalleryFeed from './components/GalleryFeed';
import RemixTree from './components/RemixTree';
import ImageUploader from './components/ImageUploader';
import AiDetector from './components/AiDetector';
import ProofOfCreation from './components/ProofOfCreation';
import VerificationPortal from './components/VerificationPortal';
import BlockchainCertificate from './components/BlockchainCertificate';
import TamperDetection from './components/TamperDetection';
import PostArtworkModal from './components/PostArtworkModal';
import { analyzeImageForAI } from './utils/forensics';
import { calculateContributionProfile } from './utils/contribution';
import { compressImageDataUrl } from './utils/crypto';

export default function App() {
  const [currentNetwork, setNetwork] = useState('solana');
  const [activeView, setActiveView] = useState('studio'); // 'studio' | 'feed' | 'lineage' | 'detector' | 'verify'
  
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const [showProofWizard, setShowProofWizard] = useState(false);
  const [activeCertificate, setActiveCertificate] = useState(null);
  const [userCreatedPosts, setUserCreatedPosts] = useState([]);
  const [showPostModal, setShowPostModal] = useState(false);
  
  const [provenanceData, setProvenanceData] = useState(null);

  // Triggered when user finishes generating art in AI Studio
  const handleArtCreatedFromStudio = (studioData) => {
    setSelectedFile(studioData.file);
    setImagePreview(studioData.dataUrl);
    setProvenanceData(studioData.provenanceGraph);

    const contribution = calculateContributionProfile(studioData.provenanceGraph);

    // Mock initial forensic analysis from Studio payload
    const mockAnalysis = {
      compositeScore: contribution.aiPercentage,
      verdict: contribution.isAiDominant ? 'AI_GENERATED' : 'HUMAN_EDITED',
      verdictLabel: contribution.isAiDominant ? 'AI Studio Generation' : 'Human Edited Art',
      badgeType: contribution.isAiDominant ? 'badge-ai' : 'badge-human',
      summaryText: `Generated in Studio. Provenance DNA anchored with ${studioData.provenanceGraph.length} steps.`,
      metadata: {
        detectedSoftware: 'VeriArt Diffusion Engine',
        hasExif: false,
        detectedParameters: studioData.prompt,
        rawHeaderSample: `Seed: ${studioData.seed}`
      },
      elaResults: { meanDiff: 12.4, elaVariance: 14.5 },
      fftResults: { gridArtifactScore: 65, gridPowerRatio: 0.85 },
      textureResults: { textureScore: 70 }
    };

    setAnalysis(mockAnalysis);
    setShowProofWizard(true);
    setActiveView('detector');
  };

  // Triggered when user selects an image in the Forensic Detector tab
  const handleImageSelected = async (file, previewUrl) => {
    setSelectedFile(file);
    setImagePreview(previewUrl);
    setAnalysis(null);
    setProvenanceData(null);
    setShowProofWizard(false);
    setIsAnalyzing(true);

    const img = new Image();
    img.onload = async () => {
      try {
        const results = await analyzeImageForAI(file, img);
        setAnalysis(results);
      } catch (err) {
        console.error('Forensics Error:', err);
      } finally {
        setIsAnalyzing(false);
      }
    };
    img.src = previewUrl;
  };

  const handleCertificateGenerated = async (proofRecord) => {
    
    // Enrich proof record with provenance graph if it originated from Studio
    const enrichedRecord = {
      ...proofRecord,
      provenanceGraph: provenanceData,
      contributionProfile: provenanceData ? calculateContributionProfile(provenanceData) : null,
      provenanceRootHash: provenanceData && provenanceData.length > 0 ? provenanceData[provenanceData.length - 1].nodeHash : proofRecord.fileHash,
      finalAssetHash: provenanceData && provenanceData.length > 0 ? provenanceData[provenanceData.length - 1].assetHash : proofRecord.fileHash,
    };
    
    setActiveCertificate(enrichedRecord);

    // If backend /api/mint already persisted this artwork during ProofOfCreation, don't duplicate it
    if (proofRecord.txResult?.persistedArtwork) {
      setUserCreatedPosts(prev => [proofRecord.txResult.persistedArtwork, ...prev]);
      return;
    }
    
    // Add newly minted artwork (from Mainnet wallet or fallback) to Verified Feed via Backend API
    const uploadPreview = await compressImageDataUrl(imagePreview);
    const newPostData = {
      title: proofRecord.title,
      artist: `@${proofRecord.artistName.replace(/\s+/g, '_').toLowerCase()}`,
      finalAssetHash: enrichedRecord.finalAssetHash,
      provenanceRootHash: enrichedRecord.provenanceRootHash,
      provenanceGraph: provenanceData,
      contributionProfile: enrichedRecord.contributionProfile,
      txHash: proofRecord.txResult.txHash,
      txExplorerUrl: proofRecord.txResult.explorerUrl || '',
      signerAddress: proofRecord.txResult.signerAddress || '',
      network: proofRecord.txResult.network || '',
      confirmed: !!proofRecord.txResult.success && !String(proofRecord.txResult.txHash).startsWith('LOCAL-'),
      prompt: proofRecord.description || 'AI Art Creation',
      isPublicPrompt: true,
      finalImageBase64: uploadPreview,
      aiRatio: enrichedRecord.contributionProfile?.aiPercentage || 90
    };

    try {
      const res = await fetch('/api/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPostData)
      });
      const data = await res.json();
      if (data.success && data.artwork) {
        setUserCreatedPosts(prev => [data.artwork, ...prev]);
      }
    } catch (err) {
      console.error("Failed to sync with global backend:", err);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Navbar */}
      <Navbar
        currentNetwork={currentNetwork}
        setNetwork={setNetwork}
        activeView={activeView}
        setActiveView={setActiveView}
        onPostArtwork={() => setShowPostModal(true)}
      />

      {/* Main Container */}
      <main className="app-main" style={{ flex: 1, maxWidth: '1280px', width: '100%', margin: '0 auto', padding: '2rem 1.5rem' }}>
        
        {/* VIEW 1: AI ART STUDIO */}
        {activeView === 'studio' && (
          <AiStudio
            onArtCreated={handleArtCreatedFromStudio}
            currentNetwork={currentNetwork}
          />
        )}

        {/* VIEW 2: VERIFIED ART FEED */}
        {activeView === 'feed' && (
          <GalleryFeed
            userPosts={userCreatedPosts}
            onRemixArt={(item) => setActiveView('studio')}
            onPostArtwork={() => setShowPostModal(true)}
          />
        )}

        {/* VIEW 3: REMIX LINEAGE TREE */}
        {activeView === 'lineage' && (
          <RemixTree
            onSelectRemix={(node) => setActiveView('studio')}
          />
        )}

        {/* VIEW 4: FORENSIC DETECTOR */}
        {activeView === 'detector' && (
          <div>
            <ImageUploader
              onImageSelected={handleImageSelected}
              isAnalyzing={isAnalyzing}
              selectedFile={selectedFile}
              imagePreview={imagePreview}
            />

            {analysis && (
              <AiDetector
                analysis={analysis}
                imagePreview={imagePreview}
                onProceedToProof={() => setShowProofWizard(true)}
              />
            )}

            {showProofWizard && selectedFile && analysis && (
              <ProofOfCreation
                selectedFile={selectedFile}
                imagePreview={imagePreview}
                provenanceData={provenanceData}
                analysis={analysis}
                currentNetwork={currentNetwork}
                onCertificateGenerated={handleCertificateGenerated}
              />
            )}
          </div>
        )}

        {/* VIEW 5: PUBLIC VERIFICATION PORTAL */}
        {activeView === 'verify' && (
          <div>
            <VerificationPortal />
            <div style={{ marginTop: '2rem' }}>
              <TamperDetection />
            </div>
          </div>
        )}

      </main>

      {/* Printable Provenance Certificate Modal */}
      {activeCertificate && (
        <BlockchainCertificate
          record={activeCertificate}
          imagePreview={imagePreview}
          onClose={() => setActiveCertificate(null)}
        />
      )}

      {/* Post Artwork Modal */}
      {showPostModal && (
        <PostArtworkModal
          onClose={() => {
            setShowPostModal(false);
            setActiveView('feed');
          }}
          onPosted={(newPost) => {
            setUserCreatedPosts(prev => [newPost, ...prev]);
          }}
        />
      )}

      {/* Footer */}
      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.08)', padding: '1.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(5, 8, 20, 0.9)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>VERIART AI PLATFORM</strong> — Soulbound Proof of Origin & Verified Art Community
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span>Solana Devnet (Zero Gas)</span>
            <span>Polygon Amoy Testnet</span>
            <span>IPFS Storage</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
