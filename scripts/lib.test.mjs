import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esc, languageMix, level, monthNum, renderTimeline, streaks } from './lib.mjs';

const d = (counts) => counts.map((count, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, count }));

test('streaks: today at zero keeps the current streak', () => {
  assert.deepEqual(streaks(d([1, 0, 2, 3, 0])), { current: 2, longest: 2, active: 3 });
  assert.deepEqual(streaks(d([1, 1, 1, 0, 0])), { current: 0, longest: 3, active: 3 });
  assert.deepEqual(streaks(d([])), { current: 0, longest: 0, active: 0 });
});

test('level buckets', () => {
  assert.equal(level(0, 10), 0);
  assert.equal(level(1, 10), 1);
  assert.equal(level(10, 10), 4);
  assert.equal(level(3, 0), 0);
});

test('esc and month math', () => {
  assert.equal(esc(`a&<"'>`), 'a&amp;&lt;&quot;&#39;&gt;');
  assert.equal(monthNum('2026-01') - monthNum('2025-01'), 12);
});

test('languageMix sums to 100 and sorts', () => {
  const mix = languageMix([
    { languages: { edges: [{ size: 30, node: { name: 'TS', color: '#3178c6' } }] } },
    { languages: { edges: [{ size: 70, node: { name: 'Astro', color: null } }, { size: 0, node: { name: 'TS', color: '#3178c6' } }] } },
  ]);
  assert.deepEqual(mix.map((l) => l.name), ['Astro', 'TS']);
  assert.equal(Math.round(mix.reduce((s, l) => s + l.pct, 0)), 100);
});

test('timeline escapes text and draws every lane', () => {
  const svg = renderTimeline({ rangeStart: '2020-01', rangeEnd: '2027-01', lanes: [
    { role: 'A & B', org: 'X', start: '2021-01', end: '2022-01', kind: 'pm' },
    { role: 'C', org: 'Y', start: '2026-10', end: null, kind: 'ai' },
  ] }, new Date('2026-11-28'));
  assert.match(svg, /A &amp; B/);
  assert.match(svg, /Oct 2026 – now/);
  assert.ok(!svg.includes('NaN'));
});
