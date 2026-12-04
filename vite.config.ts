import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
const localData = `${resolve('.local').replaceAll('\\', '/')}/**`;
export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  server: { host: '127.0.0.1', strictPort: true,
    watch: { ignored: ['**/test-results/**','**/playwright-report/**','**/docs/screenshots/**',localData] },
    fs: { deny: ['**/.env*', '**/.git/**', '**/*.{crt,pem,key}', '**/supabase/**', '**/scripts/**', '**/tests/**', localData, '**/test-results/**', '**/playwright-report/**', '**/*.sql'] },
    proxy: process.env.LOCAL_PREVIEW === '1' ? { '/local-api': `http://127.0.0.1:${process.env.LOCAL_API_PORT || 4318}` } : undefined },
  define: { __LOCAL_PREVIEW__: JSON.stringify(command === 'serve' && process.env.LOCAL_PREVIEW === '1'), __PUBLIC_DEMO__: JSON.stringify(mode === 'demo') },
  build: { sourcemap: false, target: 'es2022', rollupOptions: { output: { manualChunks: { supabase: ['@supabase/supabase-js'], interaction: ['@dnd-kit/core','@dnd-kit/sortable','@dnd-kit/utilities','motion/react'] } } } },
}));
