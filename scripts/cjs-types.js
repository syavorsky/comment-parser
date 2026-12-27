// TypeScript resolves types for "lib/*.cjs" from "lib/*.d.cts" only.
// This makes a .d.cts copy of each .d.ts file in the given directory,
// the .d.ts files stay for the legacy "node10" module resolution.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function convert(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      convert(path);
    } else if (path.endsWith('.d.ts')) {
      const source = readFileSync(path, 'utf8');
      writeFileSync(
        path.replace(/\.d\.ts$/, '.d.cts'),
        // relative specifiers, both `from './x.js'` and `import('./x.js')`
        source.replace(/(['"])(\.{1,2}\/[^'"]+)\.js\1/g, '$1$2.cjs$1')
      );
    }
  }
}

convert(process.argv[2]);
