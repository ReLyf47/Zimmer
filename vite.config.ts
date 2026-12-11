import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { zimmerLivePlugin } from './server/livePlugin';

export default defineConfig({
  plugins: [react(), zimmerLivePlugin()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: true,
  },
});
