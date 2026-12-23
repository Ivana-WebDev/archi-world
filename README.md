# Archi World

A walkable, flyable 3D world in the browser. Pick one of sixteen architecture styles and the whole place around you becomes it: buildings, gardens, furniture, people, light, music and street sound.

Ancient · Classical · Byzantine · Islamic · Romanesque · Gothic · Renaissance · Baroque · Rococo · Neoclassical · Art Nouveau · Early Modernism · Mid-century modern · Brutalism · Postmodernism · Contemporary

Each style has a short info panel (about, preferred materials, the context it was born from, artists and architects). It can be hidden, and stays hidden until you ask for it again.

## Run it

There is no build step. You need Node 20 or newer, and a browser with WebGL 2.

```sh
npm start          # then open http://localhost:8080
```

Any static web server works too, for example GitHub Pages. Opening `index.html` straight from the disk does not work, because browsers block modules there.

A link can open a style directly: `http://localhost:8080/#gothic`.

## Controls

| Key | What it does |
| --- | --- |
| W A S D, arrows | Move |
| Drag | Look around. Double-click locks the mouse, Esc frees it |
| Shift | Go faster |
| F | Take off or land the drone |
| E, Q | Drone up and down |
| I | Show or hide the info |
| M | Map and places |
| T | Choose a style |
| [ and ] | Earlier or later style |
| 1 to 8 | Go to a place |
| N | Sound on or off |
| H | Options |
| P | Hide everything for a photo |

On a phone there is a stick for moving, and Up and Down buttons for the drone. If the picture stutters, choose "Light" under Options.

## How it is made

Everything you see is made by code: there are no 3D models, photos or recordings. The only pictures are the small menu views in `thumbs/`, taken from the world itself.

| File | Job |
| --- | --- |
| `js/main.js` | Menu, panels, time of day, frame loop |
| `js/kit.js` | Geometry tools: boxes, vaults, columns, what is solid, what can be stood on |
| `js/parts.js` | Larger pieces that styles share: colonnades, domes, houses, fountains |
| `js/world.js` | Turns a style into meshes, and bakes its light |
| `js/light.js`, `js/textures.js` | Sky, sun, materials and painted textures |
| `js/people.js`, `js/nature.js`, `js/sound.js` | Crowd, trees and birds, music and ambience |
| `js/controls.js` | Walking, collisions, drone |
| `js/styles/index.js` | The list of styles and the text of the info panels |
| `js/styles/*.js` | One file for each style |

## Add a style

1. Add an entry to `js/styles/index.js`: name, years, colours, font and the info text.
2. Write `js/styles/<id>.js`. It exports the mood, sound, crowd, eight places and a `build(k)` function. The shortest existing style is a good one to copy.
3. Run `npm run thumbs <id>` for its menu picture.
4. Add its name to the list in `tests/unit.test.mjs` and run the tests.

## Test it

```sh
npm install        # only needed for the browser tests and pictures
npx playwright install chromium
npm test           # every style: text, geometry, and whether each place can be reached on foot
npm run test:e2e   # the real page: menu, walking, walls, drone, info panel, phone layout
```

To look at one spot while working on a style: `node tools/shoot.mjs gothic 2 --hour=21` writes a picture to `shots/`.

## Licences

three.js (`vendor/`) is MIT. The fonts are under the SIL Open Font Licence, with the texts in `fonts/`. The famous buildings are free interpretations in the spirit of the originals, not measured copies.
