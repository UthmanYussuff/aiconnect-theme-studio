import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset paths, so the built studio runs from any folder or static host.
export default defineConfig({ base: './', plugins: [react()] });
