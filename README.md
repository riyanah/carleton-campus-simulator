# 🍁 Carleton University — Campus Simulator

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="https://img.shields.io/badge/▶_PLAY_THE_SIMULATOR-c8102e?style=for-the-badge&labelColor=1a1a1a" alt="Play the simulator" height="48"></a>
</p>

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="docs/screenshot.png" alt="Title screen — click to play" width="900"></a>
</p>

<p align="center">
  <a href="https://carleton-campus-simulator.vercel.app/"><img src="docs/campus.png" alt="In the sim at Dunton Tower" width="900"></a>
</p>

A walkable 3D Carleton campus in the browser — real OpenStreetMap footprints, tunnels, the Rideau, and O-Train Line 2. Building heights follow the City of Ottawa 2020 LiDAR survey. Forked from the [York Campus Simulator](https://github.com/Naeem404/york-campus-simulator). Unofficial fan project, not affiliated with Carleton University.

## What's inside

- 949 OSM building footprints, 60 interiors / 259 floors
- Tunnels A–G, a rideable O-Train at Carleton station, Rideau River and Canal
- Bike, campus cart, jetpack, character customization
- Five mini-games: weight room, lab arm, library book hunt, Azrieli movie night, Ravens chant

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Mouse drag | Look |
| Shift / Space | Run / jump |
| B / C | Bike / campus cart |
| F / J | Raise a raven / jetpack |
| E / V | Interact / first person |
| G / M | Directory / map |

Mobile: thumbstick, swipe look, tap buttons.

## Run it locally

```bash
npm ci
npm run dev
```

Node 22.12+ or 24. `npm run build` writes `dist`. `npm test` is Playwright; `node check-campus.mjs` audits entrances, floors, and the five games. Rebuild the satellite ground with `python fetch_ortho.py` (Pillow).

## Contribute

PRs welcome — interiors, façades, tunnels, mini-games, OSM fixes. Campus names and materials live in [`campus.js`](campus.js). Rebuild the map with `python bake.py` (Python 3, Pillow, Shapely). Mini-games are small builders in `games.js`.

Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL 1.0). Ground photo: [Sentinel-2 cloudless](https://s2maps.eu/) by EOX (CC BY 4.0; contains modified Copernicus Sentinel data). Elevation: Mapzen Terrarium. Building heights: City of Ottawa 2020 LiDAR ([OGL](https://ottawa.ca/en/city-hall/open-transparent-and-accountable-government/open-data/open-data-licence-version-20)), with campus notes from [tobiasr247/carleton-campus](https://github.com/tobiasr247/carleton-campus).

## License

MIT. Map data is ODbL 1.0.

*Not affiliated with Carleton University. GO RAVENS.*
