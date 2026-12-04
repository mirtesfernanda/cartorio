const { readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const args = process.argv.slice(2);
const check = args.length === 1 && args[0] === '--check';
if (args.length > 0 && !check) {
  console.error('Usage: node scripts/assemble.cjs [--check]');
  process.exitCode = 1;
} else {
  const root = resolve(__dirname, '..');
  const artifacts = require('../config/delivery.json');

  for (const { output, sources } of artifacts) {
    const target = join(root, output);
    const assembled = Buffer.concat(sources.map(source => readFileSync(join(root, source))));

    if (check) {
      if (!assembled.equals(readFileSync(target))) {
        console.error(`${output} differs from the assembled source.`);
        process.exitCode = 1;
      }
    } else {
      writeFileSync(target, assembled);
    }
  }
}
