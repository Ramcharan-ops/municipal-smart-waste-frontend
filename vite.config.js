import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Calls to /api are forwarded to the API Gateway, so no CORS setup is needed in development.
export default defineConfig({
  plugins: [react()],
  // Preview uses the same port, which the gateway's CORS setting allows.
  preview: { port: 5173 },
  server: {
    port: 5173,
    proxy: { '/api': process.env.GATEWAY_URL || 'http://localhost:8080' },
  },
});
