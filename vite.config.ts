/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  publicDir: 'public',
  build: {
    target: 'es2019',
    assetsInlineLimit: 4096,
  },
  test: {
    restoreMocks: true,
    unstubEnvs: true,
  },
});
