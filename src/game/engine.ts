import {
  walk,
  location as districtAt,
  route,
  absolute,
  places,
  bovril,
  lootNames,
  supplies,
  inSector,
  sectors,
  newCity,
  moveDefence,
  randomSector,
  attacksPerDay,
  election,
  swing,
  passLaw,
  majority,
  wallsAt,
} from './town'
import {
  freshIncident,
  grantGoat,
  active,
  campaignExtras,
  drawIncident,
  endIncident,
  eventAction,
  incidentMove,
  incidentTick,
  lure,
  onImpact,
  pace,
  servicePaused,
} from './incidents'
export const devices = ['Console', 'Laptop', 'Phone']
export const ministries = ['Works', 'Defence', 'Finance']
export const districts = ['Square', 'North', 'South']
export type Point = { x: number; z: number }
const tuning = {
  relaxed: { speed: 1.55, damage: 0.11, bossHP: 8, range: 11.5, cooldown: 0.28 },
  classic: { speed: 1.95, damage: 0.18, bossHP: 12, range: 11.4, cooldown: 0.32 },
}
export const flight = 0.22
type Difficulty = keyof typeof tuning
export type Input = Point & {
  follow?: boolean
  dash: boolean
  bomb: boolean
  throw: boolean
  repair: boolean
  aim?: Point
}
export const idle = (): Input => ({ x: 0, z: 0, dash: false, bomb: false, throw: false, repair: false })
export const edge = 16
export const homes = sectors[0].homes
export const raceText = 'Ding dong who is it grape man'
export const bonuses = {
  none: '',
  luck: 'Lucky ticket · start with 12s of GOAT mode',
  missiles: 'Missile lock · double bomb range',
  rush: 'Colour rush · dashes recharge twice as fast',
}
export type Bonus = keyof typeof bonuses
export const perks = {
  shorts: ['Timmy’s Shorts', 'Every KO gets half a view. Every 5 views gets the party 50 tickets.'],
  server: ['Gerrard’s server', 'Windows 98 cuts house calls from 8s to 5s and backs up walls before a crash.'],
  cause: ['First Cause', 'A direct hit starts a chain of smaller explosions.'],
  dinner: ['Chicken dinner', 'Run 20% faster with a steady supply of emergency chicken.'],
  sprouts: ['Emergency exit', 'No chicken left. Dashing drops explosive Brussels sprouts.'],
}
export const letters = [
  ['SEVERE ALERT', 'Your mum has DIED. Pay £30 quid for funeral tickets. All the money NOW.'],
  [
    'Love, Mum',
    'Someone wired £12,000 out of my account. I need it to pay the German mafia. PS. You were an accident.',
  ],
  [
    'Free campaign USB',
    'I put all your campaign posters on this totally normal USB stick. Plug it into the town hall PC.',
  ],
]
export const colours = ['#ff4546', '#38afff', '#ffac13', '#bb60f2']
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const person = (id: string, name: string) => ({
  id,
  name,
  x: 0,
  z: 0,
  angle: 0.72,
  moving: false,
  destination: 0,
  shoes: false,
  bovrilShots: 0,
  storedBang: false,
  pin: -1,
  checked: false,
  device: 0,
  minister: 0,
  combo: 0,
  comboTime: 0,
  perfect: 0,
  dash: 0,
  bomb: 0,
  toss: 0,
  kills: 0,
  vote: '',
  infected: 0,
  blocked: false,
  repairing: false,
  typed: '',
  boost: 0,
  dunk: 0,
  dunkDuration: 0,
  mail: '',

  perk: 'cause' as keyof typeof perks,
  verdict: '',
  threes: 0,
  bonus: 'none' as Bonus,
})
export type Player = ReturnType<typeof person>
type Phase =
  | 'lobby'
  | 'mail'
  | 'trial'
  | 'night'
  | 'vote'
  | 'workshop'
  | 'grid'
  | 'decide'
  | 'race'
  | 'irl'
  | 'over'
type Enemy = Point & {
  tag?: string
  armour?: number
  pair?: number
  stunned?: number
  id: number
  target: number
  hp: number
  boss: boolean
  angle: number
}
type Shot = Point & {
  bovril?: boolean
  radius?: number
  from: Point
  owner: string
  kind: 'bomb' | 'zombie' | 'ball' | 'bang' | 'chain' | 'sprout'
  time: number
}

export const fleet = [
  'OXOOOOOOOO',
  'OXOOOOOOOO',
  'OXOOOXXXXO',
  'OXOOOOOOXO',
  'OOOOOOOOOO',
  'OOXXXXOOOO',
  'OOOOOOOOOO',
  'OOOOOOOXOO',
  'OOOOOOOXOO',
  'OOOOOOOOOO',
].join('')

export const inks = ['Red', 'Blue', 'Green', 'Pink', 'Black', 'Yellow', 'Orange', 'White', 'Purple', 'Brown']
export const prizes = [
  'Jackpot · 4 kits',
  'Nothing',
  'Jay’s kiss · 2 kits',
  '100 tickets',
  '50 tickets',
  'Sneaky Xander · no kits',
  'Phil’s bed · 1 kit',
  'MUSTAAAAARD · no kits',
]
export const bills = {
  concentrate: ['Double strength', 'Bovril doubles bomb radius instead of adding 50%.'],
  teaBreak: ['Statutory tea break', 'Every house you fix by hand earns you a Bovril bomb.'],
  masonry: ['Bovril mortar', 'Collect the van’s delivery to rebuild the weakest house for free.'],
  crater: ['Pothole programme', 'Bomb blasts reach 40% farther.'],
  trebuchet: ['School trebuchets', 'Bombs fly 50% farther.'],
  double: ['Double chemistry', 'Bombs deal one extra damage per hit.'],
  fast: ['Fast-track explosives', 'Throw bombs 30% faster.'],
  pierce: ['Can opener', 'Bombs punch through two layers of boss armour at once.'],
  daze: ['Concussion grant', 'Bomb hits stun survivors for one second.'],
  light: ['Let there be light', 'Stun the horde for 4s halfway through each night.'],
  doorstep: ['Kline + Guni', 'Barricade the weakest doorstep for the first 15s.'],
  glaze: ['Bare minimum glazing', 'GOAT mode lasts 6s longer. Each three-pointer earns scrap.'],
  linux: ['Timmy’s Linux server', 'Block Trojan popups and turn them into 50 tickets.'],
  blue: ['Rage Essence', 'Every 25th KO gives everyone 5s of rapid fire.'],
  regress: ['Infinite regress', 'Thrown zombies set off First Cause chain reactions.'],
  design: ['Intelligent design', 'All walls take 20% less damage.'],
  dialup: ['Dial-up upgrade', 'Gerrard takes 2s less per house call.'],
  chicken: ['I need chicken', 'Dashes recharge twice as fast.'],
  byod: ['Bring your own device', 'Extra two missile guesses each morning.'],
  shorts: ['CapCut premium', 'Every 40 party KOs earn one kit.'],
  ark: ['Noah’s ark', 'Floods spare your houses and slow the horde instead.'],
}
export type Bill = keyof typeof bills
export const events = [
  ['First sitting', 'Hold Bomb to target the nearest zombie. Watch the first rush.'],
  ['Jay on trial', 'Convict Jay to face a mob or acquit him and risk a Wall Street crash.'],
  ['The flood', 'The outer eight houses lose a wall halfway through the night.'],
  ['Day 4 of covidd', 'Mirrored zombies arrive in pairs.'],
  ['Day 4 of covidd. Again.', 'The mirrors are back. This time they run.'],
  ['Ding dong', 'Grape Man has come to your door. Beat him for two kits.'],
  ['Shoulder surfing', 'Spyware redirects the horde towards your weakest house.'],
  ['The glorious GOAT', 'Everyone starts with a basketball. Sink three shots for Rage Essence.'],
] as const
export function eventFor(day: number) {
  return day === 1 ? 0 : 1 + ((day - 2) % (events.length - 1))
}
const roll = (n: number) => Math.floor(Math.random() * n)
const newInk = () => {
  const ink = roll(inks.length)
  return { ink, word: (ink + 1 + roll(inks.length - 1)) % inks.length }
}
export const cutawaySeconds = 3.6
export type Action =
  | { type: 'skipScene' }
  | { type: 'repair'; sector: number; house: number }
  | { type: 'outreach' | 'rebuild'; value: number }
  | { type: 'start' | 'replay' | 'trade' | 'order' | 'spin' | 'ready' | 'challenge' | 'dismiss' | 'war' }
  | { type: 'pin' | 'device' | 'minister' | 'pledge'; value: number }
  | { type: 'event'; value: string }
  | { type: 'decree'; value: 'protest' | 'skip' }
  | { type: 'hammer' | 'kiln' }
  | { type: 'difficulty'; value: Difficulty }
  | { type: 'party' | 'mail' | 'decide' | 'irl' | 'type' | 'ink'; value: string }
  | { type: 'cell' | 'fire' | 'priority'; value: number }
  | { type: 'vote'; value: Bill }
  | { type: 'perk'; value: keyof typeof perks }
  | { type: 'trial'; value: 'guilty' | 'innocent' | 'alibi' }

// Only district-local state changes when the host simulates the second
// battlefield. The party shares supplies, score and upgrades. Each front has its own countdown.
function battlefield(sector: number) {
  return {
    sector,
    travel: 0,
    fightSeconds: 0,
    earlyScrap: 0,
    resolved: false,
    remaining: 0,
    walls: homes.map(() => 4),
    salvaged: [] as number[],
    enemies: [] as Enemy[],
    shots: [] as Shot[],
    pairs: [] as { pair: number; time: number; x: number; z: number }[],
    guard: -1,
    bell: -1,
    answered: false,
    flash: 0,
    fixed: -1,
    priority: -1,
    stun: 0,
    pulled: 0,
    incident: freshIncident(),
    pickups: [] as { x: number; z: number; kind: string }[],
    bags: [] as Point[],
    saved: 0,
  }
}
type Battlefield = ReturnType<typeof battlefield>
type Supplies = Pick<Battlefield, 'sector' | 'pickups' | 'bags' | 'saved'>
type Stop = Supplies &
  Pick<Battlefield, 'incident' | 'bell'> & {
    assignments: { id: string; house: number }[]
  }
const localKeys = Object.keys(battlefield(0)) as (keyof Battlefield)[]
function capture(g: Game): Battlefield {
  return Object.fromEntries(localKeys.map((k) => [k, g[k]])) as Battlefield
}
function switchFront(g: Game) {
  const other = g.other!
  g.other = capture(g)
  moveDefence(g, other.sector)
  Object.assign(g, other)
}
function destination(g: Game, p: Player) {
  const other = g.other
  if (!other || other.resolved) return g.sector
  if (g.resolved) return other.sector
  // Stay on the assigned route when both defenders start on the same island.
  const assigned = p.destination === other.sector ? other : g
  if (assigned.travel) return assigned.sector
  const pos = absolute(g, p),
    s = sectors[other.sector]
  if (inSector(p)) return g.sector
  if (inSector({ x: pos.x - s.x, z: pos.z - s.z })) return other.sector
  return assigned.sector
}
// Render in the local defender's coordinate system without mutating the
// authoritative simulation or the other player's camera.
export function perspective(g: Game, id: string): Game {
  const p = g.players.find((p) => p.id === id)
  if (!p || !g.other || g.cutaway || g.phase !== 'night' || destination(g, p) === g.sector) return g
  const a = sectors[g.sector],
    b = sectors[g.other.sector]
  return {
    ...g,
    ...g.other,
    other: capture(g),
    players: g.players.map((v) => ({ ...v, x: v.x + a.x - b.x, z: v.z + a.z - b.z })),
  }
}

// The simulation rebases player coordinates in place when the front moves.
// Keep the HUD's positions in the same coordinate system as its sector until
// React commits the next frame, without copying the entire horde on each tick.
export function hudFrame(g: Game): Game {
  return { ...g, players: g.players.map((p) => ({ ...p })) }
}

export function game(players: Player[], difficulty: Difficulty = 'relaxed') {
  return {
    ...campaignExtras(),
    stops: [] as Stop[],
    sector: 0,
    other: null as Battlefield | null,
    resolved: false,
    goal: 3,
    completed: 0,
    travel: 0,
    earlyScrap: 0,
    loot: [] as ReturnType<typeof supplies>,
    city: newCity(),
    outreach: -1,
    disaster: '',
    result: sectors.length,
    flips: [] as number[],
    renewal: false,
    lawLimit: 1,
    enacted: [] as Bill[],
    cutaway: 0,
    introduced: false,
    players,
    mandateTie: '' as Bill | '',
    decree: false,
    skip: false,
    protest: false,
    discontent: 0,
    district: -1,
    pledgeMet: false,
    office: -1,
    hammer: false,
    kiln: 0,
    refund: false,
    salvaged: [] as number[],
    pairs: [] as { pair: number; time: number; x: number; z: number }[],
    lastAssist: '',
    lastAction: '',
    assistTime: 0,
    cheer: '',
    cheerTime: 0,
    difficulty,
    phase: 'lobby' as Phase,
    time: 0,
    night: 1,
    nextSector: 0,
    attacked: [] as number[],
    fightSeconds: 0,
    remaining: 0,

    wave: 0,
    repairs: 0,
    faxed: false,
    alibi: false,
    cleared: false,
    bell: -1,
    answered: false,
    priority: -1,
    leaf: false,
    pulled: 0,
    party: 'The Bovril Party',
    total: 0,
    tonight: 0,
    scrap: 0,
    tickets: 0,
    kits: 1,
    orders: 0,
    service: 0,
    fixed: -1,
    flash: 0,
    prize: -1,
    spin: 0,
    shotsLeft: 0,
    fired: [] as number[],
    missiles: 0,
    targetDelay: 0,
    ink: newInk(),
    streak: 0,
    rush: false,
    challenge: false,
    mandate: false,
    policies: [] as Bill[],
    offers: [] as Bill[],
    passed: '' as Bill | '',
    guard: -1,
    stun: 0,

    serial: 0,
    letter: Math.floor(Math.random() * letters.length),
    guilty: false,
    enemies: [] as Enemy[],
    shots: [] as Shot[],
    walls: homes.map(() => 4),
    board: Array<number>(9).fill(0),
    draws: 0,
    turn: 0,
    mayor: '',
    war: false,

    crash: false,
    saved: 0,
    bags: [
      { x: -9, z: -9 },
      { x: 9, z: -9 },
      { x: 9, z: 9 },
    ],
    pickups: [
      { x: -7, z: 0, kind: 'ball' },
      { x: 7, z: 0, kind: 'bang' },
    ],
  }
}
export type Game = ReturnType<typeof game>
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]
const won = (board: number[], mark: number) => lines.some((row) => row.every((i) => board[i] === mark))
const phase = (g: Game, next: Phase, time = 0) => {
  g.phase = next
  g.time = time
}

function grant(g: Game, i: number) {
  if (g.mandateTie) {
    if (!i) {
      passLaw(g, g.mandateTie)
      g.enacted.push(g.mandateTie)
    }
    g.mandateTie = ''
    ballot(g)
    return
  }
  g.mandate = i === 0
  if (g.mandate) {
    g.scrap += 3
    g.kits++
  }
  phase(g, 'workshop')
}
function mark(g: Game, cell: number) {
  if (!Number.isInteger(cell) || cell < 0 || cell > 8 || g.board[cell]) return
  g.board[cell] = g.turn + 1
  if (won(g.board, g.turn + 1)) return grant(g, g.turn)
  if (!g.board.includes(0)) {
    g.board.fill(0)
    g.draws++
    if (g.draws === 10) return phase(g, 'decide', 20)
  }
  g.turn = 1 - g.turn
  g.time = 15
}
function autoCell(g: Game) {
  const free = [4, 0, 8, 2, 6, 1, 3, 5, 7].filter((i) => !g.board[i])
  for (const m of [g.turn + 1, 2 - g.turn]) {
    const i = free.find((cell) =>
      won(
        g.board.map((v, j) => (j === cell ? m : v)),
        m,
      ),
    )
    if (i !== undefined) return i
  }
  return free[0]
}

export function waveSize(day: number, count: number) {
  const base = attacksPerDay(day) * Math.min(100, 60 + 3 * (day - 1))
  return Math.round(base * (1 + 0.32 * (count - 1)) * (day % 7 === 0 ? 0.5 : 1))
}
const server = (g: Game) => g.players.some((p) => p.perk === 'server')
function ministry(g: Game) {
  const votes = ministries.map((_, i) => g.players.filter((v) => v.minister === i).length)
  return votes.indexOf(Math.max(...votes))
}
export const serviceTime = (g: Game) =>
  Math.max(
    2,
    (server(g) ? 5 : 8) -
      (g.policies.includes('dialup') ? 2 : 0) -
      Number(g.school) -
      Number((g.phase === 'workshop' ? ministry(g) : g.office) === 0),
  )
// Both the HUD and the host use this range. A delayed tap must never spend
// a kit on a different house when the player crosses a bridge.
export function repairOptions(g: Game, p: Point) {
  const pos = absolute(g, p)
  const sector = districtAt(pos.x, pos.z)
  const district = sectors[sector]
  const houses: number[] = []
  if (district) {
    const local = { x: pos.x - district.x, z: pos.z - district.z }
    const walls = wallsAt(g, sector)
    district.homes.forEach((h, i) => {
      if (walls[i] < 4 && distance(h, local) <= 3.15) houses.push(i)
    })
    houses.sort((a, b) => distance(district.homes[a], local) - distance(district.homes[b], local))
  }
  return { sector, houses }
}
const weakest = (g: Game) => g.walls.indexOf(Math.min(...g.walls))
const dunkTime = (g: Game) => (g.policies.includes('glaze') ? 18 : 12) + (g.champion ? 6 : 0)
function night(g: Game) {
  const event = eventFor(g.night)
  g.disaster = ''
  g.attacked = []
  g.completed = 0
  g.goal = Math.min(attacksPerDay(g.night), sectors.filter((_, i) => wallsAt(g, i).some(Boolean)).length)
  g.pledgeMet = false
  for (const district of g.city) district.rounds = 0
  drawIncident(g)
  g.cutaway = 0
  g.introduced = false
  g.discount = false
  g.pairs = []
  g.cheerTime = 0
  g.assistTime = 0
  g.office = g.night === 1 ? -1 : ministry(g)
  if (g.orders) g.service = Math.min(g.service, serviceTime(g))
  phase(g, 'night')
  g.cleared = g.alibi && g.players.some((v) => v.verdict === 'alibi')
  g.alibi = false
  g.leaf = false
  g.pulled = 0
  g.bell = event === 5 || g.war ? ((g.serial + 1) * 5) % homes.length : -1
  g.answered = false
  g.guilty = g.players.filter((p) => p.verdict === 'guilty').length > g.players.length / 2
  g.wave = Math.round((waveSize(g.night, g.players.length) * g.goal) / attacksPerDay(g.night))
  g.tonight = 0
  g.stun = g.flash = g.targetDelay = 0
  g.crash = false
  const start = game([])
  g.bags = start.bags
  g.saved = 0
  g.pickups = start.pickups.filter((item) => item.kind === 'ball' || g.night % 3 === 1)
  if (event === 2 && !g.policies.includes('ark')) g.pickups.push({ kind: 'leaf', x: 0, z: 10 })
  g.loot = supplies(g.night, g.sector)
  g.players.forEach((p, i) => {
    if (g.night === 1) {
      p.x = (i % 2 ? 1 : -1) * 0.85
      p.z = i > 1 ? -1 : 0
    }
    p.shoes = false
    p.bovrilShots = g.outreach >= 0 ? 3 : 0
    p.boost = g.rush ? 18 : p.mail === 'report' ? 10 : 0
    grantGoat(p, event === 7 || p.bonus === 'luck' ? dunkTime(g) : 0)
    p.dash = p.bomb = p.toss = 0
    p.repairing = false
    p.checked = false
    p.combo = p.comboTime = p.perfect = 0
    p.mail = p.verdict = ''
  })
  prepareAttack(g)
}

function prepareAttack(g: Game) {
  const count = (n: number) => Math.floor((g.wave * (n + 1)) / g.goal) - Math.floor((g.wave * n) / g.goal)
  const first = g.attacked.length
  g.remaining = count(first)
  g.attacked.push(g.sector)
  g.resolved = false
  g.fightSeconds = 0
  g.earlyScrap = 0
  g.guard = g.policies.includes('doorstep') ? weakest(g) : -1
  g.other = null
  if (g.players.length > 1 && g.attacked.length < g.goal) {
    const i = randomSector(g, g.attacked)
    if (i >= 0) {
      g.other = {
        ...battlefield(i),
        walls: g.city[i].walls,
        salvaged: g.city[i].salvaged,
        remaining: count(first + 1),
      }
      if (g.policies.includes('doorstep')) g.other.guard = g.other.walls.indexOf(Math.min(...g.other.walls))
      g.attacked.push(i)
    }
  }
  for (const front of g.other ? [g, g.other] : [g]) front.pickups.push({ kind: 'van', x: 0, z: -7 })
  g.loot = g.loot.filter((v) => !g.attacked.includes(v.sector))
  for (const [i, p] of g.players.entries()) p.destination = g.other && i % 2 ? g.other.sector : g.sector
  // Allow the full slower route even if teammates swap assignments.
  const routes = g.players.flatMap((p) =>
    [g.sector, ...(g.other ? [g.other.sector] : [])].map((i) => route(g, p, i).length),
  )
  g.travel = Math.ceil(Math.max(0, ...routes) / 10) + 5 + (g.night % 7 === 0 ? 8 : 0)
  if (g.other) g.other.travel = g.travel
  for (const pin of g.incident.pins) {
    if (pin.house !== undefined) Object.assign(pin, sectors[g.sector].homes[pin.house])
  }
}
function resolveDistrict(g: Game) {
  if (g.resolved || (g.enemies.length && g.walls.some(Boolean))) return
  g.resolved = true
  // A delayed event hasn't been shown yet. Keep it scheduled for the next fight.
  const incident = g.incident.delay > 0 ? freshIncident() : g.incident
  if (incident === g.incident) g.incident = freshIncident()
  const stop: Stop = {
    sector: g.sector,
    pickups: g.pickups,
    bags: g.bags,
    saved: g.saved,
    incident,
    bell: g.answered ? -1 : g.bell,
    assignments: [],
  }
  g.stops.push(stop)
  g.pickups = []
  g.bags = []
  g.saved = 0
  g.completed++
  g.enemies = []
  g.shots = []
  const first = g.attacked[0] === g.sector,
    pledged = g.district >= 0
  const saved = g.walls.filter(Boolean).length,
    ruins = g.walls.length - saved
  if (first) {
    g.pledgeMet = g.district >= 0 && g.walls.slice(4 * g.district, 4 * g.district + 4).every(Boolean)
    for (const p of g.players) {
      if (g.walls[p.pin]) {
        if (p.checked) g.scrap += 2
        else stop.assignments.push({ id: p.id, house: p.pin })
      }
      p.pin = -1
    }
    g.district = -1
  }
  swing(g, Math.min(8, ruins) + (first ? (g.pledgeMet ? -6 : pledged ? 6 : 0) : 0), ruins >= 4 ? 2 : 0)
  if (saved >= 10) g.kits++
  cheer(g, sectors[g.sector].name + (saved ? ' cleared · ' + saved + '/12 homes standing' : ' fell · Republican'))
}
function advanceFront(g: Game) {
  if (!g.resolved || (g.other && !g.other.resolved)) return
  g.other = null
  const next = g.attacked.length < g.goal ? randomSector(g, g.attacked) : -1
  if (next < 0) return dawn(g)
  g.pairs = []
  g.flash = g.pulled = g.stun = 0
  g.bell = -1
  moveDefence(g, next)
  prepareAttack(g)
}
function dawn(g: Game) {
  g.shots = []
  g.enemies = []
  g.guard = -1

  // Dawn-only promises settle before the vote. Physical errands remain on the street.
  for (const stop of g.stops) {
    if (['echo', 'shelter', 'eco', 'contract', 'inbox'].includes(stop.incident.key)) {
      settle(g, stop)
    }
  }
  election(g)
  if (sectors.length - g.result >= majority) return phase(g, 'over')
  g.nextSector = randomSector(g, g.attacked.slice(g.players.length > 1 && g.attacked.length % 2 === 0 ? -2 : -1))
  g.outreach = -1
  if (g.pledgeMet) g.discontent = Math.max(0, g.discontent - 1)
  g.district = -1
  g.kits += g.kiln
  g.kiln = 0
  g.scrap += Math.max(0, 2 - g.discontent) + Number(g.office === 2) * 2
  if (g.walls.every((w) => w === 4) && g.repairs > 0) {
    if (!g.orders) g.service = serviceTime(g)
    g.orders++
    g.faxed = true
  } else g.faxed = false
  g.repairs = 0
  g.players.forEach((p) => {
    p.vote = ''
    p.typed = ''
  })
  g.offers = []
  g.lawLimit = lawAllowance(g.result)
  g.enacted = []
  g.passed = ''
  g.mandateTie = ''
  g.challenge = g.mandate = g.rush = g.war = false
  g.prize = -1
  g.streak = 0
  g.shotsLeft = 3 + Number(g.policies.includes('byod')) * 2
  g.renewal = false
  if (g.skip) {
    g.skip = false
    g.offers = []
    phase(g, 'workshop')
    return
  }
  ballot(g)
}
export const lawAllowance = (result: number) => (result === sectors.length ? 4 : result >= 15 ? 2 : 1)
const bovrilBills: Bill[] = ['concentrate', 'teaBreak', 'masonry']
export const offensive: Bill[] = [
  'concentrate',
  'crater',
  'trebuchet',
  'double',
  'fast',
  'pierce',
  'daze',
  'regress',
  'blue',
]
function ballot(g: Game) {
  if (g.enacted.length >= g.lawLimit) {
    phase(g, 'workshop')
    return
  }
  for (const p of g.players) p.vote = ''
  const pool = (Object.keys(bills) as Bill[]).filter((b) => !g.policies.includes(b))
  g.renewal = !pool.length
  if (g.renewal) {
    // Full statute book. Continue awarding the seats as appropriations.
    g.offers = (['design', 'light', 'byod', 'fast', 'shorts', 'chicken'] as Bill[])
      .filter((b) => !g.enacted.includes(b))
      .slice(0, g.pledgeMet ? 4 : 3)
  } else {
    const weapons = offensive.filter((b) => pool.includes(b))
    g.offers = []
    if (weapons.length) g.offers.push(...pool.splice(pool.indexOf(weapons[roll(weapons.length)]), 1))
    // Reserve one seat on the first ballot for the Ministry of Bovril.
    if (!g.enacted.length && !g.offers.some((b) => bovrilBills.includes(b))) {
      const available = bovrilBills.filter((b) => pool.includes(b))
      if (available.length) g.offers.push(...pool.splice(pool.indexOf(available[roll(available.length)]), 1))
    }
    while (pool.length && g.offers.length < (g.pledgeMet ? 4 : 3))
      g.offers.push(...pool.splice(roll(pool.length), 1))
  }
  phase(g, 'vote', g.players.length > 1 ? 30 : 0)
}
function legislate(g: Game) {
  const votes = (b: Bill) => g.players.filter((p) => p.vote === b).length
  const most = Math.max(...g.offers.map(votes))
  const leaders = g.offers.filter((b) => votes(b) === most)
  g.passed = leaders[roll(leaders.length)]
  passLaw(g, g.passed)
  g.enacted.push(g.passed)
  if (g.renewal) g.kits++
  if (!g.renewal && g.passed === 'byod') g.shotsLeft += 2
  if (most > 0 && leaders.length > 1) {
    g.mandateTie = leaders.find((b) => b !== g.passed)!
    g.board.fill(0)
    g.turn = g.draws = 0
    phase(g, 'grid', 15)
    return
  }
  ballot(g)
}
export const tradeCost = (g: Game) => (g.discount ? 1 : 2) + g.discontent
export const repairCost = (g: Game) => 4 + g.discontent
export const extraBill = (g: Game) => g.offers.find((b) => !g.policies.includes(b))
function workshop(g: Game, a: Action, host: boolean) {
  if (
    (g.offline === 'Slots' && (a.type === 'spin' || a.type === 'trade')) ||
    (g.offline === 'Missiles' && a.type === 'fire') ||
    (g.offline === 'Repairs' && a.type === 'order')
  )
    return
  if (host && (a.type === 'outreach' || a.type === 'rebuild') && Number.isInteger(a.value) && g.city[a.value]) {
    const s = g.city[a.value]
    if (a.type === 'outreach' && g.outreach < 0 && s.anger > -20) {
      g.outreach = a.value
      s.anger = Math.max(-20, s.anger - 10)
    }
    if (a.type === 'rebuild' && g.scrap >= repairCost(g) && g.offline !== 'Repairs') {
      const walls = wallsAt(g, a.value)
      const worst = Math.min(...walls)
      if (worst < 4) {
        walls[walls.indexOf(worst)] = 4
        g.scrap -= repairCost(g)
      }
    }
    return
  }
  if (a.type === 'kiln' && g.scrap >= 3) {
    g.scrap -= 3
    g.kiln++
  }
  if (a.type === 'hammer' && !g.hammer && g.scrap >= 6) {
    g.scrap -= 6
    g.hammer = true
  }
  if (host && a.type === 'pledge' && Number.isInteger(a.value) && a.value >= 0 && a.value < 3)
    g.district = g.district === a.value ? -1 : a.value
  const extra = extraBill(g)
  if (host && a.type === 'decree' && !g.decree && extra && ['protest', 'skip'].includes(a.value)) {
    g.decree = true
    passLaw(g, extra)
    g.discontent++
    swing(g, 6, 2)
    g.skip = a.value === 'skip'
    g.protest = !g.skip
  }
  if (a.type === 'trade' && g.scrap >= tradeCost(g)) {
    g.scrap -= tradeCost(g)
    g.tickets += 50
  }
  if (a.type === 'order' && g.scrap >= repairCost(g)) {
    g.scrap -= repairCost(g)
    if (!g.orders) g.service = serviceTime(g)
    g.orders++
  }
  if (a.type === 'spin' && g.tickets >= 50 && !g.spin) {
    g.tickets -= 50
    g.spin = 1
  }
  if (
    a.type === 'fire' &&
    g.shotsLeft > 0 &&
    Number.isInteger(a.value) &&
    fleet[a.value] &&
    !g.fired.includes(a.value)
  ) {
    g.shotsLeft--
    g.fired.push(a.value)
    if (fleet[a.value] === 'X') g.missiles += 3
    if (![...fleet].some((c, i) => c === 'X' && !g.fired.includes(i))) {
      g.kits += 3
      g.fired = []
    }
  }
  if (a.type === 'ink' && !g.rush && typeof a.value === 'string') {
    g.streak = a.value.trim().toLowerCase() === inks[g.ink.ink].toLowerCase() ? g.streak + 1 : 0
    g.rush = g.streak >= 3
    g.ink = newInk()
  }
  if (!host || g.spin) return
  if (a.type === 'challenge' && !g.challenge) {
    g.challenge = true
    g.draws = g.turn = 0
    g.board.fill(0)
    phase(g, 'grid', 15)
  }
  if (a.type === 'war' && eventFor(g.night + 1) !== 5) g.war = !g.war
  if (a.type === 'ready') {
    g.night++
    moveDefence(g, g.nextSector)
    if (eventFor(g.night) === 1) phase(g, 'trial', 20)
    else if (eventFor(g.night) === 6) {
      g.letter = roll(letters.length)
      phase(g, 'mail', 18)
    } else night(g)
  }
}
export function act(g: Game, id: string, a: Action) {
  const p = g.players.find((v) => v.id === id)
  if (!p || !a) return
  const host = p === g.players[0]
  if (p.blocked && g.phase !== 'over') {
    if (a.type === 'dismiss') p.blocked = false
    return
  }
  if (g.cutaway > 0) {
    if (host && a.type === 'skipScene') g.cutaway = 0
    return
  }
  if (g.phase === 'lobby' || g.phase === 'workshop') {
    if (a.type === 'device' && Number.isInteger(a.value) && devices[a.value]) p.device = a.value
    if (a.type === 'minister' && Number.isInteger(a.value) && ministries[a.value]) p.minister = a.value
    if (a.type === 'pin' && Number.isInteger(a.value) && homes[a.value]) p.pin = p.pin === a.value ? -1 : a.value
  }
  switch (g.phase) {
    case 'lobby':
      if (host && a.type === 'difficulty' && (a.value === 'relaxed' || a.value === 'classic'))
        g.difficulty = a.value
      if (host && a.type === 'party' && typeof a.value === 'string' && a.value.trim())
        g.party = a.value.trim().slice(0, 28)
      if (a.type === 'perk' && Object.prototype.hasOwnProperty.call(perks, a.value)) p.perk = a.value
      if (host && a.type === 'start') {
        g.mayor = id
        phase(g, 'mail', 18)
      }
      break
    case 'mail':
      if (a.type === 'mail' && !p.mail && ['report', 'pay'].includes(a.value)) {
        p.mail = a.value
        if (a.value === 'pay') {
          p.infected = 5 + roll(14)
          g.scrap += 3
        }
        if (g.players.every((v) => v.mail)) night(g)
      }
      break
    case 'trial':
      if (a.type === 'trial' && (['guilty', 'innocent'].includes(a.value) || (g.alibi && a.value === 'alibi'))) {
        p.verdict = a.value
        if (g.players.every((v) => v.verdict)) night(g)
      }
      break
    case 'vote':
      if (a.type === 'vote' && g.offers.includes(a.value)) {
        p.vote = a.value
        if (g.players.every((v) => v.vote)) legislate(g)
      }
      break
    case 'workshop':
      workshop(g, a, host)
      break
    case 'grid':
      if (a.type === 'cell' && !g.turn) mark(g, a.value)
      break
    case 'decide':
      if (a.type === 'decide' && a.value === 'race') phase(g, 'race', 45)
      if (a.type === 'decide' && a.value === 'irl') phase(g, 'irl', 60)
      break
    case 'irl':
      if (a.type === 'irl') {
        if (a.value === 'race') phase(g, 'race', 45)
        else if (a.value === 'win' || a.value === 'lose') grant(g, Number(a.value === 'lose'))
      }
      break
    case 'race':
      if (
        a.type === 'type' &&
        typeof a.value === 'string' &&
        raceText.startsWith(a.value) &&
        a.value.length <= p.typed.length + 1
      ) {
        p.typed = a.value
        if (p.typed === raceText) grant(g, 0)
      }
      break
    case 'night':
      if (a.type === 'repair') {
        const { sector, houses } = repairOptions(g, p)
        if (sector === a.sector && houses.includes(a.house)) repairHouse(g, p, sector, a.house)
        break
      }
      if (a.type === 'event') {
        const stop = clearedDistrict(g, p)
        if (stop) visit(g, stop, p, () => eventAction(g, p, a.value, sectors[stop.sector].homes))
        else if (!g.travel) eventAction(g, p, a.value, sectors[g.sector].homes)
      }
      if (a.type === 'priority' && destination(g, p) !== g.sector) {
        switchFront(g)
        chooseRepair(g, p, a.value)
        switchFront(g)
        break
      }
      if (a.type === 'priority') chooseRepair(g, p, a.value)
      break
    case 'over':
      if (host && a.type === 'replay')
        Object.assign(
          g,
          game(
            g.players.map((v) => person(v.id, v.name)),
            g.difficulty,
          ),
          { party: g.party },
        )
  }
}

function chooseRepair(g: Game, p: Player, index: number) {
  if (g.other && !g.other.resolved && g.other.priority >= 0) return
  if (!g.orders || g.priority >= 0 || !Number.isInteger(index) || !(g.walls[index] < 4)) return
  g.priority = index
  g.service = Math.max(0, g.service - (p.device === 1 ? 4 : 2))
}

function restore(g: Game, i: number, area = g.sector) {
  const front = area === g.sector ? g : g.other?.sector === area ? g.other : null
  const district = front ?? g.city[area]
  const index = district.salvaged.indexOf(i)
  if (index >= 0) district.salvaged.splice(index, 1)
  district.walls[i] = 4
  if (front) {
    front.fixed = i
    front.flash = 1.6
  }
}

function manualRepair(g: Game, p: Player, pressed: boolean) {
  const attempt = pressed && !p.repairing
  p.repairing = pressed
  if (!attempt) return
  const { sector, houses } = repairOptions(g, p)
  if (houses.length) repairHouse(g, p, sector, houses[0])
}

function repairHouse(g: Game, p: Player, area: number, target: number) {
  if (!g.kits) return
  restore(g, target, area)
  if (g.refund) g.refund = false
  else g.kits--
  if (g.policies.includes('teaBreak')) p.bovrilShots++
  assist(g, p.id, 'repair')
  const incident = g.stops.find((s) => s.sector === area)?.incident ?? (area === g.sector ? g.incident : undefined)
  if (incident?.key === 'edit' && !incident.result && incident.delay <= 0) incident.stage |= 1
  if (area !== g.sector) cheer(g, sectors[area].name + ' · House ' + (target + 1) + ' rebuilt!')
  if (g.hammer) {
    const { homes } = sectors[area]
    const walls = wallsAt(g, area)
    homes.forEach((h, i) => {
      if (distance(h, homes[target]) <= 8) walls[i] = Math.min(4, walls[i] + 1)
    })
  }
}
function cheer(g: Game, msg: string) {
  g.cheer = msg
  g.cheerTime = 2
}
function assist(g: Game, id: string, what: string) {
  if (g.assistTime > 0 && g.lastAssist !== id && g.lastAction !== what) {
    g.scrap++
    cheer(g, 'Team assist · +1 scrap')
    g.assistTime = 0
    return
  }
  g.lastAssist = id
  g.lastAction = what
  g.assistTime = 3
}
function score(g: Game, p: Player, enemy: Enemy) {
  const boss = enemy.boss
  if (enemy.pair) {
    const twin = g.pairs.find((v) => v.pair === enemy.pair)
    if (twin && g.fightSeconds - twin.time <= 3) {
      for (let n = 0; n <= 8; n++)
        g.shots.push({
          kind: 'sprout',
          time: 0.05 + n * 0.03,
          x: twin.x + ((enemy.x - twin.x) * n) / 8,
          z: twin.z + ((enemy.z - twin.z) * n) / 8,
          from: { x: twin.x, z: twin.z },
          owner: p.id,
        })
      cheer(g, 'Mirror shockwave!')
    } else g.pairs.push({ pair: enemy.pair, time: g.fightSeconds, x: enemy.x, z: enemy.z })
  }
  if (g.repeated && g.tonight < 3) g.scrap++
  assist(g, p.id, 'defence')
  p.kills++
  g.total++
  g.tonight++
  if (boss) {
    g.kits += 2
    g.scrap += 4
  }
  // Share a salvage budget across the party as horde sizes grow.
  if (g.tonight <= g.wave && g.tonight % Math.ceil(g.wave / 10) === 0) g.scrap++
  if (p.perk === 'shorts' && p.kills % (p.device === 2 ? 5 : 10) === 0) g.tickets += 50
  if (g.total % 40 === 0 && g.policies.includes('shorts')) g.kits++
  if (g.total % 25 === 0 && g.policies.includes('blue')) for (const v of g.players) v.boost = Math.max(v.boost, 5)
}
function nearest<T extends Point>(p: Point, list: T[]) {
  return list.reduce<T | undefined>(
    (best, e) => (!best || distance(e, p) < distance(best, p) ? e : best),
    undefined,
  )
}
export function clearedDistrict(g: Game, p: Point) {
  const pos = absolute(g, p)
  return g.stops.find((s) => s.sector === districtAt(pos.x, pos.z))
}

export function offsetFromFront(g: Game, area: number) {
  const site = sectors[area],
    front = sectors[g.sector]
  return { x: site.x - front.x, z: site.z - front.z }
}

// The shared treasury and player effects stay live. Mission targets, walls
// and movement use the old district's frame, including on a split front.
function inMission(g: Game, stop: Stop, run: () => void) {
  const { incident, walls } = g
  g.incident = stop.incident
  g.walls = wallsAt(g, stop.sector)
  try {
    run()
  } finally {
    g.incident = incident
    g.walls = walls
  }
}
function settle(g: Game, stop: Stop) {
  if (!stop.incident.key) return
  inMission(g, stop, () => endIncident(g))
  stop.incident = freshIncident()
}
function visit(g: Game, stop: Stop, p: Player, run: () => void) {
  const offset = offsetFromFront(g, stop.sector)
  p.x -= offset.x
  p.z -= offset.z
  try {
    inMission(g, stop, run)
  } finally {
    p.x += offset.x
    p.z += offset.z
  }
}

function collect(g: Game, site: Supplies, p: Player, at: Point) {
  site.bags = site.bags.filter((item) => {
    if (distance(item, at) > 1.25) return true
    if (++site.saved === 3) {
      for (let i = 0; i < homes.length; i++) restore(g, i, site.sector)
      cheer(g, 'All bags rescued · ' + sectors[site.sector].name + ' rebuilt')
    }
    return false
  })
  site.pickups = site.pickups.filter((item) => {
    if (distance(item, at) > (item.kind === 'van' ? 2.1 : 1.15)) return true
    if (item.kind === 'van') {
      p.bovrilShots += 3
      const walls = wallsAt(g, site.sector)
      if (g.policies.includes('masonry') && walls.some((w) => w < 4))
        restore(g, walls.indexOf(Math.min(...walls)), site.sector)
      cheer(g, 'Bovril ×3 · 4 KOs in one blast win local support')
    } else if (item.kind === 'leaf') {
      g.leaf = true
      cheer(g, 'Olive leaf collected')
    } else if (item.kind === 'ball') grantGoat(p, dunkTime(g))
    else if (site === g) g.pulled = 1
    else {
      p.storedBang = true
      cheer(g, 'Big Bang saved for your next fight')
    }
    return false
  })
}

function move(g: Game, p: Player, input: Input, dt: number) {
  const homes = sectors[g.sector].homes
  for (const key of ['boost', 'dash', 'dunk', 'toss', 'bomb'] as const)
    if (!g.travel || key === 'dash' || key === 'dunk') p[key] = Math.max(0, p[key] - dt)
  if ((p.bonus === 'rush' || g.policies.includes('chicken')) && p.dash < 1.65) p.dash = Math.max(0, p.dash - dt)
  if (input.follow && !inSector(p)) {
    const { dx, dz } = route(g, p)
    const length = Math.hypot(dx, dz) || 1
    input = { ...input, x: dx / length, z: dz / length }
  }
  const speed = Math.hypot(input.x, input.z)
  p.moving = speed > 0.1
  if (p.moving && p.dash < 1.65) p.angle = Math.atan2(input.x, input.z)
  const dash = input.dash && !p.dash

  p.comboTime -= dt
  p.perfect -= dt
  if (p.comboTime <= 0) p.combo = 0
  if (dash) {
    p.dash = 1.8
    p.combo = 1
    p.comboTime = 5
    const e = g.enemies.find((e) => distance(e, p) < 3.5 && distance(e, homes[e.target]) < 2.6 && !e.stunned)
    if (e && p.perfect <= 0) {
      e.stunned = 2
      p.dash = 0
      p.perfect = 1
      cheer(g, 'Perfect dodge!')
    }
    const ruins = !inSector(p) ? [] : homes.filter((_, i) => !g.walls[i])
    const roof = nearest(p, ruins)
    if (roof && distance(roof, p) < 2.6 && ruins.length > 1) {
      const to = nearest(
        p,
        ruins.filter((v) => v !== roof),
      )!
      p.x = to.x
      p.z = to.z
      p.dash = 1.62
      cheer(g, 'Roof jump!')
    }
  }
  const modifier =
    (p.device === 0 ? 1.1 : 1) *
    (p.perk === 'dinner' ? 1.2 : 1) *
    (!g.travel && active(g) === 'shake' && g.incident.actor === p.id
      ? 0.7
      : active(g) === 'caramel' && g.incident.stage
        ? 1.5
        : 1)
  const running = g.travel > 0 || !inSector(p)
  const step =
    dt * (p.dash > 1.65 ? 31 : Math.min(speed, 1) * (running ? 12 : 8) * modifier * (p.shoes ? 1.35 : 1))
  const area = walk(g, p, Math.sin(p.angle) * step, Math.cos(p.angle) * step)
  if (area < 0) return
  const pos = absolute(g, p)
  const local = places[area]
  const walls = area === sectors.length ? [] : wallsAt(g, area)
  local.homes.forEach((h, i) => {
    const x = pos.x - local.x - h.x,
      z = pos.z - local.z - h.z
    if (walls[i] && Math.abs(x) < 1.55 && Math.abs(z) < 1.55) {
      if (Math.abs(x) > Math.abs(z)) p.x += (Math.sign(x) || 1) * 1.55 - x
      else p.z += (Math.sign(z) || 1) * 1.55 - z
    }
  })
  const stop = g.stops.find((s) => s.sector === area)
  if (stop) {
    if (stop.incident.key) visit(g, stop, p, () => incidentMove(g, p, input, dash, sectors[area].homes))
    const shift = offsetFromFront(g, area)
    const at = { x: p.x - shift.x, z: p.z - shift.z }
    const near = (i: number) => distance(at, sectors[area].homes[i]) <= 2.8
    if (stop.bell >= 0 && near(stop.bell)) {
      stop.bell = -1
      g.kits++
      cheer(g, 'Door answered · +1 kit')
    }
    if (eventFor(g.night + 1) === 1 && near(0)) g.alibi = true
    const task = stop.assignments.findIndex((a) => a.id === p.id && near(a.house))
    if (task >= 0) {
      stop.assignments.splice(task, 1)
      g.scrap += 2
      cheer(g, 'Assignment completed · +2 scrap')
    }
    collect(g, stop, p, at)
  }
  if (!inSector(p)) {
    const index = g.loot.findIndex((item) => distance(item, pos) < 1.85)
    if (index !== -1) {
      const [item] = g.loot.splice(index, 1)
      if (item.kind === 0) g.scrap += 3
      if (item.kind === 1) g.kits++
      if (item.kind === 2) g.tickets += 50
      if (item.kind === 3) p.shoes = true
      if (item.kind === bovril) {
        const district = g.city[item.sector]
        district.anger = Math.max(-20, district.anger - 5)
        p.bovrilShots += 3
        cheer(g, 'Bovril served · 3 wider blasts')
      } else cheer(g, p.name + ' · +' + lootNames[item.kind])
    }
    manualRepair(g, p, input.repair)
    return
  }
  homes.forEach((h, i) => {
    if (!g.walls[i]) {
      if (distance(p, h) < 1.8 && !g.salvaged.includes(i)) {
        g.salvaged.push(i)
        g.scrap++
        cheer(g, 'Salvaged · +1 scrap')
      }
      return
    }
  })
  if (!g.travel) incidentMove(g, p, input, dash, homes)
  if (g.sector === g.attacked[0] && p.pin >= 0 && !p.checked && distance(p, homes[p.pin]) < 2.8) {
    p.checked = true
    cheer(g, 'Assignment reached · protect this roof')
  }
  if (eventFor(g.night + 1) === 1 && distance(p, homes[0]) <= 2.8) g.alibi = true
  if (g.bell >= 0 && !g.answered && distance(p, homes[g.bell]) <= 2.8) {
    g.answered = true
    g.kits++
  }
  manualRepair(g, p, input.repair)
  if (g.travel) return
  const launch = (kind: Shot['kind'], to: Point) => {
    const hot = kind === 'bomb' && p.bovrilShots > 0
    if (hot) p.bovrilShots--
    g.shots.push({
      bovril: hot || undefined,
      from: { x: p.x, z: p.z },
      x: to.x,
      z: to.z,
      owner: p.id,
      time: flight,
      kind,
    })
  }
  if (dash && p.perk === 'sprouts') launch('sprout', p)
  collect(g, g, p, p)
  if (p.storedBang) {
    p.storedBang = false
    g.pulled = 1
  }
  const grab = nearest(
    p,
    g.enemies.filter((e) => !e.boss),
  )
  if (input.throw && !p.toss && grab && distance(p, grab) <= 2.6) {
    g.enemies.splice(g.enemies.indexOf(grab), 1)
    score(g, p, grab)
    if (active(g) === 'edit') g.incident.stage |= 2
    if (p.combo === 1) {
      p.combo = 2
      cheer(g, 'Dash + throw · land a bomb!')
    }
    p.toss = 0.65
    launch('zombie', nearest(p, g.enemies) ?? grab)
  }
  if (input.bomb && !p.bomb) {
    const target = input.aim ?? nearest(p, g.enemies)
    const rules = tuning[g.difficulty]
    const range = p.dunk
      ? 50
      : rules.range * (g.policies.includes('trebuchet') ? 1.5 : 1) * (p.bonus === 'missiles' ? 2 : 1)
    const length = target ? Math.max(1, distance(p, target) / range) : 1
    launch(
      p.dunk ? 'ball' : 'bomb',
      target
        ? {
            x: p.x + (target.x - p.x) / length,
            z: p.z + (target.z - p.z) / length,
          }
        : { x: p.x + 5 * Math.sin(p.angle), z: p.z + 5 * Math.cos(p.angle) },
    )
    p.bomb = p.boost ? 0.14 : rules.cooldown * (g.policies.includes('fast') ? 0.7 : 1)
  }
}

// Each pulse lands on several shores together. Mirrored entries share one
// allocation so pair events neither double the budget nor halve the tempo.
const beaches = [7, 10, 4, 9, 8, 5, 11, 6]
function spawn(g: Game, event: number) {
  const homes = sectors[g.sector].homes
  const mirror = event === 3 || event === 4
  const pulse = g.attacked.indexOf(g.sector)
  const count = g.remaining
  const fronts = mirror ? 3 : 6
  const champion = !pulse && (event === 5 || g.war)
  const first = g.night === 1 ? 0 : g.night % beaches.length
  let left = count
  for (let lane = 0; lane < fronts; lane++) {
    const size = Math.ceil(left / (fronts - lane))
    left -= size
    const leader = champion && lane === 0
    const anchor =
      leader && g.bell >= 0
        ? g.bell
        : (g.echo.shift() ??
          (event === 6 && lane === 0 ? weakest(g) : beaches[(first + 3 * pulse + lane) % beaches.length]))
    if (g.opening.length < 3) g.opening.push(anchor)
    const lead = homes[anchor]
    const horizontal = Math.abs(lead.x) > Math.abs(lead.z)
    const nearby = homes.map((_, i) => i).sort((a, b) => distance(lead, homes[a]) - distance(lead, homes[b]))
    for (let n = 0; n < size && g.remaining; n++) {
      const boss = leader && !n
      const id = ++g.serial
      const target = n % 5 !== 4 ? anchor : nearby[1 + (n % 2)]
      const h = homes[target]
      const offset = ((n % 4) - 1.5) * 1.04
      const depth = edge + Math.floor(n / 4) * 0.95
      const enemy: Enemy = {
        id,
        armour: boss ? 3 : 0,
        hp: boss ? tuning[g.difficulty].bossHP + Math.floor(g.night / 3) : 1 + Math.floor(g.night / 8),
        boss,
        target,
        angle: 0,
        x: horizontal ? Math.sign(lead.x) * depth : lead.x + offset,
        z: horizontal ? lead.z + offset : Math.sign(lead.z) * depth,
      }
      if (boss) {
        g.bell = -1
        if (g.answered) g.stun = 4
      }
      g.enemies.push(enemy)
      g.remaining--
      if (mirror && g.remaining && !boss && n + 1 < size) {
        enemy.pair = id
        const opposite = homes.findIndex((v) => v.x === -h.x && v.z === -h.z)
        g.enemies.push({ ...enemy, id: ++g.serial, target: opposite, x: -enemy.x, z: -enemy.z })
        g.remaining--
        n++
      }
    }
  }
}
function midpoint(g: Game, event: number) {
  if (g.attacked.length >= Math.ceil(g.goal / 2) && !g.crash) {
    g.crash = true
    if (g.policies.includes('light')) g.stun = 4
    if (event === 1 && !g.cleared && g.guilty) {
      swing(g, 5, 1)
      g.disaster = 'Protests'
      for (let i = 0; i < 4; i++)
        g.enemies.push({ id: ++g.serial, x: 0, z: 0, target: i, boss: false, angle: 0, hp: 1 })
    } else if (event === 1 && !g.cleared) {
      swing(g, 14, 4)
      g.disaster = 'Wall Street crash'
      if (!server(g)) g.walls = g.walls.map((w) => Math.max(0, w - 1))
    }
    if (event === 2 && !g.leaf && !g.policies.includes('ark')) {
      swing(g, 9, 2)
      g.disaster = 'Flood'
      g.walls = g.walls.map((w, i) => (i < 4 ? w : Math.max(0, w - 1)))
    }
    if (g.disaster) cheer(g, g.disaster + ' · Support falling')
  }
}
function combat(g: Game, inputs: Map<string, Input>, dt: number, assigned: number[], primary: boolean) {
  const homes = sectors[g.sector].homes
  const rules = tuning[g.difficulty]
  const event = eventFor(g.night)
  if (primary && !g.resolved) incidentTick(g, homes, dt)
  if (g.resolved) return
  g.fightSeconds += dt
  g.flash = Math.max(0, g.flash - dt)
  g.stun = Math.max(0, g.stun - dt)
  g.salvaged = g.salvaged.filter((i) => !g.walls[i])
  if (g.fightSeconds >= 15) g.guard = -1
  const dispatch = primary
    ? !g.resolved && (!g.other || g.other.resolved || g.other.priority < 0)
    : g.other?.resolved || g.other?.travel || g.priority >= 0
  if (g.orders && dispatch && !servicePaused(g)) {
    g.service = Math.max(0, g.service - dt)
    const i = g.walls[g.priority] < 4 ? g.priority : weakest(g)
    if (!g.service && g.walls[i] < 4) {
      assist(g, 'Gerrard', 'repair')
      g.repairs++
      restore(g, i)
      g.priority = -1
      g.orders--
      g.service = g.orders ? serviceTime(g) : 0
    }
  }
  g.players.forEach((p, i) => {
    if (assigned[i] !== g.sector) return
    if (p.infected > 0) {
      p.infected -= dt
      if (p.infected <= 0) {
        if (g.policies.includes('linux')) g.tickets += 50
        else p.blocked = true
      }
    }
    if (!p.blocked) move(g, p, inputs.get(p.id) ?? idle(), dt)
    else p.moving = false
  })
  if (g.pulled > 0) {
    g.pulled -= dt
    for (const e of g.enemies) {
      e.x *= Math.exp(-2 * dt)
      e.z *= Math.exp(-2 * dt)
    }
    if (g.pulled <= 0)
      for (const [i, radius] of [2, 6, 50].entries())
        g.shots.push({
          kind: 'bang',
          radius,
          x: 0,
          z: 0,
          owner: g.players[0].id,
          time: 0.01 + i * 0.28,
          from: { x: 0, z: 0 },
        })
  }
  if (!(active(g) === 'modem' && g.incident.stage) && g.missiles && g.targetDelay <= 0 && g.enemies.length) {
    const target = g.enemies[0]
    g.shots.push({
      kind: 'chain',
      from: { x: 0, z: 0 },
      owner: g.players[0].id,
      x: target.x,
      z: target.z,
      time: flight,
    })
    g.missiles--
    g.targetDelay = 2
  }
  for (const shot of [...g.shots]) {
    const previous = shot.time
    shot.time -= dt
    if (previous <= 0 || shot.time > 0) continue
    const owner = g.players.find((p) => p.id === shot.owner) ?? g.players[0]
    const radius =
      shot.radius ??
      {
        bomb:
          (g.policies.includes('crater') ? 3.3 : 2.35) *
          (shot.bovril ? (g.policies.includes('concentrate') ? 2 : 1.5) : 1),
        ball: 3.4,
        zombie: 4,
        bang: 50,
        sprout: 3,
        chain: 2.8,
      }[shot.kind]
    const before = owner.kills
    let hits = 0
    g.enemies = g.enemies.filter((e) => {
      if (distance(e, shot) > radius) return true
      if (e.tag === 'Tiny' && shot.kind !== 'zombie') return true
      hits++
      if (shot.kind === 'bomb' && g.policies.includes('daze')) e.stunned = 1
      if (e.armour) {
        if (shot.kind === 'zombie') e.armour = 0
        else {
          e.armour = Math.max(0, e.armour - (shot.kind === 'bomb' && g.policies.includes('pierce') ? 2 : 1))
          return true
        }
      }
      e.hp -=
        shot.kind === 'bomb'
          ? (g.office === 1 ? 1.5 : 1) + Number(g.policies.includes('double'))
          : shot.kind === 'ball' && active(g) === 'crowd'
            ? 3 + g.incident.stage
            : 3
      if (e.hp <= 0) {
        score(g, owner, e)
        if (
          (owner.perk === 'cause' && shot.kind === 'bomb') ||
          (g.policies.includes('regress') && shot.kind === 'zombie') ||
          shot.kind === 'chain'
        ) {
          g.shots.push({ kind: 'chain', from: { x: e.x, z: e.z }, x: e.x, z: e.z, time: 0.17, owner: owner.id })
        }
      }
      return e.hp > 0
    })
    onImpact(g, owner, shot.kind, hits, distance(shot.from, shot))
    if (shot.kind === 'zombie' && hits >= 3) {
      g.kits++
      cheer(g, 'Strike! · +1 kit')
    }
    if (shot.kind === 'bomb' && hits && owner.combo === 2 && owner.comboTime > 0) {
      owner.combo = 0
      g.scrap += 3
      cheer(g, 'Style combo · +3 scrap')
    }
    const district = g.city[g.sector]
    if (shot.bovril && owner.kills - before >= 4 && district.rounds < 3 && district.anger > -20) {
      district.rounds++
      const gain = Math.min(2, district.anger + 20)
      district.anger -= gain
      cheer(g, 'Bovril round ' + district.rounds + '/3 · +' + gain + ' local support')
    }
    if (shot.kind === 'ball' && owner.kills > before) {
      if (homes.some((h) => distance(shot, h) < 3)) {
        const bounce = nearest(shot, g.enemies)
        if (bounce)
          g.shots.push({
            kind: 'chain',
            from: { x: shot.x, z: shot.z },
            x: bounce.x,
            z: bounce.z,
            time: flight,
            owner: owner.id,
          })
      }
      if (owner.dash > 1.35) owner.dash = 0
      owner.threes++
      if (g.policies.includes('glaze')) g.scrap++
      if (owner.threes % 3 === 0) owner.boost = Math.max(8, owner.boost)
    }
  }
  g.shots = g.shots.filter((s) => s.time > -0.34)
  if (g.stun || g.pulled > 0) return
  for (const enemy of g.enemies) {
    if (enemy.stunned) {
      enemy.stunned = Math.max(0, enemy.stunned - dt)
      continue
    }
    if (!g.walls[enemy.target]) {
      const next = nearest(
        enemy,
        homes.filter((_, i) => g.walls[i] > 0),
      )
      if (!next) break
      enemy.target = homes.indexOf(next)
    }
    const candidate = lure(g, enemy, homes)
    const bait = candidate && inSector(candidate) ? candidate : undefined
    const h = bait ?? homes[enemy.target]
    enemy.angle = Math.atan2(h.x - enemy.x, h.z - enemy.z)
    if (distance(enemy, h) > 1.68) {
      const step =
        dt *
        pace(g, enemy) *
        (enemy.boss
          ? 1.15
          : rules.speed * (event === 4 ? 1.45 : event === 2 && g.policies.includes('ark') && g.crash ? 0.5 : 1))
      enemy.x += Math.sin(enemy.angle) * step
      enemy.z += Math.cos(enemy.angle) * step
    } else if ((!bait || homes.includes(bait)) && enemy.target !== g.guard) {
      const t = g.incident
      const hit = bait ? homes.indexOf(bait) : enemy.target
      const index = active(g) === 'swap' && t.used && hit === t.house && g.walls[t.other] > 0 ? t.other : hit
      g.walls[index] = Math.max(
        0,
        g.walls[index] -
          dt *
            (g.armoury ? 0.85 : 1) *
            (enemy.boss ? 0.42 : rules.damage) *
            (g.policies.includes('design') ? 0.8 : 1),
      )
    }
  }
}
function tickFront(g: Game, inputs: Map<string, Input>, dt: number, assigned: number[], primary: boolean) {
  if (g.resolved) return
  if (!g.travel) {
    combat(g, inputs, dt, assigned, primary)
    resolveDistrict(g)
    return
  }

  let arrived = false
  g.players.forEach((p, i) => {
    if (assigned[i] !== g.sector || p.blocked) return
    move(g, p, inputs.get(p.id) ?? idle(), dt)
    if (inSector(p)) arrived = true
  })
  g.travel = Math.max(0, g.travel - dt)
  if (!arrived && g.travel > 0) return

  // Award the displayed seconds once per front, even on a simultaneous arrival.
  g.earlyScrap = Math.ceil(g.travel)
  g.scrap += g.earlyScrap
  g.travel = 0
  const event = eventFor(g.night)
  for (const stop of g.stops) settle(g, stop)
  g.stops = []
  spawn(g, event)
  if (primary) midpoint(g, event)
  if (g.protest) {
    for (let k = 0; k < 3; k++)
      g.enemies.push({ id: ++g.serial, x: 0, z: 0, hp: 1, angle: 0, boss: false, target: k })
    g.protest = false
  }
}

export function tick(g: Game, inputs: Map<string, Input>, dt: number) {
  if (g.players.length === 1 && g.players[0].blocked && g.phase !== 'over') return
  // The host holds the simulation at the instant before a surprise starts.
  // All players see the same story, even on a slow device.
  if (
    g.phase === 'night' &&
    !g.travel &&
    !g.resolved &&
    g.incident.key &&
    !g.introduced &&
    g.incident.delay <= dt
  ) {
    g.introduced = true
    g.cutaway = cutawaySeconds
  }
  if (g.cutaway > 0) {
    g.cutaway = Math.max(0, g.cutaway - dt)
    return
  }
  g.time = Math.max(0, g.time - dt)
  switch (g.phase) {
    case 'mail':
    case 'trial':
      if (!g.time) night(g)
      break
    case 'night': {
      for (const stop of g.stops) {
        if (stop.incident.key) inMission(g, stop, () => incidentTick(g, sectors[stop.sector].homes, dt, true))
      }
      const assigned = g.players.map((p) => destination(g, p))
      g.cheerTime -= dt
      g.assistTime -= dt
      if (!g.travel || g.other?.travel === 0) g.targetDelay -= dt
      tickFront(g, inputs, dt, assigned, true)
      if (g.other) {
        switchFront(g)
        tickFront(g, inputs, dt, assigned, false)
        switchFront(g)
      }
      advanceFront(g)
      break
    }
    case 'vote':
      if ((g.players.length > 1 && !g.time) || g.players.every((p) => p.vote)) legislate(g)
      break
    case 'workshop':
      if (g.spin) {
        g.spin = Math.max(0, g.spin - dt)
        if (!g.spin) {
          g.prize = roll(prizes.length)
          g.kits += [4, 0, 2, 0, 0, 0, 1, 0][g.prize]
          g.tickets += g.prize === 3 ? 100 : g.prize === 4 ? 50 : 0
        }
      }
      break
    case 'grid':
      if (!g.time || (g.turn && g.time < 14.2)) mark(g, autoCell(g))
      break
    case 'decide':
    case 'irl':
      if (!g.time) phase(g, 'race', 45)
      break
    case 'race':
      if ((45 - g.time) * 2 >= raceText.length) grant(g, 1)
      break
  }
}
