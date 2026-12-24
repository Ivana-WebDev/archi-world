// The sixteen ages, in order. To add another: write a module next to this one and add an entry here.
// font: display face; plate / accent: colours of the panels; about, materials, context, people: the short read shown in the world.
import { MORE } from '../life/more.js';
import { VIEWS } from '../life/views.js';
import { THINGS } from '../life/things.js';
import { homePlaces } from '../home.js';
import { rng } from '../kit.js';
export const STYLES = [
  { id: 'ancient', name: 'Ancient', years: '3500–500 BC', where: 'A temple city on a great river', font: 'Marcellus', plate: '#3a2a1c', accent: '#e9b35c',
    about: 'The first monumental architecture. Temples and tombs were built to outlast people, so walls lean inward, columns stand close together, and long axes lead from bright courts into darker rooms.',
    materials: ['Sun-dried mud brick for homes and ziggurats', 'Limestone, sandstone and granite for temples', 'Mineral paint on carved relief'],
    context: 'Farming along the Nile, Tigris and Euphrates fed the first cities. Kings and priests could now organise thousands of builders, and buildings showed the order of the gods.',
    people: ['Imhotep, architect of the Step Pyramid', 'Hemiunu, linked with the Great Pyramid', 'Senenmut, linked with Hatshepsut’s temple', 'Thutmose, sculptor of the Nefertiti bust'] },
  { id: 'classical', name: 'Classical', years: '500 BC–AD 500', where: 'A hill temple above a Roman forum', font: 'Cinzel', plate: '#2b3350', accent: '#f0c987',
    about: 'Greek builders tuned proportion until a temple felt calm and alive at once. Rome took their columns and added the arch, the vault and concrete, and built whole cities with them.',
    materials: ['Marble and limestone, once brightly painted', 'Roman concrete faced with brick', 'Terracotta roof tiles and bronze'],
    context: 'City states, and later an empire, needed places for worship, debate, trade and spectacle. Public space became the heart of the town.',
    people: ['Iktinos and Kallikrates, the Parthenon', 'Phidias, sculptor', 'Vitruvius, author of the oldest surviving treatise', 'Apollodorus of Damascus, Trajan’s engineer'] },
  { id: 'byzantine', name: 'Byzantine', years: 'c. 330–1453', where: 'A domed church by the sea walls', font: 'Metamorphous', plate: '#3a1a33', accent: '#e6b450',
    about: 'Plain brick outside, gold inside. A dome on curved triangles, called pendentives, floats over a square room, and rings of small windows make it seem to hang from the sky.',
    materials: ['Thin brick with thick mortar, banded with stone', 'Gold glass mosaic', 'Coloured marble panels and lead roofs'],
    context: 'The Roman Empire moved its capital to Constantinople and became Christian. Architecture was asked to make heaven visible on earth.',
    people: ['Anthemius of Tralles and Isidore of Miletus, Hagia Sophia', 'Isidore the Younger, who rebuilt its dome', 'Theophanes the Greek, painter', 'Trdat, who repaired the dome after an earthquake'] },
  { id: 'islamic', name: 'Islamic', years: 'from the 7th century', where: 'A courtyard mosque, garden and bazaar', font: 'Reem Kufi', plate: '#0f3b46', accent: '#f0c26a',
    about: 'Buildings turn inward to courts of shade and water. Geometry, plants and writing cover the surfaces, so that solid walls dissolve into pattern and light.',
    materials: ['Glazed tile in turquoise and cobalt', 'Brick, carved stucco and cedar', 'Marble, water and shade'],
    context: 'A new faith joined lands from Spain to India, and craftsmen and ideas travelled with it. Hot climates made the shaded court and the cool garden an image of paradise.',
    people: ['Mimar Sinan, Süleymaniye and Selimiye', 'Ustad Ahmad Lahori, linked with the Taj Mahal', 'Sedefkâr Mehmed Agha, the Blue Mosque', 'Badi’ al-Zaman ibn al-Razzaz al-Jazari, engineer'] },
  { id: 'romanesque', name: 'Romanesque', years: 'c. 1000–1200', where: 'An abbey among vineyards', font: 'Uncial Antiqua', plate: '#2f3327', accent: '#d9b277',
    about: 'Thick walls, round arches and small windows. Rooms feel heavy, sheltering and quiet, with one shaft of light doing the work of many.',
    materials: ['Local rubble and dressed stone', 'Timber and clay tile roofs', 'Fresco and carved capitals'],
    context: 'Europe grew safer after the year 1000. Monasteries spread, pilgrims walked to Santiago, and stone vaults replaced timber roofs that burned too easily.',
    people: ['Gislebertus, sculptor at Autun', 'Buscheto, Pisa Cathedral', 'Lanfranco, Modena Cathedral', 'Abbot Hugh of Cluny, patron'] },
  { id: 'gothic', name: 'Gothic', years: 'c. 1140–1500', where: 'A cathedral over a market town', font: 'Grenze Gotisch', plate: '#1d2747', accent: '#f2bd6a',
    about: 'Pointed arches and ribs gather the weight, and flying buttresses carry it outside. The walls are free to become coloured glass, and everything pulls the eye upward.',
    materials: ['Finely cut limestone', 'Stained glass held in lead', 'Oak frames, slate and lead roofs'],
    context: 'Towns grew rich on trade and competed to build the tallest church. Theologians such as Abbot Suger saw light itself as a path to God.',
    people: ['Abbot Suger, patron of Saint-Denis', 'Villard de Honnecourt, whose sketchbook survives', 'Peter Parler, Prague Cathedral', 'Giotto, painter and designer of a bell tower'] },
  { id: 'renaissance', name: 'Renaissance', years: 'c. 1400–1600', where: 'An ideal city square', font: 'Cormorant', plate: '#4a2a22', accent: '#f1c684',
    about: 'Clear geometry made for the human eye. Circles, squares and simple ratios order every front, and streets are laid out like a drawing in perspective.',
    materials: ['Pale plaster with grey stone trim', 'Rusticated stone at street level', 'Terracotta tile, marble inlay and fresco'],
    context: 'Bankers and dukes in Florence, Urbino and Rome paid for art, and scholars reread ancient books. The architect became a named author, not only a master builder.',
    people: ['Filippo Brunelleschi, the dome of Florence', 'Leon Battista Alberti, theorist', 'Donato Bramante, the Tempietto', 'Andrea Palladio, villas', 'Michelangelo and Raphael, artists and architects'] },
  { id: 'baroque', name: 'Baroque', years: 'c. 1600–1750', where: 'A colonnaded square at golden hour', font: 'IM Fell Double Pica', plate: '#40181c', accent: '#f0b955',
    about: 'Architecture as theatre. Walls bend, columns crowd together, ceilings open to painted skies, and squares gather you in like arms.',
    materials: ['Travertine and coloured marble', 'Gilded stucco and bronze', 'Illusionist fresco'],
    context: 'The Catholic Church answered the Reformation with splendour, and kings used the same language for power. Buildings were meant to move people.',
    people: ['Gian Lorenzo Bernini, St Peter’s Square', 'Francesco Borromini, San Carlo', 'Christopher Wren, St Paul’s', 'Balthasar Neumann, Würzburg', 'Caravaggio and Rubens, painters'] },
  { id: 'rococo', name: 'Rococo', years: 'c. 1720–1780', where: 'A pastel palace and its garden', font: 'Petit Formal Script', plate: '#5b3a4c', accent: '#f7d58f',
    about: 'Lighter, smaller and more playful than Baroque. Shells, garlands and curls run over pastel walls, and mirrors double the candlelight.',
    materials: ['White and gold stucco', 'Pastel paint, mirrors and silk', 'Porcelain and pale carved wood'],
    context: 'Aristocrats left the stiff court for private salons and garden pavilions. Pleasure, conversation and nature mattered more than ceremony.',
    people: ['François de Cuvilliés, Amalienburg', 'Germain Boffrand, Hôtel de Soubise', 'Dominikus Zimmermann, Wieskirche', 'Watteau, Boucher and Fragonard, painters'] },
  { id: 'neoclassical', name: 'Neoclassical', years: 'c. 1750–1850', where: 'A capital of reason', font: 'Bodoni Moda', plate: '#23303c', accent: '#e8d9b0',
    about: 'A return to the plain strength of Greece and Rome. Large simple volumes, long rows of columns and wide open space replace curls and ornament.',
    materials: ['White limestone, marble and granite', 'Smooth painted stucco', 'Cast iron hidden inside the structure'],
    context: 'Pompeii was being dug up, the Enlightenment praised reason, and new republics wanted buildings that spoke of law and virtue.',
    people: ['Jacques-Germain Soufflot, the Panthéon', 'Étienne-Louis Boullée and Claude-Nicolas Ledoux', 'Karl Friedrich Schinkel, Berlin', 'Robert Adam and John Soane', 'Jacques-Louis David and Antonio Canova, artists'] },
  { id: 'artnouveau', name: 'Art Nouveau', years: 'c. 1890–1910', where: 'A flowering boulevard', font: 'Federo', plate: '#1f3d33', accent: '#e9bd62',
    about: 'Buildings grow like plants. Iron bends into stems, façades ripple, and one designer shapes everything from the roof down to the door handle.',
    materials: ['Wrought iron and glass', 'Glazed ceramic and broken-tile mosaic', 'Carved stone, stained glass and hardwood'],
    context: 'Factories had filled homes with cheap copies of old styles. Artists looked instead to nature, to Japanese prints and to craft.',
    people: ['Victor Horta, Brussels', 'Hector Guimard, the Paris Métro', 'Antoni Gaudí, Barcelona', 'Otto Wagner and Joseph Maria Olbrich, Vienna', 'Alphonse Mucha and Gustav Klimt, artists'] },
  { id: 'modernism', name: 'Early Modernism', years: 'c. 1910–1940', where: 'A white housing estate and art school', font: 'Jost', plate: '#1c1d20', accent: '#ffd21f',
    about: 'Ornament is gone. Flat roofs, ribbon windows and thin supports turn the building into a clean machine full of sun and air, with colour used as structure.',
    materials: ['Reinforced concrete and white render', 'Steel frames and large sheets of glass', 'Linoleum, chrome tube and primary colours'],
    context: 'After the First World War cities needed healthy homes quickly. Schools such as the Bauhaus joined art with industry.',
    people: ['Walter Gropius, the Bauhaus', 'Le Corbusier, Villa Savoye', 'Ludwig Mies van der Rohe, Barcelona Pavilion', 'Gerrit Rietveld, Schröder House', 'Piet Mondrian and Wassily Kandinsky, painters'] },
  { id: 'midcentury', name: 'Mid-century Modern', years: 'c. 1945–1969', where: 'A desert suburb with pools', font: 'Yellowtail', plate: '#1d3f4a', accent: '#ff9d5c',
    about: 'Modernism relaxes. Low roofs float over glass walls, the living room runs out to the pool, and the desert becomes part of the house.',
    materials: ['Post-and-beam timber and steel', 'Floor-to-ceiling glass', 'Patterned concrete block, local stone and terrazzo'],
    context: 'Peace, cars and cheap land created the suburb. Wartime materials found new uses, and optimism about the future shaped everything from houses to chairs.',
    people: ['Richard Neutra, Kaufmann Desert House', 'Charles and Ray Eames', 'Eero Saarinen, TWA terminal', 'Oscar Niemeyer, Brasília', 'Alvar Aalto and Arne Jacobsen'] },
  { id: 'brutalism', name: 'Brutalism', years: 'c. 1950–1980', where: 'A raised concrete estate', font: 'Archivo Black', plate: '#26282b', accent: '#ff7a3c',
    about: 'Concrete left exactly as it came out of the mould. Massive, sculptural and honest: stairs, ducts and structure are all on show.',
    materials: ['Board-marked raw concrete, béton brut', 'Bush-hammered and precast panels', 'Dark timber, brick pavers and planting'],
    context: 'Bombed cities needed housing, universities and libraries fast. Welfare states trusted bold public building to make a fairer society.',
    people: ['Le Corbusier, Unité d’Habitation', 'Alison and Peter Smithson, London', 'Ernő Goldfinger, Trellick Tower', 'Chamberlin, Powell and Bon, the Barbican', 'Paul Rudolph and Lina Bo Bardi'] },
  { id: 'postmodern', name: 'Postmodernism', years: 'c. 1970–1995', where: 'A piazza that winks at history', font: 'Limelight', plate: '#3a2b5c', accent: '#ff9ec4',
    about: 'Less is a bore, said Robert Venturi. Columns, pediments and arches come back as jokes, in the wrong size and the wrong colour, and buildings tell stories again.',
    materials: ['Coloured stucco and thin stone veneer', 'Patterned laminate, tile and neon', 'Glass block and painted steel'],
    context: 'Glass boxes had begun to look the same everywhere. Architects turned to history, pop culture and the ordinary street for meaning and humour.',
    people: ['Robert Venturi and Denise Scott Brown', 'Michael Graves, Portland Building', 'Charles Moore, Piazza d’Italia', 'Aldo Rossi and Ricardo Bofill', 'Ettore Sottsass and the Memphis group'] },
  { id: 'contemporary', name: 'Contemporary', years: '1995 to now', where: 'A waterfront cultural quarter', font: 'Unbounded', plate: '#10333a', accent: '#8ff0c0',
    about: 'No single look. Computers allow flowing shells and twisting towers, while climate asks for timber, plants and reuse. Buildings try to be landscape, landmark and machine at once.',
    materials: ['Engineered timber and low-carbon concrete', 'Curved panels of metal, glass and composite', 'Living façades, solar panels and reused buildings'],
    context: 'Digital design, global cities and the climate crisis arrived together. Museums became city symbols, and sustainability became part of the brief.',
    people: ['Zaha Hadid, Heydar Aliyev Center', 'Frank Gehry, Guggenheim Bilbao', 'Kazuyo Sejima and Ryue Nishizawa, SANAA', 'Diébédo Francis Kéré, Burkina Faso', 'Stefano Boeri, Bosco Verticale', 'Bjarke Ingels and Jeanne Gang'] },
];
// Worlds that have not happened. They open through the doors in "Look into the future" (js/future.js), in this order, and are not on the line of ages.
export const FUTURES = [
  { id: 'conformism', name: 'Conformism', years: 'A possible future, about 2090', where: 'A city built for work and shopping', font: 'Hanken Grotesk', plate: '#2e2c29', accent: '#d9d2c4',
    about: 'The darkest door so far. Everything serves work, buying and getting there. Homes shrink and lose every trace of the people inside, while shops grow into palaces. Colour has left the walls and lives only in advertisements.',
    materials: ['Beige panels, all from one factory', 'Asphalt, steel pins and anti-climb mesh', 'Screens, the only thing with colour', 'Laminate that looks like nothing in particular'],
    context: 'Ninety million people share one city. Land is dear, the air is brown and parks earned nothing, so they went. Landlords wanted homes that offend no one, and companies wanted people who never sit down. Nobody planned the result. It was only always the cheapest option.',
    people: ['Aurel Blank and the Null School, who praise the grey (invented)', 'Celeste Vane, sculptor of good behaviour (invented)', 'Ilse Marrow and Rafe Dunmore, who paint against it (invented)', 'Marta Quill, Bram Castell and Dov Harlan, its architects (invented)', 'Victor Gruen, the real father of the mall, who came to hate it'] },
  { id: 'biotech', name: 'Bio-technology', years: 'A possible future, about 2140', where: 'A garden city that grows by itself', font: 'Bellota', plate: '#2c3a22', accent: '#ffcf7a',
    about: 'People went back to their roots and took their best machines with them. Houses are grown, not built. They follow shells, seeds, leaves and bones, and no two are alike. The city lies low in its valley, and nature is not kept outside. It is one of the owners.',
    materials: ['Living timber, guided while it grows', 'Mycelium, the root web of mushrooms, shaped into walls', 'Mother-of-pearl ceramic, printed like a shell', 'Clear amber resin instead of glass', 'Algae and glowing bacteria for heat and light', 'Screens of grown resin, as thin as a petal'],
    context: 'The air is clean again. Machines make what people need in a few hours, so there is time to walk, garden, study and make art. Homes are large, and every home has a garden. Architects draw from cells and rivers, and look back at the age of the right angle with pity and a little humour.',
    people: ['Ione Marsh and Sunniva Adair, who grow houses (invented)', 'Cassian Moro, who blends screens and roots (invented)', 'Liora Fenn, Tadeo Brisk and Basil Adeyemi, artists of natural form (invented)', 'Antoni Gaudí, who called nature the great book', 'Frei Otto, who learned from soap films and bones', 'Friedensreich Hundertwasser, enemy of the ruler'] },
  { id: 'planetarism', name: 'Planetarism', years: 'A possible future, about 2100', where: 'A city on four levels, on an Earth without borders', font: 'Jost', plate: '#1f3a52', accent: '#9fd8e6',
    about: 'One planet, one people, no money. Ten billion citizens share a green, quiet Earth and are building their first ship to the stars. Cities climb, and streets run above each other, full of benches, screens and talk. The architecture is calm and clear. The colour comes from the people, who wear, hang and use every age at once.',
    materials: ['Clear glass that cleans itself', 'White shells, printed in one piece', 'Pale terrazzo from old concrete', 'Oak, brass and wool, for everything that hands touch'],
    context: 'Hunger, war and smoke are history. When the borders opened, people feared that the past would be lost, so they agreed to look after it together. Rules are strict and mostly loved. Minds that were built are citizens as well. The Earth is full, so everyone is working on the way out. Nobody has left yet, but it is close.',
    people: ['Anouk Sefa, architect of the first ship (invented)', 'Idris Vale, keeper of the levels (invented)', 'Lumen, one of the few artificial citizens, a painter (invented)', 'Selma Adeyinka-Roth, keeper of the human museum (invented)', 'Kenzō Tange, Moshe Safdie and Antonio Sant’Elia, who drew parts of it long ago'] },
  { id: 'reconstructivism', name: 'Reconstructivism', years: 'A possible future, about 2079', where: 'A city that is being built again, fourteen years after a war', font: 'Marcellus', plate: '#4a4037', accent: '#e6bd62',
    about: 'The war is over, and nobody can say what it was for. Half of the city is rubble. Those who lost everything live in vaults of rough concrete under a metre of earth, families in small flats, and the rich in pale, quiet houses behind a wall. There are no malls. The best buildings belong to everyone. Painters fight about one question: may we hope again?',
    materials: ['Concrete made from the old city', 'Earth, piled over the vaults', 'Pine, lime and mended cloth', 'Hand-cut limestone and oak, for those who can pay'],
    context: 'The third world war lasted nine years and moved no border. It left poisoned ground, sour rain and hot, dusty summers, so life happens indoors. Money is short. The architects build the same five parts again and again, and put what beauty they can into halls, schools and glasshouses. Wealth has learned to be ashamed of itself, but it has kept its wall.',
    people: ['Vesna Kilday, architect of the modules (invented)', 'Amara Voss, architect of public institutions (invented)', 'Jonah Pell, architect of the fastest homes (invented)', 'Luz Ferran and Corin Ashdown, painters of hope and of doubt (invented)', 'Auguste Perret, Margarete Schütte-Lihotzky and Shigeru Ban, who really built for people who had lost their homes'] },
];
// A famous room is looked at from its place in the list, along the same line.
const seen = (views, places) => views.map(v => { if (v.eye) return v; const p = places.find(p => p[0] === v.at); if (!p) throw new Error('no place called ' + v.at); return { ...v, eye: p[1], aim: p[2] }; });
// Styles with a newer quarter in js/more: a landmark, streets, a third house, three more people, art and things to look at.
const RICHER = new Set(STYLES.map(s => s.id)), apart = f => k => { const R = k.R; k.R = rng(29); f(k); k.R = R; } /* its own dice, so that the older parts of a town stay as they were */, both = (a, b) => (k, free) => { a?.(k, free); b?.(k, free); };
function enrich(s, g, l, m) {
  if (!m) return [s, g, l];
  return [{ ...s, walk: m.walk ?? 285, land: { ...s.land, flat: 300, ...m.land } }, { ...g, roads: [...g.roads ?? [], ...m.roads ?? []], open: [...g.open ?? [], ...m.open ?? []], spots: [...g.spots, ...m.spots], places: [...g.places, ...m.places], people: (g.people ?? 34) + (m.crowd ?? 26), ground: (x, z) => m.ground?.(x, z) ?? g.ground?.(x, z), build: both(apart(m.build), g.build), after: m.after, decor: both(g.decor, m.decor) },
    { ...l, art: { ...l.art, ...m.art }, people: [...l.people, ...m.people], homes: [...l.homes, m.home(l.homes)], show: [...l.show ?? [], ...m.show ?? []], more: m.things }];
}
// The futures have a third part, js/extra: more buildings, homes, people and art, added on top of the other two.
const extra = async id => FUTURES.some(f => f.id === id) ? (await import(`../extra/${id}.js`)).default : null;
const join = (g, l, x) => x ? [{ ...g, places: [...g.places, ...x.places], spots: [...g.spots, ...x.spots ?? []], build(k) { g.build(k); k.inside = true; x.build(k); k.inside = false; k.zone('main'); } }, { ...l, people: [...l.people, ...x.people], art: { ...l.art, ...x.art }, homes: [...l.homes, ...x.homes ?? []] }] : [g, l];
// A style is its centre (this folder) plus its district of public buildings (js/grand), its homes (js/life) and its newer quarter (js/more), joined here.
export const load = async id => {
  const [s0, g1, l1, m, x] = (await Promise.all([import(`./${id}.js`), import(`../grand/${id}.js`), import(`../life/${id}.js`), RICHER.has(id) ? import(`../more/${id}.js`) : null].map(p => p?.then(q => q.default)).concat(extra(id)))), [g0, l0] = join(g1, l1, x), [s, g, l] = enrich(s0, g0, l0, m);
  return { ...s, grand: g, life: { ...l, things: { ...THINGS[id], ...l.more }, people: [...l0.people, ...MORE[id] ?? [], ...m?.people ?? []], views: seen(VIEWS[id], [...s.places, ...g.places]) }, land: { ...s.land, flat: Math.max(s.land.flat ?? 165, 240) }, places: [...s.places, ...g.places, ...homePlaces(l.homes)], crowd: { ...s.crowd, count: s.crowd.count + (g.people ?? 34), spots: [...s.crowd.spots, ...g.spots] }, ground: (x, z) => g.ground?.(x, z) ?? s.ground(x, z) };
};
