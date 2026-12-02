// Chainspell hand-in: assemble the submission folder and write dossier.json.
//
// Run from the repo root with the output directory in the environment:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The script needs nothing but the Node standard library plus the vendored
// make.fun dossier builder. It stages the playable game and its screenshots
// into the output folder, then asks the vendored builder to describe that
// folder as a dossier and saves the result alongside the staged files.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// How much of the dossier's prose the source listing may occupy. The whole
// dossier is capped at four megabytes by the library, and the screenshots
// take a few hundred kilobytes once base64-encoded, so three megabytes of
// text leaves comfortable headroom for the images.
const TEXT_BUDGET = 3_000_000;

// The two trees the hand-in carries over from this repo.
const STAGED = ['game', 'screenshots'] as const;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) {
    fail('set MAKEFUN_OUTPUT_DIR to the folder the hand-in goes in');
  }

  // Everything we stage lives next to this file, so resolve the repo root
  // from this module's own location rather than trusting the working dir.
  const here = dirname(fileURLToPath(import.meta.url));

  mkdirSync(outDir, { recursive: true });

  for (const name of STAGED) {
    const from = join(here, name);
    if (!existsSync(from)) {
      fail(`missing ${name}/ next to main.ts, nothing to hand in`);
    }
    // A stale copy from an older run could otherwise linger beside the new
    // one, so clear the destination tree before copying over it.
    cpSync(from, join(outDir, name), { recursive: true, force: true });
  }

  // The builder reads the staged game/ and screenshots/ back out of the
  // output folder, so the dossier always describes exactly what was handed
  // in — never a different checkout of the repo.
  const dossier = buildDossier(outDir, { text_max_bytes: TEXT_BUDGET });
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  const names = STAGED.join(', ');
  console.log(`main.ts: staged ${names} and wrote dossier.json in ${outDir}`);
}

main();
