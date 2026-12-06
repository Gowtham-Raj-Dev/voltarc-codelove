/**
 * catalog-history.json keeps one entry per IST day that the catalog changed:
 *   { date, pg, gm, added: [{ s: slug, t: title, src: "pg" | "gm" }], removed: number }
 * pg / gm = catalog size after that day's sync. The admin dashboard (admin.codelove.in → Games) reads it from
 * /data/catalog-stats.json, which prepare-catalog.mjs builds from this file.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
export const HISTORY_FILE = path.join(ROOT, "catalog-history.json");

export function istDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

export function readHistory() {
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function writeHistory(list) {
  list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  fs.writeFileSync(HISTORY_FILE, `${JSON.stringify(list, null, 1)}\n`, "utf8");
}

/** Add one sync's result to the entry for `date` (merging with an earlier sync the same day). */
export function recordChange({ date = istDate(), src, total, added = [], removed = 0 }) {
  const list = readHistory();
  const last = list.filter((e) => e.date < date).pop();
  let e = list.find((x) => x.date === date);
  if (!e) {
    e = { date, pg: last?.pg ?? 0, gm: last?.gm ?? 0, added: [], removed: 0 };
    list.push(e);
  }
  e[src] = total;
  const have = new Set(e.added.map((a) => a.src + ":" + a.s));
  for (const a of added) if (!have.has(src + ":" + a.s)) e.added.push({ s: a.s, t: a.t, src });
  e.removed += removed;
  writeHistory(list);
}
