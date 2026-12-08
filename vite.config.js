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
});
