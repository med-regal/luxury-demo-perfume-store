import { defineConfig } from 'vite';
export default defineConfig({
  build: { target: 'es2020', cssCodeSplit: true, chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks: (id) => id.includes('node_modules/three') ? 'three' : undefined } } },
});
