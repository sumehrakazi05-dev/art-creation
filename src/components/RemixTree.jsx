import React, { useState } from 'react';
import { GitFork, ShieldCheck, Sparkles, ExternalLink, ArrowDown, User, Calendar, Layers } from 'lucide-react';

const REMIX_TREES_DATA = [
  {
    id: 'root-1',
    title: 'Neon Cyberpunk Valkyrie (Root Creation)',
    artist: '@cyber_samurai',
    timestamp: '2026-08-19 14:20',
    txHash: '5K9A...sol',
    network: 'Solana Devnet',
    prompt: 'Cyberpunk valkyrie with glowing neon wings, octane render',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    originality: 98,
    children: [
      {
        id: 'child-1a',
        title: 'Cyberpunk Valkyrie - Crimson Remix',
        artist: '@synth_artisan',
        timestamp: '2026-08-20 09:45',
        txHash: '0x3a4b...amoy',
        network: 'Polygon Amoy',
        prompt: 'Cyberpunk valkyrie with crimson mechanical wings, volumetric fog',
        image: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80',
        originality: 82,
        mutationNote: 'Remixed wings color & volumetric lighting',
        children: []
      }
    ]
  }
];

export default function RemixTree({ onSelectRemix }) {
  const [selectedNode, setSelectedNode] = useState(REMIX_TREES_DATA[0]);

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(121, 40, 202, 0.2)', border: '1px solid var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <GitFork size={22} color="var(--accent-purple)" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: '#fff', margin: 0 }}>
            Artwork <span className="text-gradient">Remix Lineage</span> Tree
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Blockchain-proven artwork genealogy tracking parent creations and derivative prompt remixes.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* LINEAGE GRAPH VISUALIZER */}
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Genealogy Tree Nodes
          </h4>

          {REMIX_TREES_DATA.map((root) => (
            <div key={root.id}>
              
              {/* ROOT NODE */}
              <div
                onClick={() => setSelectedNode(root)}
                style={{
                  background: selectedNode.id === root.id ? 'rgba(0, 242, 254, 0.15)' : 'rgba(15, 23, 42, 0.8)',
                  border: selectedNode.id === root.id ? '1px solid var(--accent-cyan)' : '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: selectedNode.id === root.id ? 'var(--shadow-glow-cyan)' : 'none',
                  marginBottom: '1rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img src={root.image} alt={root.title} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                  <div style={{ flex: 1 }}>
                    <span className="badge badge-human" style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem' }}>ROOT CREATION</span>
                    <h5 style={{ fontSize: '0.95rem', color: '#fff', margin: '0.2rem 0' }}>{root.title}</h5>
                    <p style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', margin: 0 }}>By {root.artist}</p>
                  </div>
                </div>
              </div>

              {/* BRANCH ARROW */}
              <div style={{ textAlign: 'center', margin: '0.5rem 0', color: 'var(--accent-purple)' }}>
                <ArrowDown size={20} />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>Prompt Remix Mutation</span>
              </div>

              {/* CHILD NODES */}
              {root.children.map((child) => (
                <div
                  key={child.id}
                  onClick={() => setSelectedNode(child)}
                  style={{
                    background: selectedNode.id === child.id ? 'rgba(121, 40, 202, 0.2)' : 'rgba(15, 23, 42, 0.8)',
                    border: selectedNode.id === child.id ? '1px solid var(--accent-purple)' : '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1rem',
                    marginLeft: '1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={child.image} alt={child.title} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                    <div style={{ flex: 1 }}>
                      <span className="badge badge-suspect" style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem' }}>DERIVATIVE REMIX</span>
                      <h5 style={{ fontSize: '0.95rem', color: '#fff', margin: '0.2rem 0' }}>{child.title}</h5>
                      <p style={{ fontSize: '0.75rem', color: 'var(--accent-purple)', margin: 0 }}>By {child.artist}</p>
                    </div>
                  </div>
                </div>
              ))}

            </div>
          ))}
        </div>

        {/* SELECTED NODE INSPECTOR */}
        <div>
          {selectedNode && (
            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.1)' }}>
              
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                <img src={selectedNode.image} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)' }} />
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: '#fff', margin: 0 }}>{selectedNode.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', margin: '0.25rem 0' }}>Created by {selectedNode.artist}</p>
                  <span className="badge badge-solana" style={{ fontSize: '0.7rem' }}>{selectedNode.network}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '0.65rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>On-Chain Soulbound Tx:</span>
                  <p className="code-text" style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>{selectedNode.txHash}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Generative Prompt:</span>
                  <p style={{ color: '#fff', background: 'rgba(0,0,0,0.5)', padding: '0.5rem', borderRadius: '4px', marginTop: '0.2rem' }}>
                    "{selectedNode.prompt}"
                  </p>
                </div>
                {selectedNode.mutationNote && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Remix Mutation Note:</span>
                    <p style={{ color: 'var(--accent-purple)', fontWeight: 600, marginTop: '0.2rem' }}>
                      {selectedNode.mutationNote}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn-purple"
                onClick={() => onSelectRemix && onSelectRemix(selectedNode)}
                style={{ width: '100%', fontSize: '0.9rem' }}
              >
                <GitFork size={16} /> Remix Prompt in AI Studio
              </button>

            </div>
          )}
        </div>

      </div>

    </div>
  );
}
