import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const demo = process.argv.includes('--demo');
const forbidden = [...(demo ? [] : ['Inverno', 'demo-2-0']), 'DEMO_PRIVATE_ANSWER', 'DEMO_SURPRISE_CONTENT', 'DEMO_PRIVATE_QUESTION', 'demo-only.example', '91b08ac2-eaab-4af8', 'fc29aa9e-0920-4311', '/local-api/', 'service_role'];
async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) { await scan(file); continue; }
    if (/\.(sql|map)$|^\.env/.test(entry.name)) throw new Error(`File riservato nella build: ${file}`);
    if (/\.(js|html|css|json)$/.test(entry.name)) {
      const text = await readFile(file, 'utf8');
      for (const secret of forbidden) if (text.includes(secret)) throw new Error(`Contenuto riservato nella build: ${file} (${secret})`);
    }
  }
}
await scan('dist');
console.log(demo ? 'Demo verificata: solo contenuti dimostrativi, nessun SQL, endpoint locale o sourcemap.' : 'Build verificata: nessun seed, soluzione privata, endpoint locale, identità di test o sourcemap.');
