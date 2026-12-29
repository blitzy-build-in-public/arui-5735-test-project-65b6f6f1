import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The dev server proxies `/api` to the local mock API. VITE_API_PROXY_TARGET
// overrides the target so a developer can point the proxy at another host
// without editing this file.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:4010',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
  },
});
