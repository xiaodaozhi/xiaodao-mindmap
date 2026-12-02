import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// npm sets npm_execpath when running this script, including on Windows.
const npmCli = process.env.npm_execpath;
const consumer = mkdtempSync(join(tmpdir(), 'mindmap-consumer-'));
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit' });
try {
  run(process.execPath, [npmCli, 'pack', '--silent', '--pack-destination', consumer], process.cwd());
  const tarball = join(consumer, readdirSync(consumer).find(name => name.endsWith('.tgz')));
  for (const example of ['consumer.ts', 'consumer.mjs']) {
    copyFileSync(join('tests', example), join(consumer, example));
  }
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'map-consumer', private: true, type: 'module' }));
  const versions = process.argv.slice(2);
  for (const version of versions.length ? versions : ['3.4.38', '3.5.45', '3.4.0']) {
    run(process.execPath, [npmCli, 'install', '--prefer-offline', '--no-audit', '--no-fund', '--ignore-scripts', 'vue@' + version, tarball], consumer);
    run(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--target', 'ES2020', '--module', 'ESNext', '--moduleResolution', 'bundler', 'consumer.ts'], consumer);
    run(process.execPath, ['consumer.mjs'], consumer);
    console.log('Package consumer passed with Vue', version);
  }
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
