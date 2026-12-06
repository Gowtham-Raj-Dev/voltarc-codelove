#!/usr/bin/env node
/**
 * Keeps the static export under GitHub Pages' ~1 GB site limit by deleting router payloads the browser never uses:
 *
 * - `__next._full.txt` in every folder but the root: a second copy of `index.txt`; the router does not request it.
 * - `__next._index.txt` in every folder but the root, when it matches the root copy (apart from one tree number):
 *   the root layout's segment, which the router always loads from `/__next._index.txt`.
 * - `index.txt` in each game folder (out/game/<slug>/): only used for a client-side jump to a game that was not
 *   prefetched. Without it the router falls back to loading the game page normally, which works the same.
 *
 * With the carousel fix, each game page drops from ~326 KB to ~172 KB, so ~4,200 game pages fit with room to spare.
 */
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("out");
if (!fs.existsSync(OUT)) process.exit(0);

const rootIndexFile = path.join(OUT, "__next._index.txt");
// Per-folder copies differ from the root one only in the tree node's "h" number, so compare without it.
const layoutKey = (buf) => buf.toString("utf8").replace(/"h":\d+/g, '"h":0');
const rootIndex = fs.existsSync(rootIndexFile) ? layoutKey(fs.readFileSync(rootIndexFile)) : null;
const GAME_DIR = path.join(OUT, "game");
let removed = 0;
let freed = 0;

function drop(file) {
  freed += fs.statSync(file).size;
  fs.rmSync(file);
  removed++;
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (dir === OUT) continue;
    if (entry.name === "__next._full.txt") drop(full);
    else if (entry.name === "__next._index.txt" && rootIndex && layoutKey(fs.readFileSync(full)) === rootIndex) drop(full);
    else if (entry.name === "index.txt" && path.dirname(dir) === GAME_DIR) drop(full);
  }
}

function size(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile()) total += fs.statSync(path.join(entry.parentPath, entry.name)).size;
  }
  return total;
}

walk(OUT);
const mb = (n) => (n / 1024 / 1024).toFixed(1);
console.log(`trim-export: removed ${removed} unused router files (${mb(freed)} MB); out/ is now ${mb(size(OUT))} MB`);
