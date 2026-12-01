// HALOCLAST: the make.fun "best arcade game" entry program (Node 22, standard library only).
//
// The game is game/: an original twin-stick arena shooter in plain ES modules on a 2D canvas, no
// library and no network. Its one rule: enemy bullets that graze your halo are caught and orbit
// you, each one +1 to the multiplier; held bullets heat up, so you fling them back (right click)
// before the halo bursts. Ten enemy kinds, three bosses, fifteen authored waves then endless
// escalation, seven power-ups, a ten-card upgrade draft with a sector map, synthesized sound, a
// local high-score table with run stats. screenshots/ holds four real renders of the game's own code, staged by ?shot= scenes in
// which the built-in autopilot plays a seeded run (tools/shoot.mjs takes them).
//
// This program hands the entry in: it copies game/ and screenshots/ beside it into the output
// directory (/output, or MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the
// kit's unchanged vendor/makefun-game.ts, then prints what the judge's outline will be built from.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, isSourcePath, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps for this bounty (RULES, "The gate"): only text_max_bytes shapes the dossier's bytes. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file under `dir`, as paths relative to it. */
function walk(dir: string, base = dir): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(path, base));
    else found.push(relative(base, path));
  }
  return found;
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);

  // A short report: the source the outline is drawn from, and whether the text cap cut any of it.
  const sources = walk(join(out, 'game')).filter((path) => isSourcePath(path));
  const sourceBytes = sources.reduce((sum, path) => sum + statSync(join(out, 'game', path)).size, 0);
  const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  const text = new TextDecoder().decode(dossier);
  const cut = /Cut at|left out/.test(text);
  const room = CAPS.text_max_bytes - sourceBytes;
  console.log(`HALOCLAST: ${sources.length} source files, ${sourceBytes} bytes (text cap ${CAPS.text_max_bytes}, ${room} bytes of room)`);
  console.log(`screenshots: ${shots.join(', ')}`);
  console.log(`dossier.json: ${dossier.byteLength} bytes${cut ? ' (the text cap cut some source)' : ', every source whole'}`);
}

try {
  handIn();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
