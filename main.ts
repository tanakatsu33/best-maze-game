// Lumen's deterministic static-game hand-in. No browser or build step is needed here.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repository = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const images = readdirSync(join(repository, 'screenshots'), { withFileTypes: true }).filter(file => !file.name.startsWith('.'));
if (images.length < 3 || images.length > 4 || images.some(file => !file.isFile() || !/\.(png|jpe?g)$/i.test(file.name))) {
  throw new Error('Lumen requires 3–4 regular PNG/JPEG browser screenshots.');
}
mkdirSync(destination, { recursive: true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(repository, directory), join(destination, directory), { recursive: true });
}
const dossier = buildDossier(destination, caps);
if (Buffer.byteLength(dossier) > 1572864) {
  throw new Error('Dossier exceeds this competition’s 1.5 MiB cap.');
}
writeFileSync(join(destination, 'dossier.json'), dossier);
console.log(`Lumen packaged ${images.length} screenshots; dossier ${Buffer.byteLength(dossier)} bytes.`);
