import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

const rootEnvExists = fs.existsSync(path.resolve(__dirname, '../.env'));

export default defineConfig({
  plugins: [react()],
  envDir: rootEnvExists ? '..' : '.',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});

