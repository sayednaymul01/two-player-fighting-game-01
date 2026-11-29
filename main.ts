// Neon Ronin — Dojo Clash: the hand-in program.
//
// It copies the game and its screenshots into the output directory and
// writes the dossier the kit's library builds from them. It never deletes
// the output directory itself — in the grader that directory is a mount
// the program cannot remove — it only clears what is inside it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { mkdirSync, readdirSync, copyFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps from the competition's rules: the judge's text is
// capped at 160 KiB, screenshots at 4 files of 256 KiB, the game at
// 993 files and 48 MiB.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function clearContents(dir: string): void {
  // Empty the directory without removing the directory itself.
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(src: string, dst: string): number {
  // Copy a directory tree, file by file. Returns the file count.
  let count = 0;
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) {
      count += copyTree(from, to);
    } else {
      copyFileSync(from, to);
      count++;
    }
  }
  return count;
}

function main(): void {
  clearContents(OUT_DIR);

  const gameFiles = copyTree(join(REPO_ROOT, 'game'), join(OUT_DIR, 'game'));
  const shotFiles = copyTree(join(REPO_ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'));

  // The library reads game/ and screenshots/ back out of the output
  // directory and builds the dossier from exactly what was handed in.
  // Its bytes go straight to the file: stringifying them would inflate
  // the dossier and break the byte-for-byte match the gate checks.
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

  console.log(`Neon Ronin handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes -> ${OUT_DIR}`);
}

main();
