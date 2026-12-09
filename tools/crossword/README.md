# Daily Mini crossword tools

How the 100 minis in `crosswords.json` were made. Run from this folder.

1. `vocab.py`: builds `v20.json`, common 3 to 5 letter words (SCOWL size 20 that are also in `words.json`). Needs the SCOWL tarball unpacked in `/tmp/scowl` (see `tools/build_words.py`). Edit the paths at the top if needed.
2. `fill.py v20.json <count> <seed> <cap>`: fills 5x5 grid shapes with words, skipping anything in `ban.txt`. Prints one grid per line; save to `pool_<seed>.log`. Several seeds can run at once.
3. `select.py <count>`: picks grids from the logs so no long word repeats more than 3 times, preferring words that already have clues. Writes `selected.json` and lists words that still need a clue.
4. Add clues to `clues.txt` (`word|clue`, one per line).
5. `build.py selected.json clues.txt`: writes `crosswords.json`.

**Only append new minis to the end of `crosswords.json`.** Mini No. = position, and the test snapshot (`tests/crosswords.snapshot.json`) checks that old grids never change. Fixing a clue is fine. After appending, append the new grids to the snapshot too.
