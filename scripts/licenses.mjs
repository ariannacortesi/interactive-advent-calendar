import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
const notices = ['Third-party notices — A little Christmas for you\n\nOriginal license notices for production dependencies, including the locally hosted fonts.'];
for (const [path, metadata] of Object.entries(lock.packages)) {
  if (!path || metadata.dev) continue;
  const files = await readdir(path).catch(() => []);
  const licenses = files.filter(file => /^(licen[cs]e|copying|notice)([.\-_].*)?$/i.test(file));
  for (const file of licenses) {
    const content = await readFile(join(path, file), 'utf8').catch(() => null);
    if (content) notices.push(`\n${'='.repeat(72)}\n${path.replace(/^node_modules\//, '')} ${metadata.version}\n${file}\n\n${content}`);
  }
}
await mkdir('public/assets/licenses', { recursive: true });
await writeFile('public/assets/licenses/THIRD-PARTY-NOTICES.txt', notices.join('\n'), 'utf8');
console.log('Licenze delle dipendenze e dei font incluse negli asset pubblicabili.');
