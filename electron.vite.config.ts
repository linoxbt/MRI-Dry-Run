import { defineConfig } from 'electron-vite';
export default defineConfig({
  main: {},
  // A sandboxed preload cannot require npm packages at runtime, so the SDK bridge is bundled in.
  preload: {
    build: {
      externalizeDeps: { exclude: ['@smartspectra/node-sdk'] },
      rollupOptions: { output: { format: 'cjs' } },
    },
  },
  renderer: {
    optimizeDeps: {
      include: ['@smartspectra/node-sdk/renderer', '@smartspectra/node-sdk/messages'],
    },
  },
});
