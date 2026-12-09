// Run with: node --test tests/game.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const puzzles = JSON.parse(read('puzzles.json'));
const words = JSON.parse(read('words.json'));
const wordSet = new Set(words);
const html = read('index.html');

test('words.json: lowercase a-z, 3 to 7 letters, no duplicates', () => {
  for (const w of words) assert.match(w, /^[a-z]{3,7}$/, `bad word: ${w}`);
  assert.equal(wordSet.size, words.length, 'duplicate words');
});

test('words.json: no slurs or vulgar words', () => {
  for (const w of ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigger', 'faggot', 'fag', 'dyke', 'kike',
    'chink', 'gook', 'spic', 'retard', 'rape', 'rapist', 'cock', 'dick', 'pussy', 'piss', 'porn', 'tits', 'coon'])
    assert.ok(!wordSet.has(w), `blocked word in list: ${w}`);
  for (const w of ['reports', 'returns', 'units', 'records', 'insects']) assert.ok(wordSet.has(w), `missing ${w}`);
});

test('puzzles.json: unique 7-letter source words that are in words.json', () => {
  assert.equal(new Set(puzzles).size, puzzles.length, 'duplicate puzzle');
  for (const p of puzzles) {
    assert.match(p, /^[a-z]{7}$/, `bad puzzle: ${p}`);
    assert.ok(wordSet.has(p), `puzzle not in word list: ${p}`);
  }
});

test('puzzles.json is append-only (challenge codes depend on order)', () => {
  const snap = JSON.parse(read('tests/puzzles.snapshot.json'));
  assert.ok(puzzles.length >= snap.length, 'puzzles were removed');
  assert.deepEqual(puzzles.slice(0, snap.length), snap,
    'existing puzzles were changed or reordered; only add new ones at the end');
});

test('every puzzle has a decent number of answers', () => {
  const count = (s) => { const c = {}; for (const ch of s) c[ch] = (c[ch] || 0) + 1; return c; };
  for (const p of puzzles) {
    const pc = count(p);
    const n = words.filter((w) => { const wc = count(w); return Object.keys(wc).every((k) => wc[k] <= (pc[k] || 0)); }).length;
    assert.ok(n >= 10, `puzzle ${p} has only ${n} answers`);
  }
});

test('scoring, ranks and hints match the game rules', () => {
  const grab = (name) => {
    const m = html.match(new RegExp(`var ${name}=([^;]+);`));
    assert.ok(m, `${name} not found in index.html`);
    return Function(`return (${m[1]})`)();
  };
  assert.deepEqual(grab('PTS'), { 3: 1, 4: 2, 5: 4, 6: 6, 7: 12 });
  assert.deepEqual(grab('TIERS'), [['Rookie', 0], ['Warming up', 0.08], ['Solid', 0.2], ['Sharp', 0.35], ['Great', 0.55], ['Genius', 0.75]]);
  assert.match(html, /var HINT_COST=2, HINT_MAX=3;/);
  // Share text must build from the same constants, not hard-coded numbers.
  const share = html.slice(html.indexOf('function shareText'), html.indexOf('function copyText'));
  assert.ok(share.includes('TIERS[ti][0]'), 'share text rank must come from TIERS');
  assert.ok(share.includes("SL-'+G.idx+'-'+sc"), 'challenge code format changed');
});

test('home-screen files exist and are linked', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), `missing ${i.src}`);
  for (const href of ['manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/favicon.png']) {
    assert.ok(html.includes(`href="${href}"`), `index.html does not link ${href}`);
    assert.ok(existsSync(new URL(href, root)), `missing ${href}`);
  }
  assert.ok(html.includes("fetch('words.json')") && html.includes("fetch('puzzles.json')"), 'data must load by relative path');
});

test('no double-tap zoom on taps, but pinch zoom stays allowed', () => {
  assert.match(html, /touch-action:\s*manipulation/, 'buttons/tiles need touch-action: manipulation');
  const vp = html.match(/<meta name="viewport" content="([^"]*)"/)[1];
  assert.doesNotMatch(vp, /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?![.\d])/, 'do not block pinch zoom');
});

test('daily share text is spoiler-free and links the site', () => {
  const grab = (name) => html.match(new RegExp(`var ${name}=([^;]+);`))[1];
  const src = html.slice(html.indexOf('/* ---------- sharing'), html.indexOf('function shareOut'));
  const answers = ['tan', 'ant', 'rat', 'tar', 'art', 'rant', 'tarn', 'train', 'strain', 'trains', 'transit'];
  const found = ['tan', 'rant', 'train', 'transit'];
  const make = Function('G', 'load', `
    var PTS=${grab('PTS')}, TIERS=${grab('TIERS')}, HINT_COST=2, SITE=${grab('SITE')};
    function netScore(){return Math.max(0,G.found.reduce(function(a,w){return a+PTS[w.length]},0)-G.hints*HINT_COST)}
    function tierIndex(s){var t=0;for(var i=0;i<TIERS.length;i++)if(s>=Math.ceil(TIERS[i][1]*G.max))t=i;return t}
    ${src}
    return shareText();`);
  const G = { mode: 'daily', day: 4, idx: 4, found, answers, hints: 1, max: 60, role: null };
  const text = make(G, () => ({ lastDay: 4, streak: 3 }));
  assert.match(text, /^Seven Letters No\. 5 · /);
  assert.ok(text.includes('https://codydavis095-coder.github.io/seven-letters/'), 'share text must link the game');
  assert.ok(text.includes('🔥3'), 'streak missing');
  assert.ok(text.includes('7 🌟'), 'seven-letter row missing');
  for (const w of answers) assert.ok(!text.toLowerCase().includes(w), `share text leaks the word "${w}"`);
});

/* ---------- Daily Mini crossword ---------- */
import vm from 'node:vm';
const xwords = JSON.parse(read('crosswords.json'));
const xwSrc = read('crossword.js');
const xw = (() => {
  const ctx = { window: {}, document: { getElementById: () => null }, localStorage: { getItem: () => null, setItem() {} }, Date, Math, JSON, String, Object, Array };
  vm.runInNewContext(xwSrc, ctx);
  return ctx.window.SevenLettersCrossword;
})();
const BLOCK = ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'fag', 'dyke', 'kike', 'spic', 'rape', 'cock', 'dick',
  'piss', 'porn', 'tits', 'coon', 'slave', 'kill', 'drug', 'sex', 'gun', 'dead', 'death', 'hell', 'damn', 'bomb', 'drunk'];

test('crosswords.json: valid 5x5 grids, every answer a real word, clues for every answer', () => {
  assert.ok(xwords.length >= 90, `only ${xwords.length} minis`);
  xwords.forEach((p, i) => {
    const tag = `mini ${i + 1}`;
    assert.equal(p.rows.length, 5, tag);
    for (const r of p.rows) assert.match(r, /^[a-z#]{5}$/, `${tag}: bad row ${r}`);
    const a = xw.analyse(p.rows);
    // every white square is in exactly one across and one down answer of 3+ letters
    for (let k = 0; k < 25; k++) {
      if (!a.sol[k]) continue;
      const inA = a.across.filter((e) => e.cells.includes(k)).length;
      const inD = a.down.filter((e) => e.cells.includes(k)).length;
      assert.ok(inA === 1 && inD === 1, `${tag}: square ${k} is not crossed both ways`);
    }
    const all = a.across.concat(a.down).map((e) => e.ans);
    if (i > 0) {
      // every mini after No. 1 has a theme and at least two answers that fit it
      assert.ok(typeof p.theme === 'string' && p.theme.length >= 3, `${tag}: missing theme`);
      assert.ok(Array.isArray(p.themed) && p.themed.length >= 2, `${tag}: needs 2+ theme answers`);
      for (const w of p.themed) assert.ok(all.includes(w), `${tag}: theme answer ${w} is not in the grid`);
    }
    assert.equal(new Set(all).size, all.length, `${tag}: repeated answer`);
    for (const w of all) {
      assert.ok(w.length >= 3, `${tag}: short answer ${w}`);
      assert.ok(wordSet.has(w), `${tag}: ${w} not in words.json`);
      assert.ok(!BLOCK.includes(w), `${tag}: blocked answer ${w}`);
    }
    const allClues = Object.values(p.across).concat(Object.values(p.down));
    assert.equal(new Set(allClues).size, allClues.length, `${tag}: two answers share a clue`);
    for (const [d, list] of [['across', a.across], ['down', a.down]]) {
      const clues = p[d];
      assert.deepEqual(Object.keys(clues).map(Number).sort((x, y) => x - y), Array.from(list, (e) => e.n), `${tag}: ${d} clue numbers`);
      for (const e of list) {
        const c = clues[e.n];
        assert.ok(typeof c === 'string' && c.trim().length >= 3 && c.length <= 80, `${tag}: ${e.n} ${d} clue missing or too long`);
        assert.ok(!new RegExp(`\\b${e.ans}\\b`, 'i').test(c), `${tag}: clue for ${e.ans} contains the answer`);
      }
    }
  });
});

test('crosswords.json is append-only (mini No. = position)', () => {
  const snap = JSON.parse(read('tests/crosswords.snapshot.json'));
  assert.ok(xwords.length >= snap.length, 'minis were removed');
  assert.deepEqual(xwords.slice(0, snap.length).map((p) => p.rows.join('/')), snap,
    'existing mini grids were changed or reordered; only add new ones at the end (fixing a clue is fine)');
});

test('crossword mode is wired in without touching the word game', () => {
  assert.ok(html.includes('<script src="crossword.js"></script>'), 'index.html must load crossword.js');
  assert.ok(html.includes('id="goXword"'), 'home screen needs the Daily mini button');
  assert.ok(xwSrc.includes("fetch('crosswords.json')"), 'crosswords must load by relative path');
  // Sparks is optional: crossword must feature-detect it, never assume it exists
  assert.match(xwSrc, /typeof window\.awardSparks==='function'/);
  assert.ok(xwSrc.includes("window.awardSparks('crossword',null,key)"), 'crossword pays Sparks once a day via a once-key');
});
