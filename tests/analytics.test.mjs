// Run with: node --test tests/analytics.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../analytics.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// Load analytics.js with a fake page. code = GoatCounter site code ('' = off).
function load(code = '', now = new Date(2026, 11, 9, 12), mem = {}) {
  const scripts = [];
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now.getTime()])); } static now() { return now.getTime(); } }
  const win = {
    localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } },
    document: {
      createElement: () => ({ setAttribute(k, v) { this[k] = v; } }),
      head: { appendChild: (s) => scripts.push(s) }
    }
  };
  const code2 = src.replace(/goatcounter: '[^']*',/, `goatcounter: ${JSON.stringify(code)},`);
  vm.runInNewContext(code2, { window: win, Date: FakeDate, Math, JSON, String });
  const sent = [];
  const fireLoad = () => { win.goatcounter = { count: (o) => sent.push(o) }; scripts[0].onload(); };
  return { A: win.Analytics, win, scripts, sent, fireLoad, mem };
}

test('with no site code: no script, nothing sent', () => {
  const { A, scripts, win } = load();
  assert.equal(A.enabled(), false);
  assert.equal(A.track('daily-start'), false);
  assert.equal(A.visit(3), null);
  assert.equal(win.track('x'), false);
  assert.equal(scripts.length, 0);
});

test('bad site codes stay off', () => {
  for (const c of ['https://x.goatcounter.com', 'a b', 'X"><script>']) assert.equal(load(c).A.enabled(), false);
});

test('when on: loads count.js once, queues until loaded, then sends events', () => {
  const { A, scripts, sent, fireLoad } = load('sevenletters');
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://gc.zgo.at/count.js');
  assert.equal(scripts[0]['data-goatcounter'], 'https://sevenletters.goatcounter.com/count');
  A.track('Daily finish Solid');
  assert.equal(sent.length, 0);
  fireLoad();
  assert.deepEqual(sent.map((o) => o.path), ['visit-day-0', 'daily-finish-solid']);
  assert.ok(sent.every((o) => o.event === true));
  A.track('share-text-daily');
  assert.equal(sent.at(-1).path, 'share-text-daily');
  assert.equal(scripts.length, 1);
});

test('visit-day counts days since first visit, once per day', () => {
  const mem = {};
  let r = load('sevenletters', new Date(2026, 11, 9, 12), mem);
  assert.equal(r.A.visit(), null, 'day 0 already counted on load');
  assert.equal(r.A.visit(1), 'visit-day-1');
  assert.equal(r.A.visit(1), null);
  r = load('sevenletters', new Date(2026, 11, 16, 9), mem);
  r.fireLoad();
  assert.deepEqual(r.sent.map((o) => o.path), ['visit-day-7']);
  assert.equal(r.A.visit(10), 'visit-day-8-13');
  assert.equal(r.A.visit(20), 'visit-day-14-29');
  assert.equal(r.A.visit(60), 'visit-day-30-plus');
  assert.deepEqual(Object.keys(JSON.parse(mem['seven-letters-analytics-v1'])).sort(), ['first', 'last']);
});

test('index.html loads analytics.js first and events never carry words', () => {
  assert.ok(html.indexOf('src="analytics.js"') > -1);
  assert.ok(html.indexOf('src="analytics.js"') < html.indexOf('src="sparks.js"'));
  const calls = [...html.matchAll(/track\(('[^;]*?)\)[;}]/g)].map((m) => m[1]);
  assert.ok(calls.length >= 8);
  for (const a of calls) assert.match(a, /^'[a-z-]+'(\+(TIERS\[tierIndex\(score\)\]\[0\]|modeName\(\)))?$/, a);
});

test('shipped config uses the sevenletters GoatCounter site', () => {
  assert.match(src, /goatcounter: 'sevenletters',/);
});
