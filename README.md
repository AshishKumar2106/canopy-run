# Canopy Run

**[Play Canopy Run in your browser](https://canopy-run-jungle.ashish-kumar-9429.chatgpt.site)**

Canopy Run is an original 3D endless runner set in a jungle temple. Outrun a gorilla guardian, take sharp turns, jump a collapsing bridge, and find a hidden route through the cave.

- **Play on phone or desktop:** swipe, tap the on-screen controls, or use the arrow keys. Up jumps; down slides. **P** or **Esc** pauses, **M** toggles sound.
- **Watch for cues:** turn when prompted and jump when **LEAP!** appears. Six bonus coins await in the hidden passage.
- **Choose a runner:** start as the anime-inspired Pahadi Scout. Unlock the Relic Hunter via the hidden route and the Temple Escapee by clearing the cave without stumbling.
- **Track a run:** distance in metres, coins, and score stay separate. Best scores and the optional blue replay ghost are stored in your browser.
- **Graphics:** choose Auto, Smooth, or 1080p HD. WebGL 2 uses Three.js; a software 3D renderer supports devices without WebGL.

## Run locally

No API keys, packages, or build step. From the repository root, run:

```sh
python -m http.server 8000 --directory dist
```

Open <http://localhost:8000>. On Windows, `py -m http.server 8000 --directory dist` also works.

## Test

With Node.js installed:

```sh
node --test tests/*.test.mjs
```

`dist/engine.mjs` handles the game rules; `dist/route.mjs` and `dist/course.mjs` lay out the trail. `dist/scene3d.mjs` renders the game world, and `dist/locomotion.mjs` handles running poses and the guardian's knuckle gait. Game art, geometry, and sound are generated in code.

The included Three.js files retain their [MIT license](dist/vendor/THREE-LICENSE.txt).
