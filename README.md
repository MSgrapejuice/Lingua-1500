# Lingua 1500

An installable web app to learn or refresh Spanish (Spain), Portuguese (Brazil) and Italian from English: 1500 words and 80 everyday phrases, with spaced reviews. Plain HTML, CSS and JavaScript. Works offline.

- `docs/` is the app, published with GitHub Pages (branch `main`, folder `/docs`).
- `source/` is the word list. Edit it there, then run `python3 tools/build_words.py`, which writes `docs/words.js` and refuses gaps and duplicates.
- `source/ids.json` keeps the permanent word ids. Never change an id, and never rename the storage key in `docs/app.js`: people would lose their progress.
- After any change in `docs/`, raise `VERSION` in `docs/sw.js`, so phones download it.
- `docs/config.js` holds the Firebase project ID used for sync. Empty means sync is hidden. `firebase/firestore.rules` are the storage rules. Progress is encrypted on the device with the private sync code before it is stored.
- `tests/e2e.js` runs the app in Chromium at phone and laptop size. Part C needs the Firestore emulator.

The word list was compared with the [FrequencyWords](https://github.com/hermitdave/FrequencyWords) lists to find gaps. Fonts: Inter and Space Grotesk, SIL Open Font License.
