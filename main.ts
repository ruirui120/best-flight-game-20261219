import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const publicationLimits: DossierCaps = {
  game_max_bytes: 48 * 1024 ** 2,
  game_max_files: 993,
  game_path_max_bytes: 1_000,
  screenshots: { max_bytes: 256 * 1024, max: 4 },
  text_max_bytes: 160 * 1024,
};

function packageSunskip(destination: string) {
  mkdirSync(destination, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    const source = resolve(import.meta.dirname, folder);
    cpSync(source, resolve(destination, folder), { recursive: true });
  }

  // A missing route photo would still produce a valid three-image dossier.
  // Check the exported set as well as the upper limits enforced by the kit.
  const photos = readdirSync(resolve(destination, 'screenshots'));
  if (photos.length !== 4 || photos.some(name => !name.endsWith('.jpg'))) {
    throw new Error(`Expected four Sunskip JPEGs, found ${photos.join(', ')}`);
  }

  const manifest = buildDossier(destination, publicationLimits);
  if (manifest.byteLength > 1_572_864) {
    throw new Error('Combined game outline and photos exceed the dossier limit');
  }
  writeFileSync(resolve(destination, 'dossier.json'), manifest);
}

packageSunskip(resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output'));
