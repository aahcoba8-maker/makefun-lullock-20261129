// Lullock's hand-in (Node 22+, standard library only): copy this directory's
// game/ and screenshots/ beside this file into /output, then write
// /output/dossier.json — the summary the judge reads — with the vendored
// make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request):
// one slow rotating puzzle — eight moon phases to settle home while the
// night dims and quiets, closing on a short breathing cue.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse — more than four
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files in all, or a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function walkTree(root: string): { files: string[]; totalBytes: number } {
  const files: string[] = [];
  let totalBytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    for (const entry of readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        stack.push(path);
      } else if (entry.isFile()) {
        files.push(path);
        totalBytes += lstatSync(join(root, path)).size;
      } else {
        throw new Error(`game/${path} is not a plain file or directory`);
      }
    }
  }
  return { files, totalBytes };
}

// A quick local pre-flight, so a refusal names the file before buildDossier
// stops at its first one. The sealed scorer is still the authority.
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const { files, totalBytes } = walkTree(gameDir);
  if (files.length > caps.game_max_files) {
    problems.push(`game/ holds ${files.length} files (max ${caps.game_max_files})`);
  }
  if (totalBytes > caps.game_max_bytes) {
    problems.push(`game/ comes to ${totalBytes} bytes (max ${caps.game_max_bytes})`);
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has an invalid name`);
      }
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) {
        problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      }
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
