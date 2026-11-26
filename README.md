# Daylines

Four Indian cities (Mumbai, Jaipur, Kolkata and Bengaluru), drawn in colour pencil, living through their day.

**Live:** https://sansirk-design.github.io/daylines/

Plain HTML/CSS/JS with ES modules and no build step. Three.js r170 loads from a CDN through an import map, with an orthographic isometric camera. Everything is modelled in code.

## Run locally

Any static server works. From this folder:

```bash
npx serve .
```

The site opens on the landing page: the title draws itself, then **Enter** leads to the city select (`?select`). Picking a city loads the engine and drops the city in (`?city=mumbai`). Add `?city=sandbox` for the engine test city, `?debug` for a performance HUD, `?gallery` to browse the asset catalogue, and `?time=morning|afternoon|evening|night` to force a time of day.

Controls: drag to pan, scroll or pinch to zoom, double-click to zoom in, `+` / `-` to zoom, `0` to reset, `R` to replay the drop-in, `1`–`4` for time of day.

## Structure

```
js/
  engine/            shared by every city
    renderer.js      iso camera rig, normal/colour/paper passes, ink outlines
    toon.js          three-tone toon material + animated water material
    build.js         geometry builder (world x/y ground, z up) -> one merged mesh
    props.js         buildings (townhouse, shop, office, apartment, clock tower, lighthouse,
                     pavilion) and props (trees, palms, lamps, stalls, lanterns, flower beds…)
    assets.js        asset catalogue: named, tagged buildings/landmarks/street/nature/play assets + place()
    time.js          time of day: morning / afternoon / evening / night, eased transitions
    traffic.js       signalised junctions; cars stop on red and queue
    roads.js         the road grid: pavements, lanes, crossings, lamps, traffic, trams or buses
    rail.js          elevated metro: curved double-track viaduct, stations, timetabled trains (keep left)
    signs.js         painted signboards with real lettering (Devanagari, Bengali, Kannada, Latin)
    sketchy.js       hand-drawn ambient motion: fluttering flags, curling steam, in steps
    tiles.js         district tiles, floating islands, and the drop-in entrance
    movers.js        cars, trams, boats, sailboats (one mesh each) + PathMover
    crowd.js         instanced rounded people: walk, jog, stand, sit, read, cheer, fan, crouch, fish; held props
    activities.js    scripted scenes: cricket match, tennis rally, swings, catch, fishing, dog walking
    world.js         K: plan units -> scene scale (buildings vs people)
    districts.js     tile generators: downtown, housing, old town, market, park, harbour, stadium
    camera.js        pan / zoom / pinch with clamps and momentum
    paper.js         procedural paper sheet + "tooth" grain
    palette.js       shared warm palette + city colours
    color.js, rng.js
  cities/
    mumbai/assets.js Mumbai catalogue: CST, Gateway, Taj hotel, Rajabai tower, Gothic hall,
                     temple, Banganga tank, sky towers, chawl, Art Deco, colonial arcade, Irani café,
                     Mumbai block, food carts, flower stalls, kabutar khana, shrine, Haji Ali,
                     Sea Link pylon, tetrapods
    mumbai/index.js  the Mumbai peninsula: 3x3 tiles, Marine Drive coast, harbour, metro loop, extras
    mumbai/outskirts.js floating pieces around the city: film shoot, racecourse, port,
                     Elephanta, lighthouse, Koli village
    jaipur/assets.js Jaipur catalogue: Hawa Mahal, Amer-style fort, City Palace, reception hall,
                     Jantar Mantar instruments, Albert Hall-style museum, city gate and walls,
                     marble temple, Jal Mahal, stepwell, haveli, pink shophouse, bazaar stalls
    jaipur/index.js  the walled Pink City: 3x3 tiles inside crenellated walls with gates
    jaipur/outskirts.js Jal Mahal, Nahargarh ridge, stepwell, painted gate, desert camp + balloon
    kolkata/assets.js Kolkata catalogue: Victoria Memorial, Howrah Bridge, Writers' Building,
                     New Market, Shaheed Minar, St Paul's, planetarium, Prinsep Ghat, book stall,
                     coffee house, college, north-Kolkata house, Durga Puja pandal, idol shed,
                     Howrah Station, navaratna temple
    kolkata/index.js the city on the Hooghly: 3x3 tiles, the river and Howrah Bridge, trams
    kolkata/outskirts.js Howrah Station, Dakshineswar, the great banyan, the Sundarbans
    bengaluru/assets.js Bengaluru catalogue: Vidhana Soudha, High Court, State Library, palace,
                     tech tower, St Mark's, pub/café and bazaar fronts, Bull Temple and Nandi,
                     Lalbagh glasshouse, Kempegowda tower, tiled house, darshini, Tipu's palace
    bengaluru/index.js the Garden City: 4x3 tiles, Ulsoor Lake, two metro lines, rain trees
    bengaluru/outskirts.js Nandi Hills (dawn fog), ISKCON, a flyover interchange, Bannerghatta
  scenes/
    sandbox.js       engine test scene (?city=sandbox)
  landing.js         landing (self-drawing title) and city select (self-drawing skylines);
                     loads main.js only once a city is picked
  main.js            the city view
css/
  style.css          city view UI
  landing.css        landing, city select, and the "all cities" back link
docs/
  reference-notes.md what we took from Kevin Ngo's isometric SF
```

## How rendering works

Each frame has three passes:

1. **Normals and depth** for the whole scene.
2. **Colour.** Flat colour from vertex colours, toned by which way each face points: tops lightest, left faces as authored, right faces darker toward a warm plum. Water has its own shader that draws drifting wave arcs.
3. **Paper.** Ink outlines go wherever depth or the surface direction changes sharply, drawn through a slowly shifting warp (the subtle "boil"). Fills get paper grain and tooth flecks, bare areas show the paper sheet, and a soft vignette goes on top.

- All static geometry merges into **one mesh**, so the city itself is a single draw call. People, cars and boats are separate meshes that move every frame.
- Because it's real 3D with a depth buffer, **occlusion is always correct**: people pass behind trees, benches and buildings, and cars go under anything above them.
- `prefers-reduced-motion` freezes the line boil.

## Cities and tiles

A city is a **3×3 grid of tiles** (its 6 landmark tiles plus filler districts from `districts.js`) on paper, with wide roads (pavements, tram rails, crossings, traffic) between them and four extras at the corners. Each `Tile` owns its own merged mesh, water, movers and a soft footprint shadow on the paper. When the page loads, an `Assembly` drops the tiles in one after another: roads first, then tiles from back to front, then islands. Each tile falls, lands with a small hop and squash, and its shadow grows underneath it. Press **R** to replay.

## Adding a city

A city module returns `{ objects, update(dt, t), replay() }`. Make a `Tile` for each district, build into `tile.B` (and `tile.W` for water) with the `Builder` facade methods and `props.js`, then call `tile.finish()`. Add movers with `PathMover`. `scenes/sandbox.js` shows the pattern. `builder.lights` collects window and lamp positions for night lighting.

## People and collisions

Every tile builds a collision map from anything standing at body height (walls, posts, trunks, counters, benches). When the tile is finished, any walker whose path crosses it is dropped, so nobody walks through a wall. People seated on furniture or acting in a scene are exempt.

## Time of day

The page opens at the viewer's local time (morning 5–11, afternoon 11–16, evening 16–19, night 19–5). The control on the right switches between them, easing over about 2.6 s:
- surface tint and paper colour
- which side of buildings catches the light (left faces in the morning, right faces at dusk)
- morning mist and dusk haze
- how many people and cars are out

Every window has its own "lights on" threshold, so as evening falls they light up one by one. Lamps, lanterns, headlights and office crowns glow, with a soft halo drawn in the paper pass.

**When the time changes:**
- A pencil sweep crosses the page, and the lines shimmer as if being redrawn in the new light.
- A hand-drawn sun or moon rides an arc to its new place in the sky. It shows on the city-wide view and fades when you zoom in.
- Sun shadows swing round to match.

**People's daily rhythm:** every person has a role (walker, jogger, sitter, reader, chatter, vendor, shopper, worker, fan, player, tennis, kid, fisher, event, dusk), and each role has its own odds of being out at each time of day (`ROLES` in `crowd.js`):
- Mornings bring joggers, fishers, tennis and commuters, with walkers moving faster.
- Afternoons have the cricket match and full markets.
- Evenings fill the benches, café tables and chatting groups, people stroll slower, and sunset-watchers line the harbour.
- At night the crowds gather round the lit markets.

Traffic follows its own curve, with a rush in the morning and evening.

## Traffic

`traffic.js` runs a signal cycle at every junction: green, amber, then all-red, for each road in turn. Each corner has a signal head, and the junction phases are staggered. Cars and trams travel in lanes. Each frame, every car picks a speed so it keeps a gap to the car ahead and stops at the line before the zebra when its light is red, or amber if it can still stop in time.

## Assets

`assets.js` registers everything by name, for example `building.townhouse`, `building.villa`, `landmark.clockTower`, `street.fountain` and `nature.palm`. Each asset has tags and a default footprint. Place one with `place(tile, name, x, y, opts)`. Buildings draw their facades at `DETAIL` scale, so windows stay big and few.

Facades are decorated with:
- pilasters and dentilled cornices
- window hoods (triangular, arched or flat), flower boxes and shutters
- doors with fanlights, and planters by the door
- balconies with plants
- roof gardens and fairy lights

Open `?gallery` to see the whole catalogue.

## Mumbai

The city is laid out like the real peninsula: the Arabian Sea along the west edge, the harbour along the east, and the 3×3 grid of tiles between them.

| | | |
|---|---|---|
| Skyline: four glass towers on a podium garden with a pool | CST station | Temple with golden domes, devotee queue, flower stalls, kabutar khana |
| Chawls: galleries, laundry, shrine, gully cricket | Oval Maidan: Rajabai clock tower, Gothic hall, three gully cricket games | Taj hotel and the Gateway of India on the harbour wall |
| Wankhede-style stadium with white sail canopies | Chowpatty: sand, food carts, kite flyers | Colaba: colonial rows, Irani café, hawkers, BEST bus stop |

Along the coasts:
- **West:** Marine Drive's curved promenade, sea wall, tetrapods and Queen's Necklace lamps, with Haji Ali on its islet and causeway and the Sea Link crossing the water.
- **East:** the Gateway jetty with ferries, a cargo ship, and Sassoon dock with Koli fishing boats.

The extras are Dhobi Ghat and the sunken, terraced Banganga tank. Floating pieces around the city (`outskirts.js`) fill the paper so the diorama never feels empty:
- **Film shoot:** a palace set, floodlights, a camera crane and a dance number.
- **Racecourse:** horses galloping round a railed track, and a grandstand.
- **Container port:** gantry cranes, container stacks and a ship alongside.
- **Elephanta:** a cave temple cut into a wooded island, with a jetty and ferry.
- **Striped lighthouse** on a rocky islet.
- **Koli fishing village:** painted huts, bombil drying on racks, and boats.

An elevated **metro** loops round the middle of the city on a curving viaduct with three stations. White-and-blue trains run to a timetable in both directions. The streets carry kaali-peeli taxis, black-and-yellow autos and red double-decker buses.

What changes through the day:
- **Morning:** joggers on the promenade, devotees at the temple, commuters on the platforms.
- **Evening:** the sea wall and Chowpatty fill with sunset-watchers and kite flyers.
- **Night:** the Queen's Necklace glows, the stadium empties, and only every other train runs.

## Jaipur

The Pink City is laid out on a grid, so the 3×3 tiles sit inside a crenellated pink wall. There are gates where the roads leave, and the big gate is at the front left.

| | | |
|---|---|---|
| Amer-style fort on a terraced hill, Maota lake below, elephants on the ramparts | City Palace: the tall cream palace with its flag, the white reception hall, silver urns, a charbagh garden | Jantar Mantar: the great sundial, Jai Prakash bowls, Ram Yantras, tour groups |
| Haveli lane: painted courtyard mansions, a charpai in the court, kite flyers on the roofs | Hawa Mahal on the bazaar street, a honeycomb of jharokhas | Albert Hall-style museum, its garden, a big flock of pigeons |
| Johari bazaar: cloth, bangle, blue-pottery and mojari stalls, lanterns over the lane | Badi Chaupar square: the old tank, pigeons, a traffic policeman's stand | Marble temple on a terrace with gardens |

The streets carry green-and-yellow autos, camel carts (a custom vehicle type passed to `buildRoads`) and street cows.

Around the walls:
- **Jal Mahal** in its lake.
- **The Nahargarh ridge** with its wall.
- **A stepwell.**
- **A painted gateway.**
- **A desert camp** with a camel caravan and a hot-air balloon.

What changes through the day:
- **Morning:** elephants carry riders along the fort's ramparts, and the balloon drifts over the dunes.
- **Evening:** kites fly from the haveli roofs, and people gather by the campfire.
- **Night:** the fort is lit on its hill, and lamps glow on the walls and gates and along the bazaar lanterns.

## Kolkata

The city sits on the east bank of the Hooghly, laid out as 4 × 4 tiles.
- **Howrah Bridge:** carries the first avenue across the river to Howrah Station.
- **Vidyasagar Setu:** the cable-stayed bridge carries the third avenue to the botanical garden.
- **Metro:** an elevated line runs up the second avenue, across the top of the city and down the third, with five stations and terminus buffers short of the river.
- **Trams:** they run under their wires along the cross streets and stop at island tram stops.

| | | | |
|---|---|---|---|
| National Library (Belvedere) in its grounds | Indian Museum and its forecourt | Eden Gardens with the Burmese pagoda | Marble Palace and its statue garden |
| Writers' Building and Lal Dighi | New Market's clock tower, hawkers | College Street book stalls, the coffee house | Burrabazar: Nakhoda Masjid, handcarts, wires |
| The Maidan: Shaheed Minar, football | Victoria Memorial, pools, Victoria buggies | St Paul's Cathedral, the planetarium | Park Street: tea room, Art Deco, arches of lights, the old cemetery |
| Prinsep Ghat and the riverside walk | A para lane: a Durga Puja pandal, the adda | Kumartuli idol makers | Kalighat temple, natmandir, Adi Ganga canal |

**Kolkata details everywhere:**
- Hand-painted shop signs, saplings on old parapets, red pillar boxes.
- Yellow Ambassadors, hand-pulled rickshaws, porters' handcarts and private buses.

**Engine notes:**
- `buildRoads` takes `xBands` / `yBands` (and `spanX1` / `spanY1`) for any grid size.
- It also takes `tramStops`: a tram stops for a few seconds at each one (`halts`, in `traffic.js`).

**Around the city:** Howrah Station, Dakshineswar, the Setu's toll plaza and the great banyan, and a Sundarbans island with a tiger.

**What changes through the day:**
- **Morning:** newspaper sellers, office crowds, students on the library lawns.
- **Afternoon:** the book stalls are busiest.
- **Evening:** the adda, the pandal crowd, Park Street filling up.
- **Night:** both bridges lit, the pandal and Park Street's arches glowing.

The asset list (`?gallery`) shows each asset's name only when you hover over it.

## Bengaluru

This is the Garden City. Rain trees roof the avenues, jacaranda and tabebuia bloom purple and pink, and Ulsoor Lake runs along the front.

| | | | |
|---|---|---|---|
| Vidhana Soudha: granite, domes, the grand stair | Cubbon Park: the red High Court, the State Library, bamboo, a bandstand, morning yoga | The palace: turrets, and a concert stage that fills at night | Tech park: glass towers, a food court, a cab bay |
| MG Road / Brigade Road: pubs, St Mark's Cathedral | Church Street (the whole block): a pebbled lane under zigzag string lights, gateway arches, an old bookshop, a pub with a balcony, a street-art wall, the old café, a busker, bicycles | Commercial Street bazaar | The Bull Temple and its giant Nandi, the peanut fair |
| Lalbagh: the glasshouse, flower beds, a boating pond, the Kempegowda tower on its rock | Malleshwaram: tiled-roof houses, the darshini's filter-coffee crowd, jasmine sellers | The Ulsoor lakeside: a boat club, a playground | Tipu's wooden summer palace and its fountains |

**Namma Metro:** the purple line runs along the first cross street, and the green line rides higher up the middle avenue and crosses over it.

**Traffic:**
- Green-and-yellow autos, scooters and motorbikes, delivery riders, white cabs, and blue and red BMTC buses.
- In the afternoon the second cross street jams: in testing, 88% of its vehicles were crawling, against 32% in the evening. This uses `buildRoads`' `jam` option.

**Weather:** some mornings it drizzles on and off. A city can return `drizzle(t)` to set its own weather when the rain toggle is off.

**Around the city:**
- Nandi Hills, with a sea of fog round the hill at dawn.
- ISKCON on its hill.
- A flyover interchange.
- Bannerghatta: elephants, a tiger and a safari jeep.

## Life and motion details

- **Wind:** foliage carries a `leaf` surface kind (`KIND.leaf`). The colour pass and the outline (normal) pass share `WIND_GLSL`, so canopies sway with their ink outlines attached. The wind is gustier in the rain.
- **Flyovers:** `A.flyovers` sends flocks across the whole city in loose V formations: gulls, pigeons, crows and parakeets. Black kites (the birds) soar in slow circles above them. All are gone at night.
- **Bridges:** in `buildRoads`, `bridges: [{ band, deckZ, ramp: [y0, y1], to }]` lets an avenue ramp up onto a bridge deck and carry its traffic across. Paths may carry a height per point (`[x, y, z]`). Kolkata's Howrah Bridge and Vidyasagar Setu use this.
- **Mumbai's Sea Link:** it lands at Bandra (toll plaza, Mount Mary's church, the sea-fort ruin, Bandstand), crosses a channel, and touches down beside Marine Drive. Cars ramp up and down at both ends.
- **Traffic safety:** a car holds a junction from its stop line until it has cleared the box. A car never steps past a line it must stop at, or into the car ahead. The simulation substeps at no more than 0.1 s, so the timelapse can't skip through a signal phase.
- **No-shadow layer:** thin overhead things (tram wires, cables, lantern strings) are on render layer 3. They're drawn and inked but cast no sun shadows. Lantern strings can stand on poles (the `ground` argument).
- **Buses and trams:** they have window pillars, wheel arches, a skirt, a framed windscreen and a lit destination board.
- **Credit:** the front pages read "made by Sanjan" at the bottom.
- **Signs in each city's language:** `B.text(face, a, b, z, w, h, text, { bg, color, glow })` records a board. When the tile finishes, it becomes a small plane with the words painted on a canvas (`engine/signs.js`). Signs follow the time-of-day tint, and shop signs glow once the lights come on. The script is picked from the text itself, and `main.js` waits briefly for the Noto fonts before building.
  - Mumbai and Jaipur use Hindi.
  - Kolkata uses Bengali.
  - Bengaluru uses Kannada.
  - Signs appear on shop boards, carts, stalls, metro stations, tram stops, chai stalls, landmarks (Jaipur's gate, Howrah, the National Library, the Vidhana Soudha motto) and Church Street's arches.
  - Generic words only; no brand names.
  - Keep deep overhangs off the wall above a sign. From the iso camera a 0.12-deep ledge hides the board below it.
  - **Street names:** `buildRoads({ streetNames: { x: [...], y: [...] } })` puts blue enamel plates, one per road, on the far signal pole of every junction, where they're seen across it.
  - **Destination boards:** buses carry them down both sides (`dest`, or `busDest` for Mumbai's double-deckers).
  - **Here and there:** names on houses (chawl roof boards, Kolkata door plates, havelis, names painted on Bengaluru's tiled gables), Hindi slogans on Mumbai's hoardings (no brands), flower stalls, New Market, the tea room, the High Court, the Glass House and Hawa Mahal.
- **Hand-drawn motion:**
  - **Line boil:** the ink is re-traced six times a second (`BOIL_FPS`). Strokes wander a little and their weight flickers. At each step the colouring's pencil grain shifts to a fresh spot, as if every frame had been coloured in again.
  - **Flags and steam:** `B.flag()` and `B.puff()` record flags and steam. `sketchy.js` animates them at 8 drawings a second ("on threes"), so they move like a flip book, not a tween.
    - Flags include the tricolour over the Vidhana Soudha and Writers' Building, Jaipur's five-coloured flag, pennants on temples and city gates, and Haji Ali's green flag.
    - Steam curls off chai kettles, the vada pav and pav bhaji carts, the kadhai and the darshini. Smoke rises from the bhutta coals.
  - **The UI boils too**, through the `#boil` and `#boil-text` SVG filters in `index.html`, timed to match the city. The chosen time of day gets a scribbled red ring that draws itself in. The icons animate in a few frames on hover: rays tick round, the sun bobs, the waves lap, the stars blink, the umbrella's drops fall. Links jiggle between two drawings, and a hand-drawn underline scribbles in under the city's name.
  - **Front pages:** a flock of doodled birds flaps across in two-frame flaps, and a kite sways on its string.
  - Everything respects `prefers-reduced-motion`.

## Next steps

- All four cities are built. Next: a polish and performance pass, a mobile layout, and optional sounds. Jaipur's Jantar Mantar sundial could use a cleaner quadrant shape.
- Each tile's people are instanced, so a whole crowd is 5 draw calls. The full test city is about 260 draw calls and 770k triangles at 120 fps on an M2 Pro. It hasn't been tested on phones yet.
- Surfaces carry a "kind" in the vertex colour alpha. Grass gets pencil strokes and paving gets a faint grid, both drawn in the shader.
