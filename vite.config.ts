import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the build run from any directory, such as a GitHub Pages project site.
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'happy-dom',
    coverage: {
      include: ['src/**/*.ts', 'tools/script-parser.ts'],
      exclude: ['src/main.ts', 'src/types.ts'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
