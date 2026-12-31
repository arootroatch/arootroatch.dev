import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
  resolve: {
    // Astro supplies this module only inside its own build. The stand-in also
    // keeps the real keys out of the tests.
    alias: { 'astro:env/server': fileURLToPath(new URL('./tests/fake-env.ts', import.meta.url)) },
  },
});
