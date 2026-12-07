// TIDEBREAK CUP — the hand-in program.
// One job: copy game/ and screenshots/ from this repository into the
// output directory and write /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Node standard library only, no network, and
// deterministic: two runs into two different folders write byte-identical
// trees (file order and contents are fixed; no timestamps are recorded).

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
// The output directory comes from MAKEFUN_OUTPUT_DIR outside the grader
// (where the grader's /output stands in); the default keeps the same
// behaviour when the variable is unset.
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function copyTree(source, target) {
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true, dereference: false });
}

function main() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  copyTree(gameDir, join(outDir, 'game'));
  copyTree(shotsDir, join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

main();
