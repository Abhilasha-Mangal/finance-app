import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const proxyPort = process.env.PORT ?? '8787';

export default defineConfig({
  plugins: [react()],
  build: {
    // Recharts dominates the bundle (~700 kB). Fine for a lab; code-split if this grows.
    chunkSizeWarningLimit: 800,
  },
  server: {
    proxy: {
      '/api': `http://localhost:${proxyPort}`,
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
  },
});
