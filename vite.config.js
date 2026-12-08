import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      // Proxy local OmniRoute gateway to avoid browser CORS errors
      '/api/omniroute': {
        target: 'http://127.0.0.1:20128',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/omniroute/, ''),
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('src/data/runeSvgPaths')) {
            return 'rune-vectors';
          }
          if (id.includes('node_modules')) {
            if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
            if (id.includes('/lucide-react/') || id.includes('/@google/generative-ai/')) {
              return 'vendor-libs';
            }
            return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
});
