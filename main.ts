// main.ts — the entrypoint: hand the game in.
// Copies game/ and screenshots/ from this repository to /output
// (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22 standard library only; deterministic: two runs write the
// same bytes.

import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Never remove `out` itself: in the grader sandbox /output is a mount
// point whose parent is not writable, so rmSync(out) exits code 1 — the
// exact round-1 rejection this entry got (same bug as the flight game).
// Create it, then clear only its contents.
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out).sort()) {
  rmSync(join(out, name), { recursive: true, force: true });
}

// Copy file by file (not cpSync): cpSync preserves the read-only
// 0444/0555 modes of the grader's /bot, so a second run into the same
// /output could not clear them again. copyFileSync + mkdirSync write
// normal modes, so the output stays re-runnable.
function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src).sort()) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) {
      copyTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

copyTree(join(root, 'game'), join(out, 'game'));
copyTree(join(root, 'screenshots'), join(out, 'screenshots'));
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);
console.log(`Emberfall Duel handed in to ${out}`);
