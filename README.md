# Night Haul

A 3D browser game on Voldsfjorden, Norway. Three modes: fishing in a storm, ferry captain, and a fish van in Volda town centre.

Play: https://gcs101build.github.io/night-haul/

On an iPhone, open that link in Safari, tap Share, then Add to Home Screen. Open it once from the icon with signal; when the menu says "Ready to play offline" it no longer needs a connection.

## Working on it

The finished game sits at the top level, which is what GitHub Pages serves. Don't edit it by hand: change the sources in `src/`, then run `bash src/build.sh`.

| File | What it holds |
|---|---|
| `src/g1.js`, `g2.js`, `g3.js`, `g4.js`, `g5.js` | Sky, sea and materials; the world and boat modes; the fish van; the fishing rules (hauls, spins, Kåre, events); the ferry night (fares, events, Solveig's rival ferry) and Kåre's van |
| `src/hud.html`, `index_v3.html`, `build_game.sh` | On-screen display, start menu and page |
| `src/package.py` | Installable offline version: icons, file versions, service worker |
| `src/vehicles.py`, `vroad.py`, `vsea.py`, `vkit.py` | Every vehicle: van and cars, boats, and the modelling kit they share. `python3 vehicles.py ferry` rebuilds just one |
| `src/terrain.py`, `fleet4.py`, `trees.py`, `rock.py` | Generate the land and streets, houses and other fixed models, trees and rock |
| `src/claude_copy.py` | Makes the copy for the public Claude link in `src/site/claude`; publish both copies together |
| `src/pack.py` | Squeezes all the models into `models.bin`; the build runs it |
| `src/traffic5.py` | Plans buoy positions and boat traffic |

`terrain.py` needs `gcc -O3 -march=native -shared -fPIC erode.c -o erode.so -lm` first. It writes to `src/site`, as do `fleet4.py` and then `vehicles.py` (in that order: the first starts the file afresh), which need Blender's Python module (`pip install bpy`). Then run the build. If the opening view changes, run `poster.py` and build again: it retakes the picture shown while the game loads.

Tests, from `src/tests`: `night.py` (van starts at night, boats keep your choice), `savage.py 12` (how often a robot finishes the van on Savage; about half is right), `lamps.py` (street lamps lean over the road, stay off it, and go dark when hit), `check.py` (missing or damaged files, blocked storage, phone widths, time to open), `offline.py` (cuts the network and plays each mode), `pause.py` (pauses, restarts and leaves a run in each mode), `shotv.py bot` (drives the van on every level), `ferry.py` (sails the ferry on every level, finishing after 4 or 8 crossings), `haul.py bot` (plays the fishing mode, going home after 4, 7 or 10 catches) and `haul.py unit` (spins, ramming, sinking).

Gotchas: channel b of the noise texture `cl` is cells: used at large scale it looks like a net or crazy paving, so keep it for fine bubbles only. Window rooms are drawn by `room()` in g1.js, not modelled. Lens drops stay at the edges of the screen. vehicle models keep their size, wheel positions and lamp positions, because the game's lights, crates and collisions rely on them. Each has a simpler `_lo` copy for far away and for reflections. keep the iPhone status bar style at `black`, because `black-translucent` leaves a dead strip at the bottom. iPhones read that setting only when the icon is added, so changes to it need the icon deleted and added again. Other updates arrive on the second open.

House rules: say "buoys", never "pots"; "boat damage", never "hull"; no killer whales. The shoreline and named peaks are real, with heights drawn at 0.7 scale. The street plan and shops are invented.

## Credits

[three.js](https://threejs.org) (MIT, `lib/three-LICENSE.txt`) and Saira Condensed (SIL Open Font Licence, `fonts/OFL.txt`).
