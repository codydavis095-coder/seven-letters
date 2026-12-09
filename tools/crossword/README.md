# Daily Mini crossword tools

How the 100 minis in `crosswords.json` were made. Run from this folder.

1. `vocab.py`: builds `v20.json`, common 3 to 5 letter words (SCOWL size 20 that are also in `words.json`). Needs the SCOWL tarball unpacked in `/tmp/scowl` (see `tools/build_words.py`). Edit the paths at the top if needed.
2. `fill.py v20.json <count> <seed> <cap>`: fills 5x5 grid shapes with words, skipping anything in `ban.txt`. Prints one grid per line; save to `pool_<seed>.log`. Several seeds can run at once.
3. `select.py <count>`: picks grids from the logs so no long word repeats more than 3 times, preferring words that already have clues. Writes `selected.json` and lists words that still need a clue.
4. Add clues to `clues.txt` (`word|clue`, one per line).
5. `build.py selected.json clues.txt`: writes `crosswords.json`.

**Only append new minis to the end of `crosswords.json`.** Mini No. = position, and the test snapshot (`tests/crosswords.snapshot.json`) checks that old grids never change. Fixing a clue is fine. After appending, append the new grids to the snapshot too.

## Themed minis (No. 2 onward)

Every mini after No. 1 has a daily theme (`theme`) and lists the answers that fit it (`themed`, at least two).

1. `themes.txt`: one theme per line, `Theme name|word word word`.
2. `gen.py <seed> '<Theme,Theme>' <tries>`: fills grids that hold at least two theme words; prints JSON lines. Run a few seeds in parallel and save as `out*.jsonl`.
3. `pick.py`: picks grids per theme (limits repeated answers), orders the themes so none repeats within a month, writes `themed.json`.
4. `build2.py`: writes `crosswords.json` from `themed.json`, `clues_general.txt` (`word|clue||alternate clue`, alternates rotate when a word repeats) and `clues_themed.txt` (`Theme|word|clue`, used for theme answers).

Clue style: specific and fair, moderate difficulty. Avoid one-word synonyms and clues that could fit many answers. Tests reject a clue that contains its answer and two answers in one mini that share a clue.
