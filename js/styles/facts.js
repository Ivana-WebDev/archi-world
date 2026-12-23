// The longer read for each age, shown under the short one in the info panel.
// look: how to recognise it; how: how it was built; works: [name, place and date]; words: [term, meaning]; after: what it left behind.
export const FACTS = {
  ancient: {
    look: ['Walls that lean inward and gateways like cut-off pyramids', 'Close rows of thick columns shaped like papyrus or lotus', 'One straight axis from bright court to dark sanctuary', 'Stepped towers, sphinxes, lions and winged guardians'],
    how: 'Blocks were cut with copper tools and hard stone pounders, then hauled on sledges, ramps and river boats. Most work fell in the months when the Nile covered the fields. Mesopotamia had little stone, so builders there pressed millions of bricks and glazed the finest ones.',
    works: [['Great Pyramid', 'Giza, Egypt, c. 2560 BC'], ['Ziggurat of Ur', 'Iraq, c. 2100 BC'], ['Temple of Hatshepsut', 'Deir el-Bahari, Egypt, c. 1470 BC'], ['Great Hall of Karnak', 'Luxor, Egypt, c. 1290–1220 BC'], ['Ishtar Gate', 'Babylon, c. 575 BC, rebuilt in Berlin'], ['Apadana', 'Persepolis, Iran, begun c. 515 BC']],
    words: [['Pylon', 'the pair of sloping towers at a temple gate'], ['Hypostyle hall', 'a roof held by a forest of columns'], ['Ziggurat', 'a stepped tower with a shrine on top']],
    after: 'Greek builders learned from Egypt how to work large stone. Obelisks were carried to Rome, Paris, London and New York, and Egyptian forms returned in the 1920s with Art Deco.' },
  classical: {
    look: ['Temples on a platform with columns and a low triangular gable', 'Three column types: plain Doric, scrolled Ionic, leafy Corinthian', 'Round arches repeated in long rows', 'Domes, baths, theatres and paved public squares'],
    how: 'Greek masons fitted marble blocks without mortar and held them with iron clamps sealed in lead. Roman builders mixed lime with volcanic ash into a concrete that even set under water. They poured it over timber forms and covered it with brick and marble.',
    works: [['Parthenon', 'Athens, Greece, 447–432 BC'], ['Theatre of Epidaurus', 'Greece, 4th century BC'], ['Pont du Gard', 'France, 1st century AD'], ['Colosseum', 'Rome, Italy, opened AD 80'], ['Pantheon', 'Rome, Italy, c. AD 126'], ['Baths of Caracalla', 'Rome, Italy, AD 216']],
    words: [['Order', 'a column with its base, capital and beam, all in fixed proportion'], ['Pediment', 'the triangle over a temple front'], ['Oculus', 'the round opening at the top of a dome']],
    after: 'Almost every later age answered it. The Renaissance, the Baroque and Neoclassicism all came back to its columns, and the dome of the Pantheon is still the largest of unreinforced concrete.' },
  byzantine: {
    look: ['A cluster of domes over a cross-shaped plan', 'Striped walls of brick and stone', 'Gold mosaics with calm, front-facing figures', 'Capitals carved like lace, with a second block on top'],
    how: 'Bricks were set in mortar joints as thick as the bricks themselves, so walls rose fast but settled as they dried. Domes were built with little timber support. Mosaic makers set each glass cube at a slight tilt, so that the gold flickers in candlelight.',
    works: [['Hagia Sophia', 'Istanbul, Türkiye, 532–537'], ['San Vitale', 'Ravenna, Italy, consecrated 547'], ['Hosios Loukas', 'Greece, 10th–11th century'], ['St Mark’s Basilica', 'Venice, Italy, begun 1063'], ['Chora Church', 'Istanbul, mosaics c. 1315–1321']],
    words: [['Pendentive', 'a curved triangle that joins a round dome to a square room'], ['Tessera', 'one small cube of a mosaic'], ['Iconostasis', 'the wall of icons in front of the altar']],
    after: 'Orthodox churches from Serbia to Russia grew out of it. Ottoman architects studied Hagia Sophia for centuries and answered it with the great mosques of Istanbul.' },
  islamic: {
    look: ['A courtyard with a pool, closed to the street', 'A tall arched porch, the iwan, in a flat frame', 'Slim towers, bulbous or pointed domes', 'Star patterns, leaves and writing instead of figures', 'Honeycomb vaults that drip like stalactites'],
    how: 'Patterns were drawn with only a compass and a straight edge. Tile cutters chipped each glazed piece to shape and set the pieces face down before fixing them with plaster. Wind towers, thick walls and running water cooled the rooms without any machine.',
    works: [['Dome of the Rock', 'Jerusalem, completed c. 691'], ['Great Mosque of Córdoba', 'Spain, begun c. 785'], ['Alhambra', 'Granada, Spain, mostly 14th century'], ['Süleymaniye Mosque', 'Istanbul, Türkiye, 1550–1557'], ['Shah Mosque', 'Isfahan, Iran, begun 1611'], ['Taj Mahal', 'Agra, India, begun 1632']],
    words: [['Mihrab', 'the niche that shows the direction of Mecca'], ['Muqarnas', 'the honeycomb vault of small niches'], ['Mashrabiya', 'a carved wooden screen that lets air in and keeps eyes out']],
    after: 'Its pointed arches and ornament reached Sicily, Spain and Venice. Its geometry still guides architects who design shading screens for hot cities.' },
  romanesque: {
    look: ['Thick walls with small, deep windows', 'Round arches, often doubled', 'Rows of little arches under the roof line', 'Heavy square or round towers', 'Portals and capitals crowded with beasts and saints'],
    how: 'Masons built two skins of cut stone and filled the gap with rubble. Stone vaults pushed outward, so walls had to be massive. Teams of carvers travelled along the pilgrim roads and carried their ideas from town to town.',
    works: [['Speyer Cathedral', 'Germany, begun c. 1030'], ['Pisa Cathedral and its leaning tower', 'Italy, begun 1063 and 1173'], ['Santiago de Compostela Cathedral', 'Spain, begun 1075'], ['Durham Cathedral', 'England, begun 1093'], ['Sainte-Foy', 'Conques, France, 11th–12th century']],
    words: [['Barrel vault', 'a ceiling like half a tunnel'], ['Tympanum', 'the carved half circle above a door'], ['Westwork', 'the tower-like front of a great church']],
    after: 'The rib vaults of Durham opened the way to Gothic. In the 19th century the style returned in American libraries, courts and stations by H. H. Richardson.' },
  gothic: {
    look: ['Pointed arches everywhere', 'Flying buttresses outside, thin ribs inside', 'Rose windows and walls of coloured glass', 'Spires, pinnacles and gargoyles', 'Stone cut into tracery like branches'],
    how: 'Masons drew full-size plans on a plaster floor and cut wooden templates from them. Ribs went up first on timber frames, and the thin vault was filled in between. A cathedral could take several lifetimes, and the workshop passed its secrets from master to pupil.',
    works: [['Saint-Denis choir', 'near Paris, France, 1140–1144'], ['Chartres Cathedral', 'France, rebuilt from 1194'], ['Sainte-Chapelle', 'Paris, France, consecrated 1248'], ['Doge’s Palace', 'Venice, Italy, begun c. 1340'], ['King’s College Chapel', 'Cambridge, England, 1446–1515'], ['Milan Cathedral', 'Italy, begun 1386']],
    words: [['Flying buttress', 'an arch that carries the push of the vault to an outer pier'], ['Tracery', 'the stone pattern that holds window glass'], ['Gargoyle', 'a carved spout that throws rain clear of the wall']],
    after: 'The name began as an insult: Renaissance writers called it the work of Goths. The 19th century loved it again and built the Houses of Parliament in London in its image.' },
  renaissance: {
    look: ['Fronts ruled by squares, circles and simple ratios', 'Rows of equal windows, each with its own small gable', 'Arcaded courts with slim columns', 'Rough stone below, smoother floors above', 'A calm dome over a central space'],
    how: 'Brunelleschi raised the dome of Florence without a full timber frame. He built two shells, laid the bricks in a herringbone pattern that locked itself, and invented the hoists that lifted them. Architects now worked with scale drawings and wooden models.',
    works: [['Dome of Florence Cathedral', 'Italy, 1420–1436'], ['Tempietto', 'Rome, Italy, c. 1502'], ['Château de Chambord', 'France, begun 1519'], ['Laurentian Library', 'Florence, Italy, begun 1525'], ['Villa La Rotonda', 'Vicenza, Italy, begun c. 1566'], ['St Peter’s dome', 'Rome, Italy, completed 1590']],
    words: [['Linear perspective', 'drawing depth with lines that meet at one point'], ['Rustication', 'stone blocks with deep, rough joints'], ['Piano nobile', 'the grand main floor above the street']],
    after: 'Palladio’s books travelled to England and America, where country houses and the White House echo his ideas. The idea of the architect as an author has stayed ever since.' },
  baroque: {
    look: ['Fronts that curve in and out', 'Giant columns, broken gables, deep shadow', 'Painted ceilings that seem to open to the sky', 'Twisted columns, gold rays and flying angels', 'Long avenues that end in a palace or fountain'],
    how: 'Brick walls were shaped and then covered with stucco painted to look like marble. Bernini hid windows so that light falls on a statue from nowhere. Painters calculated false perspective for one spot on the floor, often marked with a disc.',
    works: [['San Carlo alle Quattro Fontane', 'Rome, Italy, begun 1638'], ['St Peter’s Square', 'Rome, Italy, 1656–1667'], ['Palace of Versailles', 'France, enlarged from 1661'], ['Santa Maria della Salute', 'Venice, Italy, 1631–1687'], ['Karlskirche', 'Vienna, Austria, 1716–1737'], ['Trevi Fountain', 'Rome, Italy, 1732–1762']],
    words: [['Quadratura', 'painted architecture that continues the real one'], ['Solomonic column', 'a column twisted like a rope'], ['Cartouche', 'an ornamental shield with scrolls']],
    after: 'It spread with church and crown to Latin America, the Philippines and Goa. City planners still use its avenues, vistas and star-shaped squares.' },
  rococo: {
    look: ['Shell, leaf and C-shaped curves without strict symmetry', 'White and pastel walls with thin gold lines', 'Rounded corners and mirrors facing windows', 'Ceilings that melt into the walls', 'Garden pavilions, pagodas and porcelain'],
    how: 'Stucco workers modelled plaster by hand while it was wet, so no two curls are alike. Large mirrors from new glassworks doubled the light. In Bavaria, brothers often shared the work: one designed the church and the other painted it.',
    works: [['Salon de la Princesse', 'Hôtel de Soubise, Paris, c. 1735–1740'], ['Amalienburg', 'Munich, Germany, 1734–1739'], ['Sanssouci', 'Potsdam, Germany, 1745–1747'], ['Wies Church', 'Bavaria, Germany, 1745–1754'], ['Catherine Palace', 'near St Petersburg, Russia, 1752–1756']],
    words: [['Rocaille', 'shell and rock ornament that gave the style its name'], ['Boiserie', 'carved and painted wall panelling'], ['Chinoiserie', 'a European dream of China']],
    after: 'Critics soon called it frivolous and turned to Rome again. Its free, plant-like line came back around 1890 in Art Nouveau.' },
  neoclassical: {
    look: ['A temple front on a museum, bank or parliament', 'Long rows of columns and plain walls', 'Low domes over round halls', 'Straight avenues, obelisks and triumphal arches', 'Little ornament, taken from exact ancient models'],
    how: 'Architects went to Rome, Athens and Paestum with measuring rods and published what they found. Behind the stone, many buildings hid iron ties and cast iron beams. Boullée and Ledoux drew spheres and cubes so large that nobody could have built them.',
    works: [['Panthéon', 'Paris, France, 1758–1790'], ['Monticello', 'Virginia, USA, begun 1769'], ['Brandenburg Gate', 'Berlin, Germany, 1788–1791'], ['La Madeleine', 'Paris, France, consecrated 1842'], ['Altes Museum', 'Berlin, Germany, 1823–1830'], ['British Museum', 'London, England, begun 1823']],
    words: [['Portico', 'a porch with columns, like a temple front'], ['Cenotaph', 'a monument to someone buried elsewhere'], ['Architecture parlante', 'a building whose shape tells its purpose']],
    after: 'It became the language of the state, used by republics and by dictators. Its love of pure solids also prepared the eye for modern architecture.' },
  artnouveau: {
    look: ['Whiplash curves like stems and smoke', 'Iron and glass shown with pride', 'Doors, lamps and letters designed as one', 'Flowers, insects and flowing hair', 'Coloured tile and broken-ceramic mosaic'],
    how: 'Factories could now roll iron and cast it in any shape, and craftsmen finished it by hand. Gaudí hung chains upside down to find the arches that stand by themselves. One designer often drew everything, from the roof to the door handle.',
    works: [['Hôtel Tassel', 'Brussels, Belgium, 1892–1893'], ['Secession Building', 'Vienna, Austria, 1897–1898'], ['Paris Métro entrances', 'France, from 1900'], ['Grand Palais', 'Paris, France, 1897–1900'], ['Casa Batlló', 'Barcelona, Spain, 1904–1906'], ['Sagrada Família', 'Barcelona, Spain, begun 1882']],
    words: [['Whiplash', 'the snapping S-curve of the style'], ['Trencadís', 'mosaic of broken tiles'], ['Gesamtkunstwerk', 'a total work of art, down to the spoon']],
    after: 'It was too costly to last beyond the First World War. Its call for one honest style for a new age passed straight to the modern movement, and its names differ by country: Jugendstil, Modernisme, Liberty, Secession.' },
  modernism: {
    look: ['White boxes lifted on thin posts', 'Ribbon windows and glass corners', 'Flat roofs used as gardens and decks', 'No ornament: proportion and light do the work', 'Railings and round windows borrowed from ships'],
    how: 'A frame of reinforced concrete or steel carried the floors, so walls became a light skin and rooms could be placed freely. Windows, kitchens and lamps were designed for factories. Much that looks like smooth concrete is brick under white plaster.',
    works: [['Fagus Factory', 'Alfeld, Germany, begun 1911'], ['Einstein Tower', 'Potsdam, Germany, completed 1921'], ['Bauhaus', 'Dessau, Germany, 1925–1926'], ['Stockholm Public Library', 'Sweden, opened 1928'], ['Barcelona Pavilion', 'Spain, 1929, rebuilt 1986'], ['Villa Savoye', 'Poissy, France, 1928–1931']],
    words: [['Pilotis', 'slim posts that lift a house off the ground'], ['Free plan', 'rooms placed without bearing walls'], ['Curtain wall', 'a facade that hangs on the frame and carries nothing']],
    after: 'Teachers who fled the Nazis took it to Chicago, Harvard and Tel Aviv. By 1950 it was the common language of cities around the world.' },
  midcentury: {
    look: ['Long low roofs that reach into the garden', 'Walls of glass between inside and out', 'Thin concrete shells, folded or winged', 'Starbursts, boomerangs and bright accents', 'Light steel posts and warm wood'],
    how: 'War industries had left behind plywood, fibreglass, aluminium and strong glue. Engineers such as Félix Candela built shells only a few centimetres thick by using curves that can be formed with straight boards. Air conditioning made glass houses possible in the desert.',
    works: [['Eames House', 'Los Angeles, USA, 1949'], ['Farnsworth House', 'Illinois, USA, completed 1951'], ['Los Manantiales restaurant', 'Mexico City, Mexico, 1958'], ['National Congress', 'Brasília, Brazil, opened 1960'], ['Theme Building', 'Los Angeles, USA, 1961'], ['TWA Flight Center', 'New York, USA, 1962'], ['Cathedral of Brasília', 'Brazil, dedicated 1970']],
    words: [['Post and beam', 'a visible frame that frees the walls'], ['Thin shell', 'a curved roof that is strong because of its shape'], ['Googie', 'the space-age style of diners and motels']],
    after: 'Its chairs and lamps are still in production. The open kitchen and the sliding glass door began here as an experiment and became ordinary.' },
  brutalism: {
    look: ['Raw concrete with the print of the boards', 'Heavy blocks that step, hang or cantilever', 'Deep windows repeated like a grid', 'Stairs, ducts and lifts shown as separate towers', 'Raised walkways and wide terraces'],
    how: 'Carpenters built the whole building once in timber, and concrete was poured into it around steel bars. When the boards came off, the grain stayed. Some walls were then hammered by hand to bring out the stones, as at the Barbican in London.',
    works: [['Unité d’Habitation', 'Marseille, France, 1947–1952'], ['Boston City Hall', 'USA, 1963–1968'], ['Habitat 67', 'Montreal, Canada, 1967'], ['National Theatre', 'London, England, opened 1976'], ['National Parliament House', 'Dhaka, Bangladesh, 1961–1982'], ['Geisel Library', 'San Diego, USA, 1970']],
    words: [['Béton brut', 'raw concrete, the French words behind the name'], ['Bush-hammering', 'roughening concrete by hand or machine'], ['Spomenik', 'the Yugoslav word for monument']],
    after: 'Many of these buildings were neglected, then hated, then torn down. A younger generation now campaigns to save them for their courage and their public spirit.' },
  postmodern: {
    look: ['Columns, arches and gables used as quotations', 'Pastel and primary colours together', 'Shapes that are far too big or too small', 'Fronts that behave like stage sets', 'Jokes that everyone may understand'],
    how: 'Under the costume stands an ordinary steel or concrete frame. Thin sheets of granite, coloured render, laminate and neon make the picture. Architects published drawings and essays as eagerly as they built, and learned from Las Vegas as well as from Rome.',
    works: [['Vanna Venturi House', 'Philadelphia, USA, 1964'], ['Piazza d’Italia', 'New Orleans, USA, 1978'], ['Portland Building', 'USA, 1982'], ['Les Espaces d’Abraxas', 'Noisy-le-Grand, France, 1978–1983'], ['Neue Staatsgalerie', 'Stuttgart, Germany, opened 1984'], ['550 Madison, former AT&T Building', 'New York, USA, 1984']],
    words: [['Decorated shed', 'a plain box with a sign that does the talking'], ['Double coding', 'one meaning for experts and another for everybody'], ['Memphis', 'the Milan design group of 1981']],
    after: 'It ended the belief that there is only one modern way to build. Colour, memory and local character became allowed again, and graphic designers never let it go.' },
  contemporary: {
    look: ['Flowing or folded shapes that no ruler could draw', 'Glass and metal skins that change with the light', 'Trees on balconies and roofs', 'Old buildings kept and given a new part', 'Structure that is also ornament'],
    how: 'Architects model a building in software and send the data straight to the factory, where each panel may be different. Gehry’s office adapted software from the aircraft industry for Bilbao. Solar panels, shading and timber from managed forests now shape the design from the first day.',
    works: [['Guggenheim Museum', 'Bilbao, Spain, 1997'], ['Beijing National Stadium', 'China, 2008'], ['Heydar Aliyev Center', 'Baku, Azerbaijan, 2012'], ['Bosco Verticale', 'Milan, Italy, 2014'], ['Oculus', 'New York, USA, 2016'], ['Elbphilharmonie', 'Hamburg, Germany, opened 2017']],
    words: [['Parametric design', 'rules and numbers shape the form, and a change updates it all'], ['Adaptive reuse', 'new life for an old building'], ['Embodied carbon', 'the emissions from making the materials']],
    after: 'This chapter is still open. The hardest question is no longer what a building can look like, but how little it can cost the planet.' },
  conformism: {
    heads: { works: 'Already here today', how: 'How it is built', after: 'Does it have to come?' },
    look: ['Grey and beige everywhere, and colour only on screens', 'One window repeated until it becomes a wall', 'Tiny homes and gigantic shops', 'Streets as wide as rivers, with one bridge for people', 'Benches, ledges and corners that push you away', 'Pictures of nature where nature used to be'],
    how: 'Panels come from one factory in one shape and one colour, and robots stack them. A home takes four hours to assemble. The budget that is saved goes into the malls, where each front is a screen and each ceiling a sky. Nothing may be personal, because the next tenant is already on the list.',
    works: [['Southdale Center', 'Edina, USA, 1956: the first covered mall, planned by Victor Gruen as a town square'], ['Yick Cheong Building', 'Hong Kong, 1960s to 1972: part of a block with more than 2,200 homes'], ['Nakagin Capsule Tower', 'Tokyo, Japan, 1972–2022: a home reduced to a capsule'], ['The Camden bench', 'London, England, 2012: a seat made so that nobody can sleep on it'], ['Times Square', 'New York, USA: a place whose walls have been advertisements since the 1900s']],
    words: [['Hostile architecture', 'design that keeps people from resting, sleeping or staying'], ['Landlord safe', 'so neutral that anybody could move in, and nobody can feel at home'], ['Gruen transfer', 'the moment when a shopper forgets what they came for'], ['Neutralism', 'the approved art of this city, which says nothing on purpose']],
    after: 'Nothing here is certain. São Paulo took down its billboards in 2007 and saw its own houses again. This world is one possible answer to small choices that are made today: a bench, a wall, a colour. And under the flyover somebody has already begun to paint.' },
};
