# Seven Letters

A daily timed word puzzle. Seven letters, 90 seconds, one attempt per day.

Play: https://codydavis095-coder.github.io/seven-letters/

## Files
- `index.html`: the whole game (no build step)
- `words.json`: valid answers, 3 to 7 letters. Built from SCOWL size 60 by `tools/build_words.py` (common words only, slurs and vulgar words removed). License: `WORDLIST-LICENSE.md`
- `puzzles.json`: daily source words. **Only add new puzzles at the end; never reorder or remove.** Challenge codes (`SL-<puzzle#>-<score>`) depend on the order. Puzzle 1 is 2026-12-09; the 825 puzzles last through 2029-03-12.
- `crossword.js`, `crosswords.json`: the Daily Mini, a 5x5 crossword (no timer, no score) with a daily theme. One per day starting 2026-12-09; 100 minis, then it loops. **Only add new minis at the end.** Tools and clue list in `tools/crossword/`.
- `sparks.js`: Sparks reward coin and Zip's closet. All earn rates and prices are in `SPARKS_CONFIG` at the top. Other modes pay Sparks with `awardSparks(reason, amount, onceKey)` (see the comment at the top of the file).
- `manifest.webmanifest`, `icons/`: "Add to Home Screen" support

## Test
```
node --test tests/game.test.mjs tests/sparks.test.mjs
```
Runs automatically on every pull request.

## Save to your home screen
- iPhone (Safari): Share → Add to Home Screen
- Android (Chrome): menu → Add to Home screen / Install app
