// Web build of the screens for a static host. Recorded session only: the SDK bridge is
// replaced by a stub, and no API key or environment variable goes into the bundle.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'src/renderer'),
  base: './',
  envPrefix: 'NO_ENV_IN_WEB_BUILD_',
  resolve: {
    alias: [{ find: /^\.\/signal$/, replacement: resolve(__dirname, 'src/renderer/src/signal.web.ts') }],
  },
  build: { outDir: resolve(__dirname, 'dist-web'), emptyOutDir: true },
});
