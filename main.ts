// Lentera Bandengan — hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ beside this file into
// /output (MAKEFUN_OUTPUT_DIR stands in outside the grader) and writes
// /output/dossier.json with the kit's vendored buildDossier, byte for byte
// what the gate rebuilds. Paths resolve from this file itself, never from
// the working directory: the grader runs `node /bot/main.ts` with CWD `/`.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  const to = join(out, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));

// The grader reads /output as another user and this VM's umask is 0007, so
// make every written file world-readable and every directory we created
// inside the output traversable. Never chmod the output root itself: in
// the grader it is a root-owned mount and chmod there fails with EPERM.
function makeReadable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      makeReadable(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}
makeReadable(out);
chmodSync(join(out, 'dossier.json'), 0o644);

const dossierBytes = statSync(join(out, 'dossier.json')).size;
console.log(
  'Lentera Bandengan: game/, screenshots/ and dossier.json (' +
    dossierBytes + ' bytes) written to ' + out,
);
