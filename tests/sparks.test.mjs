// Run with: node --test tests/sparks.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sparks.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// Load sparks.js with a fake localStorage and a fixed clock. No DOM, so toasts are skipped.
function load(now = new Date(2026, 11, 9, 12)) {
  const mem = {};
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now.getTime()])); } static now() { return now.getTime(); } }
  const win = { localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } } };
  vm.runInNewContext(src, { window: win, Date: FakeDate, Math, JSON, String });
  return { S: win.Sparks, win, setNow: (d) => { now = d; } };
}

test('index.html loads sparks.js before the game script', () => {
  assert.ok(html.indexOf('<script src="sparks.js"></script>') > -1);
  assert.ok(html.indexOf('src="sparks.js"') < html.indexOf('(function(){'));
});

test('awardSparks pays, and pays once per onceKey', () => {
  const { S, win } = load();
  assert.equal(win.awardSparks('crossword', null, 'crossword:0'), 15);
  assert.equal(win.awardSparks('crossword', null, 'crossword:0'), 0);
  assert.equal(win.awardSparks('crossword', 7), 7);
  assert.equal(S.balance(), 22);
  assert.equal(win.awardSparks('nothing-configured'), 0);
});

test('daily visit pays once a day with a capped streak bonus', () => {
  const { S } = load();
  assert.equal(S.checkIn(0), 5);
  assert.equal(S.checkIn(0), 0);
  assert.equal(S.checkIn(1), 6);
  assert.equal(S.checkIn(2), 7);
  for (let d = 3; d < 10; d++) S.checkIn(d);
  assert.equal(S.checkIn(10), 10, 'bonus caps at +5');
  assert.equal(S.checkIn(12), 5, 'missing a day resets the streak');
});

test('daily rank pays once per day, nothing below Solid', () => {
  const { S } = load();
  assert.equal(S.dailyRank(0, 'Warming up'), 0);
  assert.equal(S.dailyRank(0, 'Genius'), 25);
  assert.equal(S.dailyRank(0, 'Genius'), 0);
  assert.equal(S.dailyRank(1, 'Solid'), 5);
});

test('rank rewards name real ranks', () => {
  const { S } = load();
  const tiers = Function(`return (${html.match(/var TIERS=([^;]+);/)[1]})`)().map((t) => t[0]);
  for (const r of Object.keys(S.config.earn.rank)) assert.ok(tiers.includes(r), `unknown rank ${r}`);
});

test('challenge wins pay once per code and at most 3 a day', () => {
  const { S } = load();
  assert.equal(S.challengeWin('SL-1-10'), 10);
  assert.equal(S.challengeWin('SL-1-10'), 0);
  S.challengeWin('SL-2-10'); S.challengeWin('SL-3-10');
  assert.equal(S.challengeWin('SL-4-10'), 0, 'daily cap');
});

test('closet: buy, wear, and cannot overspend', () => {
  const { S } = load();
  assert.equal(S.choose('crown'), 'short');
  S.award('test', 100);
  assert.equal(S.choose('party'), 'bought');
  assert.equal(S.balance(), 60);
  assert.equal(S.choose('mint'), 'bought');
  assert.equal(S.balance(), 0);
  assert.equal(S.choose('none'), 'worn');
  assert.equal(S.choose('party'), 'worn', 'owned items are free to wear again');
  const st = S.state();
  assert.equal(st.wear, 'party'); assert.equal(st.color, 'mint');
  assert.equal(S.look().fill, '#6ff2b8');
  assert.match(S.look().front, /<path/);
});

test('extra hint: one a day and needs Sparks', () => {
  const { S, setNow } = load();
  assert.equal(S.buyExtraHint(), false);
  S.award('test', 100);
  assert.equal(S.extraHintsLeft(), 1);
  assert.equal(S.buyExtraHint(), true);
  assert.equal(S.balance(), 85);
  assert.equal(S.buyExtraHint(), false);
  setNow(new Date(2026, 11, 10, 9));
  assert.equal(S.extraHintsLeft(), 1);
});

test('every closet item has a price and every outfit draws something', () => {
  const { S } = load();
  for (const it of S.config.items) {
    assert.ok(Number.isInteger(it.price) && it.price >= 0, it.id);
    if (it.kind === 'color') assert.match(it.fill + it.edge + it.shine, /^(#[0-9a-f]{6}){3}$/);
    else if (it.id !== 'none') assert.ok(S.look({ wear: it.id }).front.length > 0, it.id);
  }
});

test('Sparks do not change scoring: hints still cost points', () => {
  assert.match(html, /var HINT_COST=2, HINT_MAX=3;/);
  assert.match(html, /function netScore\(\)\{return Math\.max\(0,wordPts\(\)-G\.hints\*HINT_COST\)\}/);
});
