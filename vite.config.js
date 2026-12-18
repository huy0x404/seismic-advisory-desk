import {defineConfig} from 'vite';

// Vercel uses the default dist/ output. GitHub Pages uses `npm run pages`,
// which builds into docs/ with relative asset paths.
export default defineConfig({
  build: {outDir: 'dist', emptyOutDir: true},
});
