// Renders every profile graphic in a light and a dark variant into assets/{light,dark}/.
// Run: node scripts/build.mjs   (no token needed; the daily run only moves the "today" markers)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { renderAll, THEMES } from './lib.mjs';

const root = new URL('..', import.meta.url);
const profile = JSON.parse(readFileSync(new URL('data/profile.json', root)));
const now = new Date();

rmSync(new URL('assets', root), { recursive: true, force: true });
for (const [name, theme] of Object.entries(THEMES)) {
  const dir = new URL(`assets/${name}/`, root);
  mkdirSync(dir, { recursive: true });
  for (const [file, svg] of renderAll(theme, profile, now)) writeFileSync(new URL(file, dir), svg);
}
console.log(`ok: ${now.toISOString().slice(0, 10)}`);
