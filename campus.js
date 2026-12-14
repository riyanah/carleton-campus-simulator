// Carleton-specific names, materials, and gameplay.
// Geography comes from map.json (see bake.py). Another campus swaps this module
// and re-bakes; the renderer stays the same.

export const brand = {
  name: 'Carleton University',
  place: 'Carleton Campus',
  city: 'Ottawa, ON',
  storage: 'carleton',
  vehicle: 'Campus cart',
  vehicleNote: 'Campus cart  ·  32 km/h  ·  C to park',
  line: '2',
  lineName: 'O-Train',
  founded: '1942',
}

const fold = s => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const floorOverrides = [
  [/dunton tower/, 22],
  [/nicol building/, 5],
  [/macodrum/, 5],
  [/fieldhouse|ice house|athletics building|norm fenn/, 1],
]
const heightOverrides = [
  [/dunton tower/, 72],
  [/nicol building/, 21],
  [/fieldhouse/, 14],
  [/ice house|athletics building/, 12],
  [/norm fenn/, 10],
  [/carleton station/, 1.6],
]

export function floorsFor(name, osm) {
  const n = fold(name)
  for (const [re, value] of floorOverrides) if (re.test(n)) return value
  return osm
}
export function heightFor(name, osm) {
  const n = fold(name)
  for (const [re, value] of heightOverrides) if (re.test(n)) return value
  return osm
}

// Façade indices match world.js. Brutalist academic blocks share the concrete grid.
export function finishFor(name, kind, material) {
  const n = fold(name)
  if (kind === 'parking' || /parking/.test(n)) return 10
  if (kind === 'garage' || kind === 'industrial' || kind === 'shed' || kind === 'garages') return 11
  if (/dunton|loeb|macodrum|tory|paterson|southam|herzberg|mackenzie|steacie|architecture|pigiarvik|nesbitt/.test(n)) return 7
  if (/nicol|richcraft|canal building|health sciences|arise|human computer|visualization|minto|social sciences/.test(n)) return 3
  if (/azrieli theatre/.test(n)) return 6
  if (/azrieli pavilion|nideyin|teraanga|alumni/.test(n)) return 1
  if (/house|residence/.test(n)) return 9
  if (/athletics|fieldhouse|gym|ice house|tennis/.test(n)) return 2
  if (material === 'brick') return 1
  if (material === 'glass') return 3
  if (material === 'concrete' || kind === 'university') return 2
  return 0
}

export const principalRe = /Dunton|MacOdrum|Loeb|Nicol|Richcraft|Nideyin|Azrieli|Tory|Southam|Paterson|Architecture|Athletics|Mackenzie|Herzberg|Minto|Carleton Station|Library|Fieldhouse/

const shorts = {
  'The Minto Centre for Advanced Studies in Engineering': 'Minto Centre',
  'Advanced Research and Innovation in Smart Environments (ARISE) Building': 'ARISE',
  'Human Computer Interaction Building': 'HCI Building',
  'Visualization & Simulation Building': 'Visualization',
  'Social Sciences Research Building': 'Social Sciences',
  'National Wildlife Research Centre': 'Wildlife Research',
  'Carleton Technology & Training Centre': 'CTTC',
  'Colonel By Child Care Centre': 'Child Care',
  'Lennox and Addington House': 'Lennox & Addington',
  'Nideyinàn Centre': 'Nideyinàn',
  'MacOdrum Library': 'MacOdrum Library',
  'Norm Fenn Gym': 'Norm Fenn Gym',
}
export function shortName(name) {
  if (shorts[name]) return shorts[name]
  return name.length > 28 ? name.replace(/ Building| Centre| Laboratories/, '') : name
}

export const codes = {
  'Architecture Building': 'AA',
  'Advanced Research and Innovation in Smart Environments (ARISE) Building': 'AB',
  'Athletics Building': 'AC',
  'Alumni Hall': 'AH',
  'Azrieli Pavilion': 'AP',
  'Azrieli Theatre': 'AT',
  'Canal Building': 'CB',
  'Colonel By Child Care Centre': 'CC',
  'Dundas House': 'DH',
  'Dunton Tower': 'DT',
  'Fieldhouse': 'FH',
  'Frontenac House': 'FR',
  'Glengarry House': 'GH',
  'Grenville House': 'GR',
  'Norm Fenn Gym': 'GY',
  'Human Computer Interaction Building': 'HC',
  'Herzberg Laboratories': 'HP',
  'Health Sciences Building': 'HS',
  'Carleton Ice House': 'IH',
  'Loeb Building': 'LA',
  'Leeds House': 'LE',
  'Lanark House': 'LH',
  'Lennox and Addington House': 'LX',
  'Maintenance Building': 'MB',
  'The Minto Centre for Advanced Studies in Engineering': 'MC',
  'Mackenzie Building': 'ME',
  'MacOdrum Library': 'ML',
  'Nesbitt Building': 'NB',
  'Nicol Building': 'NI',
  'Nideyinàn Centre': 'NN',
  'National Wildlife Research Centre': 'NW',
  'Paterson Hall': 'PA',
  'Prescott House': 'PH',
  'Pigiarvik': 'PK',
  'Richcraft Hall': 'RB',
  'Renfrew House': 'RH',
  'Russell House': 'RU',
  'Southam Hall': 'SA',
  'Steacie Building': 'SC',
  'Stormont House': 'SH',
  'St. Patrick\'s Building': 'SP',
  'Social Sciences Research Building': 'SR',
  'Tory Building': 'TB',
  'Teraanga Commons': 'TC',
  'Carleton Technology & Training Centre': 'TT',
  'Visualization & Simulation Building': 'VS',
  'Carleton Station': 'O2',
}
export function codeFor(name) {
  return codes[name] || (name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

// Illustrative room labels. Even counts — the interior builder splits them in half.
export function roomsFor(name, floor) {
  const n = fold(name)
  if (/macodrum/.test(n)) return [
    ['Circulation', 'Help desk', 'Course reserves', 'Group study', 'Reading room', 'Maps'],
    ['Learning Commons', 'Computers', 'Study tables', 'Workshop room', 'Print station', 'Lounge'],
    ['Book stacks', 'Study booths', 'Quiet tables', 'Catalogue', 'Carrels', 'Stacks'],
    ['Book stacks', 'Research help', 'Silent study', 'Catalogue', 'Carrels', 'Stacks'],
    ['Quiet study', 'Reading tables', 'Special collections', 'Carrels', 'Stacks', 'Stacks'],
  ][floor - 1]
  if (/nideyin/.test(n)) return floor === 1
    ? ['Oliver\'s', 'Food court', 'Student services', 'Campus card', 'Lounge', 'Club offices']
    : ['Meeting rooms', 'Student lounge', 'Club space', 'Study tables']
  if (/nicol/.test(n)) return floor === 1
    ? ['Atrium', 'Welcome desk', 'Case classroom', 'Café', 'Student lounge', 'Breakout room']
    : ['Case classroom', 'Seminar room', 'Breakout room', 'Graduate space']
  if (/richcraft/.test(n)) return floor === 1
    ? ['Lecture theatre', 'Lecture theatre', 'Classroom', 'Classroom', 'Atrium', 'Student lounge']
    : ['Classroom', 'Seminar room', 'Study hall', 'Faculty offices']
  if (/athletics building|norm fenn|fieldhouse|ice house/.test(n)) return ['Gym floor', 'Weight room', 'Courts', 'Change rooms']
  if (/teraanga/.test(n)) return ['Dining hall', 'Servery', 'Study nook', 'Seating']
  if (/mackenzie|minto|herzberg|steacie/.test(n)) return floor === 1
    ? ['Atrium', 'Teaching lab', 'Help desk', 'Study tables']
    : ['Teaching lab', 'Research lab', 'Seminar room', 'Study tables']
  if (/azrieli theatre/.test(n)) return ['Lobby', 'Theatre', 'Green room', 'Box office']
  if (/house|residence/.test(n)) return ['Common room', 'Study lounge', 'Laundry', 'Kitchen']
  if (/library/.test(n)) return ['Book stacks', 'Reading room', 'Catalogue', 'Computers']
  if (/tunnel|station/.test(n)) return null
  return null
}

export const traditions = {
  'Nideyinàn Centre': 'Nideyinàn · the campus centre. It was the University Centre; the tunnels meet the quad here.',
  'Teraanga Commons': 'Teraanga Commons · residence dining. The building was Residence Commons.',
  'Dunton Tower': 'Dunton Tower · 22 floors, the tallest building on campus, and the one you navigate by.',
  'MacOdrum Library': 'MacOdrum Library · the main library, tied into the tunnel network.',
  'Carleton Station': 'Carleton Station · O-Train Line 2, on the Ellwood Subdivision.',
}

// Nine trail stops. Index 1 stays the arcade so the smoke test can catch five ravens.
export function makeTrail(venues, lookout) {
  const find = re => venues.find(v => re.test(v.name))
  const stop = (re, label, prompt, message, action = '') => {
    const v = find(re)
    if (!v) return null
    const x = v.x + Math.sin(v.angle) * 5
    const z = v.z + Math.cos(v.angle) * 5
    return [label, x, z, v.angle, prompt, message, action]
  }
  const stops = [
    stop(/^Dunton Tower$/, 'Dunton Tower', 'Raise a raven', 'Dunton Tower. If you can see it, you know where you are.', 'pennant'),
    stop(/^Nideyinàn/, 'Nideyinàn', 'Catch a raven', 'Nideyinàn — food, services, and the way into the tunnels.', 'arcade'),
    stop(/^MacOdrum/, 'MacOdrum Library', 'Find a carrel', 'MacOdrum Library. The call numbers are illustrative.', ''),
    stop(/^Carleton Station$/, 'Carleton Station', 'Catch Line 2', 'O-Train Line 2. Dow\'s Lake and Mooney\'s Bay are off this map.', ''),
    stop(/^Nicol/, 'Nicol Building', 'Case classroom', 'Nicol Building — Sprott School of Business. The atrium inside is illustrative.', ''),
    stop(/^Teraanga/, 'Teraanga Commons', 'Grab a coffee', 'Dining-hall coffee. Thirty seconds of extra speed.', 'boost'),
    stop(/^Athletics Building$/, 'Athletics', 'Hit the gym', 'Athletics Building. The weight room is on the way in.', ''),
    stop(/^Azrieli Theatre$/, 'Azrieli Theatre', 'Movie night', 'Azrieli Theatre. The plaque in the lobby reads 1942.', ''),
  ].filter(Boolean)
  if (lookout) stops.push(['Rideau shore', lookout[0], lookout[1], 0.4, 'Watch the water', 'The Rideau River and Canal frame the campus. This bank is from OpenStreetMap.', ''])
  return stops
}
