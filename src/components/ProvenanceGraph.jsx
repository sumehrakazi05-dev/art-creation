import React from 'react';
import { ArrowDown, Cpu, User, Image as ImageIcon, CheckCircle, Code } from 'lucide-react';

export default function ProvenanceGraph({ graphData }) {
  if (!graphData || !Array.isArray(graphData) || graphData.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        No Provenance DNA available for this artwork.
      </div>
    );
  }

  return (
    <div className="provenance-graph-container" style={{ position: 'relative', padding: '2rem 1rem' }}>
      
      {/* Vertical linking line */}
      <div style={{
        position: 'absolute',
        top: '2rem',
        bottom: '2rem',
        left: '42px', // Centered behind the icons
        width: '4px',
        background: 'linear-gradient(to bottom, var(--accent-cyan), var(--accent-purple))',
        borderRadius: '4px',
        opacity: 0.5,
        zIndex: 0
      }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', position: 'relative', zIndex: 1 }}>
        
        {graphData.map((node, idx) => {
          
          const isAI = node.actionType.startsWith('AI_');
          const isFinal = idx === graphData.length - 1;
          const NodeIcon = isAI ? Cpu : (node.actionType.includes('IMPORT') ? ImageIcon : User);
          
          return (
            <div key={idx} style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
              
              {/* Node Icon */}
              <div style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: isAI ? 'rgba(0, 242, 254, 0.15)' : 'rgba(212, 175, 55, 0.15)',
                border: `2px solid ${isAI ? '#00f2fe' : '#d4af37'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: `0 0 15px ${isAI ? 'rgba(0, 242, 254, 0.3)' : 'rgba(212, 175, 55, 0.3)'}`
              }}>
                <NodeIcon size={24} color={isAI ? '#00f2fe' : '#d4af37'} />
              </div>

              {/* Node Content Card */}
              <div className="glass-panel" style={{ 
                flex: 1, 
                padding: '1.5rem', 
                borderLeft: `4px solid ${isAI ? '#00f2fe' : '#d4af37'}`,
                position: 'relative',
                background: 'rgba(5, 8, 20, 0.6)'
              }}>
                
                {/* Arrow pointing into card */}
                <div style={{
                  position: 'absolute',
                  left: '-14px',
                  top: '18px',
                  borderTop: '8px solid transparent',
                  borderBottom: '8px solid transparent',
                  borderRight: `8px solid ${isAI ? '#00f2fe' : '#d4af37'}`,
                  opacity: 0.8
                }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {node.actionType.replace(/_/g, ' ')}
                    </h3>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {new Date(node.timestamp).toLocaleString()} • ID: {node.creatorId || 'Anonymous'}
                    </p>
                  </div>
                  
                  <span className="badge" style={{ 
                    background: isAI ? 'rgba(0, 242, 254, 0.1)' : 'rgba(212, 175, 55, 0.1)',
                    color: isAI ? '#00f2fe' : '#d4af37',
                    border: `1px solid ${isAI ? 'rgba(0, 242, 254, 0.3)' : 'rgba(212, 175, 55, 0.3)'}`
                  }}>
                    {isAI ? 'AI Agent' : 'Human Creator'}
                  </span>
                </div>

                {/* Metadata Details */}
                {node.metadata && (
                  <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '1rem', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      <Code size={14} /> Action Parameters
                    </div>
                    {Object.entries(node.metadata).map(([key, val]) => (
                      <div key={key} style={{ display: 'flex', margin: '0.25rem 0' }}>
                        <span style={{ width: '120px', color: 'var(--text-muted)' }}>{key}:</span>
                        <span style={{ color: '#fff', wordBreak: 'break-word', flex: 1 }}>{String(val)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Hashes */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                  <div style={{ padding: '0.5rem', background: 'rgba(0,242,254,0.03)', border: '1px solid rgba(0,242,254,0.1)' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>ASSET SHA-256 (STATE)</div>
                    <div style={{ color: '#00f2fe', wordBreak: 'break-all' }}>{node.assetHash || 'Pending...'}</div>
                  </div>
                  <div style={{ padding: '0.5rem', background: 'rgba(212,175,55,0.03)', border: '1px solid rgba(212,175,55,0.1)' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>NODE PROVENANCE HASH</div>
                    <div style={{ color: '#d4af37', wordBreak: 'break-all' }}>{node.nodeHash || 'Pending...'}</div>
                  </div>
                </div>

                {isFinal && (
                  <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#00e676', fontSize: '0.85rem', fontWeight: 'bold' }}>
                    <CheckCircle size={16} /> 
                    FINAL VERSION ANCHORED TO SOLANA LEDGER
                  </div>
                )}
              </div>
            </div>
          );
        })}

      </div>
    </div>
  );
}
