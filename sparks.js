/* Sparks: Seven Letters' reward coin.
 *
 * Players earn Sparks for showing up and playing well, and spend them on looks for Zip
 * (outfits and colours) and on one extra hint per day. Everything is saved on this phone
 * (localStorage), so it is not cheat-proof; that is fine until there is a server.
 *
 * Other modes earn Sparks with one call:
 *
 *   awardSparks(reason, amount, onceKey)   // same as Sparks.award(...)
 *
 *   reason   short id, e.g. 'crossword'. Shown in the toast via LABELS, else as-is.
 *   amount   number of Sparks, or null to use SPARKS_CONFIG.earn[reason].
 *   onceKey  optional. If given, the award is paid at most once per key, so it is safe
 *            to call again on reload. Use Sparks.today() to build daily keys, e.g.
 *            awardSparks('crossword', null, 'crossword:' + Sparks.today()).
 *   returns  the Sparks actually paid (0 if already paid for that key).
 *
 * All earning and prices live in SPARKS_CONFIG below; tune them there.
 */
(function (root) {
  'use strict';

  var SPARKS_CONFIG = {
    earn: {
      login: 5,            // first visit of the day
      loginStreakStep: 1,  // +1 per extra day in a row...
      loginStreakMax: 5,   // ...capped at +5 (so 10 a day at most from visiting)
      rank: { Solid: 5, Sharp: 10, Great: 15, Genius: 25 }, // daily round only
      challengeWin: 10,    // beat a friend's challenge code
      challengeWinsPerDay: 3,
      crossword: 15        // daily mini crossword, paid by that mode
    },
    extraHint: { price: 15, perDay: 1 }, // a 4th hint in a round; it still costs 2 points like any hint
    items: [
      // kind 'color': Zip's body colours. kind 'hat' etc.: one accessory at a time.
      { id: 'gold', kind: 'color', name: 'Classic gold', price: 0, fill: '#ffcf33', edge: '#c98f00', shine: '#fff6c8' },
      { id: 'bubblegum', kind: 'color', name: 'Bubblegum', price: 60, fill: '#ff8fc6', edge: '#c9558f', shine: '#ffe0f0' },
      { id: 'mint', kind: 'color', name: 'Mint', price: 60, fill: '#6ff2b8', edge: '#23a872', shine: '#dcfff0' },
      { id: 'sky', kind: 'color', name: 'Sky', price: 80, fill: '#7fd3ff', edge: '#2b8fc9', shine: '#e2f6ff' },
      { id: 'sunset', kind: 'color', name: 'Sunset', price: 100, fill: '#ff9a4d', edge: '#c45f14', shine: '#ffe2c8' },
      { id: 'none', kind: 'wear', name: 'Nothing', price: 0 },
      { id: 'party', kind: 'wear', name: 'Party hat', price: 40 },
      { id: 'bow', kind: 'wear', name: 'Bow', price: 40 },
      { id: 'shades', kind: 'wear', name: 'Shades', price: 75 },
      { id: 'flower', kind: 'wear', name: 'Flower', price: 50 },
      { id: 'crown', kind: 'wear', name: 'Crown', price: 150 }
    ]
  };

  var LABELS = {
    login: 'Daily visit', rank: 'Today’s rank', challengeWin: 'Beat a friend', crossword: 'Crossword done'
  };
  var KEY = 'seven-letters-sparks-v1';
  var START = Date.UTC(2026, 11, 9);

  /* ---------- storage ---------- */
  function blank() { return { bal: 0, earned: 0, paid: {}, owned: { gold: 1, none: 1 }, color: 'gold', wear: 'none', lastVisit: null, visitStreak: 0, hintDay: null, hintUsed: 0, winsDay: null, wins: 0 }; }
  function read() {
    var s;
    try { s = JSON.parse(root.localStorage.getItem(KEY)); } catch (e) { s = null; }
    var b = blank();
    if (!s || typeof s !== 'object') return b;
    for (var k in b) if (s[k] === undefined) s[k] = b[k];
    return s;
  }
  function write(s) { try { root.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} emit(); }

  /* Local calendar day, numbered the same way as the daily puzzle (0 = 2026-12-09). */
  function today(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / 864e5); }

  var listeners = [];
  function emit() { var b = read().bal; listeners.forEach(function (f) { try { f(b); } catch (e) {} }); }

  /* ---------- earning ---------- */
  function award(reason, amount, onceKey, label) {
    if (amount == null) amount = SPARKS_CONFIG.earn[reason];
    amount = Math.floor(+amount || 0);
    if (amount <= 0) return 0;
    var s = read();
    if (onceKey) { if (s.paid[onceKey]) return 0; s.paid[onceKey] = 1; }
    s.bal += amount; s.earned += amount;
    write(s);
    toast('+' + amount + ' ✨ ' + (label || LABELS[reason] || reason));
    return amount;
  }

  /* First visit of the day: base Sparks plus a streak bonus for visiting on consecutive days. */
  function checkIn(day) {
    day = day == null ? today() : day;
    var s = read();
    if (s.lastVisit === day) return 0;
    s.visitStreak = s.lastVisit === day - 1 ? s.visitStreak + 1 : 1;
    s.lastVisit = day;
    write(s);
    var E = SPARKS_CONFIG.earn, bonus = Math.min(E.loginStreakMax, (s.visitStreak - 1) * E.loginStreakStep);
    return award('login', E.login + bonus, 'login:' + day,
      bonus ? 'Daily visit (' + s.visitStreak + ' days in a row)' : 'Daily visit');
  }

  /* Daily round finished with this rank name (Rookie ... Genius). Paid once per day. */
  function dailyRank(day, rankName) {
    var amt = SPARKS_CONFIG.earn.rank[rankName];
    if (!amt) return 0;
    return award('rank', amt, 'rank:' + day, rankName + ' today');
  }

  /* Beat a friend's challenge. Each code pays once, and only a few wins a day pay. */
  function challengeWin(code) {
    var s = read(), day = today(), E = SPARKS_CONFIG.earn;
    if (s.paid['challenge:' + code]) return 0;
    if (s.winsDay !== day) { s.winsDay = day; s.wins = 0; }
    if (s.wins >= E.challengeWinsPerDay) return 0;
    s.wins++; write(s);
    return award('challengeWin', E.challengeWin, 'challenge:' + code);
  }

  /* ---------- spending ---------- */
  function item(id) { for (var i = 0; i < SPARKS_CONFIG.items.length; i++) if (SPARKS_CONFIG.items[i].id === id) return SPARKS_CONFIG.items[i]; return null; }
  function spend(amount) {
    var s = read();
    if (amount > s.bal) return false;
    s.bal -= amount; write(s); return true;
  }
  /* Buy if needed, then wear it. Returns 'worn', 'bought', or 'short' (not enough Sparks). */
  function choose(id) {
    var it = item(id), s = read();
    if (!it) return 'short';
    var bought = false;
    if (!s.owned[id]) {
      if (s.bal < it.price) return 'short';
      s.bal -= it.price; s.owned[id] = 1; bought = true;
    }
    if (it.kind === 'color') s.color = id; else s.wear = id;
    write(s);
    return bought ? 'bought' : 'worn';
  }

  /* Extra hint: one a day, any mode except same-phone Match-up (the game decides). */
  function extraHintsLeft() {
    var s = read();
    return s.hintDay === today() ? Math.max(0, SPARKS_CONFIG.extraHint.perDay - s.hintUsed) : SPARKS_CONFIG.extraHint.perDay;
  }
  function buyExtraHint() {
    var s = read(), day = today(), P = SPARKS_CONFIG.extraHint;
    if (s.hintDay !== day) { s.hintDay = day; s.hintUsed = 0; }
    if (s.hintUsed >= P.perDay || s.bal < P.price) return false;
    s.hintUsed++; s.bal -= P.price; write(s);
    return true;
  }

  /* ---------- Zip's look ---------- */
  /* Colours and an accessory layer in Zip's 120x120 drawing space (star tip at 60,14; eyes at y 66). */
  var INK = '#3a1580';
  function look(over) {
    var s = read(), c = item((over && over.color) || s.color) || item('gold');
    var w = (over && over.wear) || s.wear;
    return { fill: c.fill, edge: c.edge, shine: c.shine, wear: w, front: wearSvg(w) };
  }
  function wearSvg(id) {
    if (id === 'party') return '<g transform="rotate(-12 60 16)"><path d="M47 22L73 22L60 -10Z" fill="#ff7ab6" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M52 12L66 12M55 3L63 3" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="-11" r="5" fill="#5ff0b0" stroke="' + INK + '" stroke-width="2"/></g>';
    if (id === 'crown') return '<path d="M44 24L42 4L52 13L60 0L68 13L78 4L76 24Z" fill="#ffd84d" stroke="#a86a00" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="18" r="3" fill="#ff7ab6"/><circle cx="50" cy="19" r="2.2" fill="#5ff0b0"/><circle cx="70" cy="19" r="2.2" fill="#7fd3ff"/>';
    if (id === 'bow') return '<g transform="rotate(20 92 36)"><path d="M92 36L78 27L80 45Z" fill="#ff5c9a" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M92 36L106 27L104 45Z" fill="#ff5c9a" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/><circle cx="92" cy="36" r="4.5" fill="#ff8fc6" stroke="' + INK + '" stroke-width="2.2"/></g>';
    if (id === 'shades') return '<path d="M40 60H58V66Q58 73 49 73Q40 73 40 66Z" fill="#1d0a4a" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M62 60H80V66Q80 73 71 73Q62 73 62 66Z" fill="#1d0a4a" stroke="' + INK + '" stroke-width="2"/><path d="M58 62H62M40 61L32 58M80 61L88 58" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M44 63L48 63M66 63L70 63" stroke="#8fe3ff" stroke-width="2" stroke-linecap="round"/>';
    if (id === 'flower') {
      var o = '';
      for (var i = 0; i < 5; i++) { var a = i * Math.PI * 2 / 5 - Math.PI / 2; o += '<circle cx="' + (30 + 7 * Math.cos(a)).toFixed(1) + '" cy="' + (36 + 7 * Math.sin(a)).toFixed(1) + '" r="5.5" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>'; }
      return o + '<circle cx="30" cy="36" r="4.5" fill="#ffcf33" stroke="' + INK + '" stroke-width="1.6"/>';
    }
    return '';
  }

  /* ---------- UI: toast, closet screen ---------- */
  var toastQ = [], toastBusy = false;
  function toast(text) {
    if (!root.document || !root.document.body) return;
    toastQ.push(text); if (!toastBusy) nextToast();
  }
  function nextToast() {
    var doc = root.document, t = toastQ.shift();
    if (!t) { toastBusy = false; return; }
    toastBusy = true;
    var el = doc.getElementById('sparkToast');
    if (!el) { el = doc.createElement('div'); el.id = 'sparkToast'; el.className = 'spark-toast'; el.setAttribute('role', 'status'); doc.body.appendChild(el); }
    el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); setTimeout(nextToast, 250); }, 2200);
  }

  var ui = null; // { paintZip(el, mood, look), back() } from the game
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function renderCloset(msg) {
    var doc = root.document, box = doc.getElementById('closet');
    if (!box || !ui) return;
    var s = read();
    function tiles(kind) {
      return SPARKS_CONFIG.items.filter(function (it) { return kind === 'color' ? it.kind === 'color' : it.kind !== 'color'; }).map(function (it) {
        var on = kind === 'color' ? s.color === it.id : s.wear === it.id, own = !!s.owned[it.id];
        var tag = on ? 'Wearing' : own ? 'Owned' : it.price + ' ✨';
        return '<button type="button" class="ci' + (on ? ' on' : '') + (!own && s.bal < it.price ? ' poor' : '') + '" data-id="' + it.id + '">' +
          '<span class="zip ci-zip" data-prev="' + it.id + '"></span><span class="ci-n">' + esc(it.name) + '</span><span class="ci-p">' + tag + '</span></button>';
      }).join('');
    }
    box.querySelector('#closetBal').textContent = s.bal;
    box.querySelector('#closetMsg').textContent = msg || '';
    box.querySelector('#closetColors').innerHTML = tiles('color');
    box.querySelector('#closetWear').innerHTML = tiles('wear');
    ui.paintZip(box.querySelector('#closetZip'), msg && /^New/.test(msg) ? 'win' : 'word', look());
    Array.prototype.forEach.call(box.querySelectorAll('[data-prev]'), function (el) {
      var it = item(el.getAttribute('data-prev'));
      ui.paintZip(el, 'idle', look(it.kind === 'color' ? { color: it.id } : { wear: it.id }));
    });
    var hl = extraHintsLeft();
    box.querySelector('#closetHint').textContent = 'Out of hints mid-round? Tap Hint to buy one extra for ' + SPARKS_CONFIG.extraHint.price +
      ' ✨ (' + (hl ? 'available today' : 'used today') + '). It still costs 2 points.';
  }
  function openCloset() {
    var doc = root.document;
    Array.prototype.forEach.call(doc.querySelectorAll('main > .screen'), function (el) { el.hidden = el.id !== 'closet'; });
    root.scrollTo && root.scrollTo(0, 0);
    renderCloset();
  }
  function mount(opts) {
    ui = opts;
    var doc = root.document, main = doc.getElementById('app');
    var st = doc.createElement('style');
    st.textContent =
      '.spark-pill{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:10px 16px;border-radius:18px;border:2px solid var(--edge);background:var(--panel);cursor:pointer;font-weight:800;font-size:15px;box-shadow:0 4px 0 rgba(0,0,0,.22)}' +
      '.spark-pill:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(0,0,0,.22)}.spark-pill b{font-family:var(--display);font-size:22px;color:var(--accent)}.spark-pill span{color:var(--muted);font-size:13px}' +
      '.spark-toast{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:50;background:var(--accent);color:var(--on-accent);font-weight:800;font-size:15px;padding:10px 18px;border-radius:99px;box-shadow:0 5px 0 var(--accent-edge),0 10px 20px rgba(0,0,0,.25);transition:transform .25s ease;pointer-events:none;max-width:92vw;text-align:center}' +
      '.spark-toast.show{transform:translate(-50%,0)}' +
      '.closet-hero{display:flex;align-items:center;gap:14px}.closet-hero .zip{width:120px;height:120px;margin:0}' +
      '.closet-bal{font-family:var(--display);font-weight:700;font-size:40px;line-height:1;color:var(--accent)}' +
      '.cgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
      '.ci{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border-radius:18px;border:2px solid transparent;background:var(--well);cursor:pointer;min-width:0}' +
      '.ci.on{border-color:var(--accent)}.ci.poor{opacity:.55}.ci .ci-zip{width:56px;height:56px;margin:0}' +
      '.ci-n{font-weight:800;font-size:13px}.ci-p{font-size:12px;color:var(--muted)}.ci.on .ci-p{color:var(--accent)}';
    doc.head.appendChild(st);
    var sec = doc.createElement('section');
    sec.className = 'screen'; sec.id = 'closet'; sec.hidden = true;
    sec.innerHTML = '<div class="top"><div><h1 class="brand">Zip’s<span>/</span>closet</h1><div class="sub">Spend Sparks on new looks.</div></div><button class="btn small" id="closetBack" type="button">Home</button></div>' +
      '<div class="closet-hero"><div class="zip" id="closetZip" aria-hidden="true"></div><div><div class="closet-bal"><span id="closetBal">0</span> ✨</div><div class="note">Sparks</div><div class="rl" id="closetMsg" aria-live="polite" style="font-weight:700;margin-top:6px"></div></div></div>' +
      '<h2 class="h">Wear</h2><div class="cgrid" id="closetWear"></div>' +
      '<h2 class="h">Colour</h2><div class="cgrid" id="closetColors"></div>' +
      '<div class="how"><div><b>Earn Sparks:</b> visit daily (' + SPARKS_CONFIG.earn.login + ', more on a streak), rank Solid or better in today’s round (' +
      SPARKS_CONFIG.earn.rank.Solid + ' to ' + SPARKS_CONFIG.earn.rank.Genius + '), beat a friend’s challenge (' + SPARKS_CONFIG.earn.challengeWin + ').</div><div id="closetHint"></div></div>';
    main.appendChild(sec);
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.ci'); if (!b) return;
      var it = item(b.getAttribute('data-id')), r = choose(it.id);
      if (r === 'short') renderCloset('Need ' + (it.price - read().bal) + ' more ✨ for ' + it.name + '.');
      else { renderCloset(r === 'bought' ? 'New look: ' + it.name + '!' : ''); if (ui.changed) ui.changed(); }
    });
    doc.getElementById('closetBack').addEventListener('click', function () { ui.back(); });
  }

  var Sparks = {
    config: SPARKS_CONFIG, today: today, award: award, balance: function () { return read().bal; },
    state: read, checkIn: checkIn, dailyRank: dailyRank, challengeWin: challengeWin,
    spend: spend, choose: choose, extraHintsLeft: extraHintsLeft, buyExtraHint: buyExtraHint,
    look: look, mount: mount, openCloset: openCloset,
    onChange: function (f) { listeners.push(f); }
  };
  root.Sparks = Sparks;
  root.awardSparks = function (reason, amount, onceKey) { return award(reason, amount, onceKey); };
})(typeof window !== 'undefined' ? window : globalThis);
