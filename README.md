# Seven Letters

A daily timed word puzzle. Seven letters, three minutes, one attempt per day.

Play: https://codydavis095-coder.github.io/seven-letters/

## Files
- `index.html`: the whole game (no build step)
- `words.json`: valid answers, 3 to 7 letters
- `puzzles.json`: daily source words. **Only add new puzzles at the end; never reorder or remove.** Challenge codes (`SL-<puzzle#>-<score>`) depend on the order.
- `manifest.webmanifest`, `icons/`: "Add to Home Screen" support

## Test
```
node --test tests/game.test.mjs
```
Runs automatically on every pull request.

## Save to your home screen
- iPhone (Safari): Share → Add to Home Screen
- Android (Chrome): menu → Add to Home screen / Install app
