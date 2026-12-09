/* Analytics: a few anonymous counts so we can see if people come back (GoatCounter).
 *
 * Off until ANALYTICS_CONFIG.goatcounter is set. While it is '', nothing loads and
 * nothing is sent; every call below does nothing.
 *
 * What is sent (never words, letters, names, codes or scores beyond a rank):
 *   - one page view per visit (GoatCounter's own count.js; no cookies)
 *   - visit-day-N    once per day: N = days since this phone first opened the game,
 *                    so visit-day-1 / visit-day-0 is the day-2 return rate, visit-day-7 the
 *                    day-7 one. Buckets after a week: 8-13, 14-29, 30-plus.
 *   - events from the game: daily-start, daily-finish-<rank>, practice-finish,
 *     matchup-finish, challenge-send, challenge-play, challenge-win, crossword-solve,
 *     crossword-reveal-all, share-text-<mode>, share-image-<mode>
 *
 * Other files send an event with:  track('event-name')   (same as Analytics.track)
 */
(function (root) {
  'use strict';

  var ANALYTICS_CONFIG = {
    // Your GoatCounter site code: the "xyz" in https://xyz.goatcounter.com. '' = analytics off.
    goatcounter: 'sevenletters',
    script: 'https://gc.zgo.at/count.js'
  };

  var STORE = 'seven-letters-analytics-v1';
  var START = Date.UTC(2026, 11, 9);
  var queue = [], ready = false, started = false;

  function on() { return /^[a-z0-9-]+$/.test(ANALYTICS_CONFIG.goatcounter || ''); }
  function load() { try { return JSON.parse(root.localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function save(o) { try { root.localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }
  function today() {
    var d = new Date();
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / 864e5);
  }
  function clean(name) { return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
  function bucket(n) {
    if (n <= 7) return String(Math.max(0, n));
    if (n <= 13) return '8-13';
    if (n <= 29) return '14-29';
    return '30-plus';
  }

  function send(path) {
    try { root.goatcounter.count({ path: path, title: path, event: true }); } catch (e) {}
  }
  function flush() {
    ready = !!(root.goatcounter && typeof root.goatcounter.count === 'function');
    if (!ready) return;
    while (queue.length) send(queue.shift());
  }

  function start() {
    if (started || !on() || !root.document) return;
    started = true;
    var s = root.document.createElement('script');
    s.async = true;
    s.src = ANALYTICS_CONFIG.script;
    s.setAttribute('data-goatcounter', 'https://' + ANALYTICS_CONFIG.goatcounter + '.goatcounter.com/count');
    s.onload = flush;
    root.document.head.appendChild(s);
  }

  function track(name) {
    if (!on()) return false;
    var p = clean(name);
    if (!p) return false;
    start();
    if (ready) send(p); else queue.push(p);
    return true;
  }

  // Once a day: how many days since this phone first played? Only a day count is kept.
  function visit(day) {
    if (!on()) return null;
    if (day == null) day = today();
    var st = load();
    if (st.first == null || day < st.first) st.first = day;
    if (st.last === day) return null;
    st.last = day;
    save(st);
    var name = 'visit-day-' + bucket(day - st.first);
    track(name);
    return name;
  }

  root.Analytics = {
    config: ANALYTICS_CONFIG,
    enabled: on,
    track: track,
    visit: visit,
    bucket: bucket,
    _queue: queue,
    _flush: flush
  };
  root.track = track;

  if (on()) { start(); visit(); }
})(typeof window !== 'undefined' ? window : this);
