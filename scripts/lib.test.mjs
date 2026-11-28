import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { esc, layoutPills, monthNum, renderAll, roleMonthsByYear, THEMES } from './lib.mjs';

const profile = JSON.parse(readFileSync(new URL('../data/profile.json', import.meta.url)));
const now = new Date('2026-11-28');

test('esc and month math', () => {
  assert.equal(esc(`a&<"'>`), 'a&amp;&lt;&quot;&#39;&gt;');
  assert.equal(monthNum('2026-01') - monthNum('2025-01'), 12);
});

test('roleMonthsByYear counts inclusive months, skips education, runs ongoing roles to today', () => {
  const groups = [
    { pillar: 'creative', rows: [{ start: '2023-11', end: '2024-02' }] },
    { pillar: 'ai', rows: [{ start: '2026-10', end: null }] },
    { pillar: 'edu', rows: [{ start: '2018-08', end: '2023-02' }] },
  ];
  assert.deepEqual(roleMonthsByYear(groups, now), { 2023: { creative: 2 }, 2024: { creative: 2 }, 2026: { ai: 2 } });
});

test('layoutPills wraps without overflowing', () => {
  const { pills, height } = layoutPills(['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc'], 200);
  for (const p of pills) assert.ok(p.x + p.w <= 200 || p.x === 0);
  assert.equal(height, 36 * (new Set(pills.map((p) => p.y)).size));
});

test('every graphic renders in both themes without broken values', () => {
  for (const t of Object.values(THEMES))
    for (const [file, svg] of renderAll(t, profile, now)) {
      assert.match(svg, /^<svg /, file);
      assert.ok(!/NaN|undefined|Infinity/.test(svg), `${file} has a broken value`);
    }
});
