# 🍁 Carleton University — Campus Simulator

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="https://img.shields.io/badge/▶_PLAY_THE_SIMULATOR-c8102e?style=for-the-badge&labelColor=1a1a1a" alt="Play the simulator" height="48"></a>
</p>

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="docs/screenshot.png" alt="Title screen — click to play the Carleton Campus Simulator" width="900"></a>
</p>

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="docs/campus.png" alt="In the sim at Dunton Tower" width="900"></a>
</p>

<p align="center">
  <b><a href="https://carleton-campus-simulator.vercel.app/">https://carleton-campus-simulator.vercel.app/</a></b><br>
  Free in the browser · no install
</p>

A walkable, bikeable, raven-raising 3D recreation of Carleton University in Ottawa, running entirely in your browser. Built from real OpenStreetMap footprints, terrain tiles and architectural references — no game engine, no installs, just Three.js and a lot of school spirit.

**Why this exists.** Inspired by the [Stanford Simulator](https://github.com/Stanford-Simulator/stanford-simulator) project and its community world map — the idea that every campus deserves a playable version of itself, built by the people who actually walk it. This repo is Carleton's entry, forked from the [York Campus Simulator](https://github.com/Naeem404/york-campus-simulator) engine: the map pipeline, the façade system, the interiors engine and the game framework are all here, waiting for Carleton students to make every building, tunnel and inside joke truer to the real campus. The goal isn't one person's impression of campus — it's a version the community keeps correcting until it feels like home.

[![License: MIT](https://img.shields.io/badge/license-MIT-2e5761?style=for-the-badge)](LICENSE)
[![Map data: ODbL](https://img.shields.io/badge/map%20data-ODbL%201.0-31786a?style=for-the-badge)](https://opendatacommons.org/licenses/odbl/1-0/)

> **Unofficial fan project.** Not affiliated with or endorsed by Carleton University.

## What's inside

- **949 real building footprints** — the whole core campus plus the surrounding blocks, extruded from OpenStreetMap with material-aware façades: Dunton Tower, MacOdrum Library, Loeb, Nicol, Richcraft Hall, Nideyinàn, the Azrieli buildings, Mackenzie, Herzberg, Minto Centre, Tory, Southam, Paterson, Architecture, Athletics, and the residences
- **60 explorable interiors across 259 simulated floors** — MacOdrum's five floors, a walk on the Dunton roof, lecture blocks and residence shells
- **The tunnels** — OSM ways named Tunnel A–G (plus mapped campus walkways), with signs, lighting, and doors into nearby buildings. Links 18–28 m from a centerline are marked approximate
- **A rideable O-Train** — Line 2 (the Trillium Line) at Carleton station, on the Ellwood Subdivision
- **The Rideau** — river banks from OSM, clipped to the map, plus the Rideau Canal and Dow's Lake
- **A campus cart** — driveable at 32 km/h (a game vehicle, not a Carleton fleet vehicle)
- **A real autumn** — late-afternoon Ottawa light over concrete academic blocks and Dunton's red crown
- **Character customization** — body shape, gender, hoodie, hair and skin
- **Campus culture** — raise a raven (F), a tunnel sprint toast, and the founding year 1942 on the Azrieli AV panel

### 🏅 Five unlockable pixel-art mini-games

| Game | Location | The challenge |
|---|---|---|
| 🏋️ Ravens Weight Room | Athletics Building | Timing meter — five reps on a shrinking green zone |
| 🤖 Lab Arm | Mackenzie Building | Claw machine over a moving conveyor belt |
| 📚 The Missing Book | MacOdrum Library | Match the call number to the right spine, all five floors |
| 🎬 Movie Night | Azrieli Theatre | AV keypad (1942) + Carleton trivia → animated pixel short |
| 📣 Ravens Chant | Fieldhouse | Simon-style call-and-response led by the raven |

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Mouse drag | Look |
| Shift | Run |
| Space | Jump |
| B | Bike |
| C | Drive the campus cart |
| F | Raise a raven |
| J | Jetpack (hold Space to fly) |
| E | Interact |
| V | First person |
| G | Building directory |
| M | Map / floor guide |

Mobile is fully supported — thumbstick, swipe look, tap controls.

## Run it locally

```bash
npm ci
npm run dev
```

Node 22.12+ or 24. `npm run build` makes the static `dist` site; `npm test` runs the Playwright desktop + mobile checks (`npx playwright install chromium --only-shell` first). `node check-campus.mjs` runs the deep audit: every entrance, all 259 floor spawns, and automated playthroughs of all five mini-games.

## 🤝 Contribute — build your own block

This started as a retarget of York's campus engine, but a campus is never finished. Contributions are very welcome — fork it, PR it, or open an issue with a photo of what looks wrong.

Great first contributions:

- **More accurate interiors** — know the real layout of MacOdrum, the UC, or a lecture hall? Replace an illustrative floor with the real thing. Interiors live in `inside.js` — floors are built from instanced blocks, one file, no engine tooling.
- **Better tunnels** — the official [campus tunnel map](https://carleton.ca/campus/wp-content/uploads/sites/173/2025/12/Campus-Map-Tunnels-Nov-2025.pdf) is denser than OSM. Improve the network on OpenStreetMap, then re-bake.
- **New mini-games** — every game is a ~50-line DOM fragment in `games.js` with a `win()` callback. Add an activity anywhere on campus: a Rideau lookout, a Bronson run, a Dunton elevator race.
- **Building accuracy** — the façade system in `campus.js` maps names and OSM `building` / `building:material` tags to finishes. Have photos of a building we got wrong? Pick a finish or add a new one.
- **Landmarks and props** — public art, better ravens, canal boats. Everything is generated in code; `box()`, `tube()` and `part()` are your friends.
- **Culture** — inside jokes, traditions, chants. The traditions map in `campus.js` toasts you when you walk into each named turf.
- **Map data** — improve the campus on OpenStreetMap, then regenerate `map.json` with `python bake.py` (see below). Better upstream data = better simulator for everyone.

Campus-specific names, materials, and mini-game venues live in [`campus.js`](campus.js). Another campus can reuse the renderer by replacing that module and re-baking.

### How to add a mini-game

1. In `games.js`: add `{venue:'Exact OSM building name', title, desc}` to `games`, then write a `builder (win) => DOMFragment` — call `win()` when the player earns it.
2. In `inside.js`: the marker appears automatically on floor 1 of that venue (or every floor if it's MacOdrum Library).
3. Run `node check-campus.mjs` — extend the driver in that file to playtest your game end-to-end.

That's it. No build config, no new dependencies — prefer it that way.

## Map data

Footprints, roads, trees, land cover, rails, tunnels and fixtures: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived database (`map.json`, served as `carleton-data.json`) stays under ODbL 1.0.

Elevation: [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), Terrarium zoom 13, tile `2373/2934`, interpolated and smoothed.

Regenerate: Python 3 + Pillow + Shapely. `python bake.py` downloads `https://api.openstreetmap.org/api/0.6/map?bbox=-75.7060,45.3785,-75.6875,45.3960` as `carleton.osm` plus terrain tile `2373/2934` if they are missing. Origin is 45.3876, −75.6960. No external map calls during play.

[Three.js](https://threejs.org/) (MIT), Outfit + DM Serif Display (SIL OFL via Fontsource). All art is generated in code — no binary assets.

## Honest disclaimers

This is a stylized fan-made game, not a navigation aid. Landmarks follow OpenStreetMap and public campus descriptions, but interiors are largely illustrative, some heights and materials are estimated, and the Azrieli Theatre "AV code" is trivia — Carleton's founding year, not a real credential.

- Roads are painted on the terrain. Bridges also get a simple deck.
- Nicol's floor count is not in OSM and is set to 5.
- Tunnel corridors follow OSM centerlines and a simple cross-section; they are not a survey.
- Dow's Lake and Mooney's Bay O-Train stops are outside this map.

## License

Code: [MIT](LICENSE) — Copyright (c) 2026 Naeem and the york-campus-simulator contributors. This Carleton build keeps that copyright. Map data: ODbL 1.0. Fonts: SIL OFL. Three.js: MIT.

*Not affiliated with or endorsed by Carleton University or York University. GO RAVENS.*
