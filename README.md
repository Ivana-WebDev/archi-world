# Archi World

A walkable, flyable 3D world in the browser. Pick one of sixteen architecture styles and the whole place around you becomes it: buildings, gardens, furniture, people, light, music and street sound.

Ancient · Classical · Byzantine · Islamic · Romanesque · Gothic · Renaissance · Baroque · Rococo · Neoclassical · Art Nouveau · Early Modernism · Mid-century modern · Brutalism · Postmodernism · Contemporary

Every world has its everyday streets and, around them, four or five grand public buildings of the age: palaces, theatres, stations, libraries, stadiums, great domes. Many can be entered. Each of the sixteen styles also has a newer quarter of its own, with a square, houses around it and a landmark: a town hall and a hospital, a saltworks, the Glasgow School of Art, a spiral museum with its ramp, a power station that you can hike over.

You wake up at home. Each style has three houses to walk into, furnished in the style of the age. Eight or nine people of the time are waiting to talk, most of them its best known architects and artists, from Imhotep to Gaudí and Le Corbusier (people from everyday life are invented, and say so), and real works of art hang and stand in the rooms. Walk up to a person, a work or a famous interior and press E, or click it: the view moves in and a panel tells you why it matters. The conversations are imagined, based on what is known about each person. Pictures are photographs of the originals. Statues and objects are remodelled in code, so small details differ. Much of the furniture and many things in the streets can be looked at closely in the same way.

Nobody has to search for them. Signs float over everybody you can talk to, dots show them on the map, and the People panel (G) lists them all. Choose a name, and lights on the ground lead you there on foot, through doors, over stairs and into lifts, or jump there at once. The list remembers whom you have met. The signs can be switched off under Options.

Each style has an info panel: about, how to recognise it, preferred materials, the context it was born from, artists and architects, great buildings with place and date, how it was built, words to know and what it left behind. It can be hidden, and stays hidden until you ask for it again.

The starting page also has a door out of history: "Look into the future" leads through the Cosmic Shell and then to four doors in a white, undrawn place. `#future` opens the page with the doors directly, and `#shell` the door of the shell.

The Cosmic Shell is a pavilion designed by the author of this project and never built. From outside it is a sea shell of stained glass, mirror and chrome. Inside it is lined with black sound foam, every whorl is smaller than the last, and after the third one the lights go out. The walk plays by itself and lasts about two minutes: the door closes, only your heartbeat is left, visions of the four futures flash by with it, and at the end you stand before a mirror. The mirror uses the visitor's camera if they allow it. The picture is drawn on their own screen and is never stored or sent. Without a camera, a person looks back from the dark. Flashes follow the heartbeat and stay below three in a second, and visitors who ask their system for reduced motion get slow fades. "Skip" or Esc leads straight to the doors.

The first door opens on **Conformism**, about 2090: an overcrowded city built for work and shopping, where homes are tiny and beige, malls are palaces, advertisements are the only colour, and art is split between those who praise the grey and those who paint over it. Its people, works and brands are invented; its spiked benches are not. The second door opens on **Bio-technology**, about 2140: a low garden city on a clean river, where houses are grown and no two are alike, machines and plants share the work, and artists make gentle fun of the right angle. The third door opens on **Planetarism**, about 2100: one Earth without countries or money, a white and glass city with streets on four levels, a shipyard where the first ship to the stars is being built, and people who fill their plain homes with things from every age. Its lifts work by themselves: step on the plate and stand still. The fourth door opens on **Reconstructivism**, about 2079: a city that is being built again after a war. Shelters of rough concrete, small flats and quiet, expensive houses stand within sight of each other, the best buildings are public, one street lies underground, and two schools of painters argue about hope. The war is left unspecific on purpose. The page says that the four worlds are Ivana's own visions of hypothetical futures.

Each future also has architects and artists who explain it, in buildings added later: an open gallery of protest, a very rich home and a model home of 4 m² in Conformism; the House of Patterns in Bio-technology; the Museum of Human History and two neighbours with opposite tastes in Planetarism; the House of Law and a street of homes built against the clock in Reconstructivism.

A future is made like a style, but its entry stands in `FUTURES` in `js/styles/index.js`. The doors open in the order of that list, and `js/future.js` holds what each one whispers.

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
| E | On foot: talk to the person or look closely at the work in front of you. A click does the same |
| E, Q | In the air: up and down |
| I | Show or hide the info |
| M | Map and places |
| G | People to meet, and the way to them |
| T | Choose a style |
| [ and ] | Earlier or later style |
| 1 to 9 | Go to one of the first nine places. All of them are under Places |
| N | Sound on or off |
| H | Options |
| P | Hide everything for a photo |

On a phone there is a stick for moving, and Up and Down buttons for the drone. If the picture stutters, choose "Light" under Options.

## How it is made

Buildings, people, furniture, sounds and statues are made by code: there are no 3D models or recordings. The paintings, mosaics and other flat works are photographs of the originals from Wikimedia Commons (`art/`). A work without a free photograph is drawn in code, and so is any older work whose file does not load. The small menu views in `thumbs/` are taken from the world itself.

| File | Job |
| --- | --- |
| `js/main.js` | Menu, panels, time of day, frame loop |
| `js/future.js` | The four doors past the last age |
| `js/shell.js` | The walk through the Cosmic Shell: timing, heartbeat, flashes, camera |
| `js/shellform.js`, `js/bust.js` | The form and skins of the shell, the mirror, and the person in it |
| `js/visions.js`, `visions/` | What flashes by in the dark: pictures, thoughts, sources |
| `js/grow.js` | Growing things for Bio-technology: curved walls with holes, leaves, snail shells, winding paths and homes without a corner (`pod: true` on a home) |
| `js/levels.js` | A city on several levels for Planetarism: curved skins, streets in the air, bridges, flights of stairs and lifts |
| `js/shelter.js` | The building parts of Reconstructivism: vaults under earth, modules, ruins, blocks of flats and quiet villas |
| `js/boards.js` | The information screens of Planetarism and its map of the Earth |
| `js/ads.js` | The advertisements of Conformism, painted on a canvas (the forest is a photograph by Michael Schweppe, CC BY-SA 2.0), and the screens that show them |
| `js/kit.js` | Geometry tools: boxes, vaults, columns, what is solid, what can be stood on |
| `js/parts.js` | Larger pieces that styles share: colonnades, domes, houses, fountains |
| `js/world.js` | Turns a style into meshes, and bakes its light |
| `js/light.js`, `js/textures.js` | Sky, sun, materials and painted textures |
| `js/people.js`, `js/nature.js`, `js/sound.js` | Crowd, trees and birds, music and ambience |
| `js/controls.js` | Walking, collisions, drone |
| `js/styles/index.js` | The list of styles and the text of the info panels |
| `js/styles/facts.js` | The longer read for each style |
| `js/styles/*.js` | One file for each style: its centre, mood, sound and crowd |
| `js/grand/*.js` | One file for each style: its grand public buildings and street décor |
| `js/life/<id>.js` | One file for each style: its two homes, its people and what they say, its works of art |
| `js/more/<id>.js`, `js/more/kit.js` | One file for each of the sixteen styles: its newer quarter with a landmark, a third house, more people, art and things to look at. Joined to the rest by `enrich` in `js/styles/index.js` |
| `js/guide.js` | Finding people: signs, the list, dots on the map, the shortest way on foot and its lights |
| `js/extra/<id>.js` | For the four futures only: added buildings, homes, people and art, joined to the rest in `js/styles/index.js` |
| `js/extra/room.js`, `js/panes.js` | A furnished public hall to build with, and the living screens of Bio-technology |
| `js/life/more.js` | Two more people for each style |
| `js/life/views.js` | Famous rooms inside the public buildings, with their text |
| `js/home.js`, `js/furnish.js` | Shell of a house you can enter, and the furniture |
| `js/life/things.js` | Furniture, tools and street pieces you can look at closely, with their text |
| `js/photos.js`, `art/` | Photographs of the real pictures, with source and licence for each |
| `js/paint.js`, `js/sculpt.js`, `js/clay.js` | The pictures, the objects and statues, and the tool that models soft shapes |
| `js/cast.js`, `js/meet.js` | The people you can talk to, and the close-up view with its panel |
| `js/civic.js` | Pieces for the grand buildings: avenues, seating, drums, horsemen, lions |

## Add a style

1. Add an entry to `js/styles/index.js`: name, years, colours, font and the info text. Add the longer read to `js/styles/facts.js`.
2. Write `js/styles/<id>.js`. It exports the mood, sound, crowd, eight places and a `build(k)` function. The shortest existing style is a good one to copy.
3. Write `js/grand/<id>.js` with the grand buildings, their avenues, places and décor.
4. Write `js/life/<id>.js` with two homes, three people and the art, two more people in `js/life/more.js`, and add a famous room to `js/life/views.js`.
5. Write `js/more/<id>.js` with a newer quarter: a landmark, a third house, three more people, two works of art and about eight things to look at.
6. Run `npm run thumbs <id>` for its menu picture.
7. Add its name to the list in `tests/unit.test.mjs` and run the tests.

## Test it

```sh
npm install        # only needed for the browser tests and pictures
npx playwright install chromium
npm test           # every style: text, geometry, and whether each place, person and work can be reached on foot
npm run test:e2e   # the real page: menu, walking, walls, drone, info panel, talking, looking closely, phone layout
```

To look at one spot while working on a style: `node tools/shoot.mjs gothic 2 --hour=21` writes a picture to `shots/`.

## Licences

The photographs in `visions/` are listed in `js/visions.js`. All are in the public domain except the whale by Whit Welles, CC BY 3.0. The other pictures there are views of the four worlds.

The photographs in `art/` are in the public domain, under a Creative Commons licence, or free to use with credit: `js/photos.js` names the source page and licence of each, and the panel in the world links to it. three.js (`vendor/`) is MIT. The fonts are under the SIL Open Font Licence, with the texts in `fonts/`. The famous buildings are free interpretations in the spirit of the originals, not measured copies.
