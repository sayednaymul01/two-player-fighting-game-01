// Neon Ronin — Dojo Clash: the hand-in program for make.fun's
// "Make the best two-player fighting game" bounty.
//
// It copies the playable game (game/) and the screenshots (screenshots/)
// into the output directory and writes output/dossier.json with the kit's
// buildDossier, so the grader can check the game and the judge can read it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed: in the grader sandbox it is
// a mount the program cannot delete, so only its contents are cleared.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const HERE = new URL('.', import.meta.url).pathname;

/** Clear only the contents of a directory, never the directory itself. */
function clearContents(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

/** Copy one tree of the repository into the output directory. */
function deliverTree(name: string): void {
  const from = join(HERE, name);
  const to = join(OUT_DIR, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in the repository`);
  cpSync(from, to, { recursive: true });
  console.log(`copied ${name}/`);
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  clearContents(OUT_DIR);
  deliverTree('game');
  deliverTree('screenshots');
  // buildDossier's bytes go straight to the file: stringifying them would
  // change the bytes the scorer compares against.
  const dossier = buildDossier(OUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote dossier.json (${dossier.length} bytes)`);
  console.log(`hand-in complete: ${OUT_DIR}`);
}

main();
