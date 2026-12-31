import path from 'node:path';
import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

// The repo's postinstall put the mongod binary in the root node_modules cache; when vitest
// runs from apps/api, mongodb-memory-server would otherwise look in ~/.cache instead.
process.env.MONGOMS_DOWNLOAD_DIR ??= path.resolve(
  import.meta.dirname,
  '../../node_modules/.cache/mongodb-memory-server',
);

export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    environment: 'node',
    include: ['test/**/*.e2e-spec.ts'],
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});
