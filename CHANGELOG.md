# Changelog

## 2026-12-15

- First version. 51 records (50 states and D.C.) in `data/states.json` and `data/states.csv`, built from the autoerase.org state pages and data files (site commit d36a6492).
- `data/standard.json`: the #AutoErase™ Standard and Seal rules as published.
- `data/test-questions.json`: campaign-written test questions only.
- `build.mjs` regenerates the files: `node build.mjs <path-to-site-repo> [ref]`.
- Licence: CC BY 4.0 (`LICENSE`).
- Same day, after the read-back: the campaign's name is written "The AutoErase™ Campaign" everywhere in this package (the #AutoErase™ Standard keeps its hash); the README no longer claims one date for a full recheck of every statute: each record carries its own `checked` date; rebuilt from site commit b5d89572 (same 51 records, same counts).
