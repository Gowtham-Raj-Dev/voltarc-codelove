#!/usr/bin/env node
/**
 * One-off: rebuilds catalog-history.json from git history (every commit that changed games.json), then adds the
 * current gamemonetize.json as today's GameMonetize entry. After this, sync-catalog.mjs and sync-gamemonetize.mjs
 * keep the file up to date on their own.
 *
 * Usage: node scripts/build-catalog-history.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { writeHistory, istDate } from "./catalog-history.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const git = (args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

function hitsOf(text) {
  const raw = JSON.parse(text);
  const hits = Array.isArray(raw) ? raw : (raw.segments ?? []).flatMap((s) => s.hits ?? []);
  return new Map(hits.filter((h) => h?.slug).map((h) => [h.slug, h.title || h.slug]));
}

const commits = git(["log", "--reverse", "--format=%H %cI", "--", "games.json"])
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((l) => {
    const [hash, when] = l.split(" ");
    return { hash, date: istDate(new Date(when)) };
  });

const byDate = new Map();
let prev = null;
for (const c of commits) {
  const cur = hitsOf(git(["show", `${c.hash}:games.json`]));
  const e = byDate.get(c.date) || { date: c.date, pg: 0, gm: 0, added: [], removed: 0 };
  if (prev) {
    for (const [s, t] of cur) if (!prev.has(s)) e.added.push({ s, t, src: "pg" });
    for (const s of prev.keys()) if (!cur.has(s)) e.removed++;
  } else {
    e.launch = true; // first commit: the whole catalog, not "new" games
  }
  e.pg = cur.size;
  byDate.set(c.date, e);
  prev = cur;
}

// Working-tree games.json may be ahead of the last commit.
const work = hitsOf(fs.readFileSync(path.join(ROOT, "games.json"), "utf8"));
if (prev && work.size !== prev.size) {
  const d = istDate();
  const e = byDate.get(d) || { date: d, pg: 0, gm: 0, added: [], removed: 0 };
  for (const [s, t] of work) if (!prev.has(s)) e.added.push({ s, t, src: "pg" });
  for (const s of prev.keys()) if (!work.has(s)) e.removed++;
  e.pg = work.size;
  byDate.set(d, e);
}

// GameMonetize: everything in gamemonetize.json was added today.
const gmFile = path.join(ROOT, "gamemonetize.json");
if (fs.existsSync(gmFile)) {
  const gm = JSON.parse(fs.readFileSync(gmFile, "utf8")).games ?? [];
  const d = istDate();
  const e = byDate.get(d) || { date: d, pg: work.size, gm: 0, added: [], removed: 0 };
  e.pg = e.pg || work.size;
  e.gm = gm.length;
  for (const g of gm) e.added.push({ s: g.slug, t: g.title, src: "gm" });
  byDate.set(d, e);
}

// Carry totals forward so every entry has both sizes.
const list = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
let lastPg = 0, lastGm = 0;
for (const e of list) {
  if (!e.pg) e.pg = lastPg;
  if (!e.gm) e.gm = lastGm;
  lastPg = e.pg;
  lastGm = e.gm;
}
writeHistory(list);
for (const e of list) {
  const pg = e.added.filter((a) => a.src === "pg").length, gm = e.added.filter((a) => a.src === "gm").length;
  console.log(`${e.date}  playgama=${e.pg} gamemonetize=${e.gm}  ${e.launch ? "(launch)" : `+${pg} pg, +${gm} gm, -${e.removed}`}`);
}
