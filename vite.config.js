import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Required for ethers.js & Solana web3.js in browser
    'global': 'globalThis',
    'process.env': {}
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api/generate-image': { target: 'http://localhost:3001', changeOrigin: true },
      '/api/feed':           { target: 'http://localhost:3001', changeOrigin: true },
      '/api/mint':           { target: 'http://localhost:3001', changeOrigin: true },
      '/api/verify':         { target: 'http://localhost:3001', changeOrigin: true },
      '/api/status':         { target: 'http://localhost:3001', changeOrigin: true },
      '/api/health':         { target: 'http://localhost:3001', changeOrigin: true },
      '/api/artwork':        { target: 'http://localhost:3001', changeOrigin: true },
      '/uploads':            { target: 'http://localhost:3001', changeOrigin: true },
      '/api/local':          { target: 'http://localhost:3001', changeOrigin: true }
    }
  }
});
