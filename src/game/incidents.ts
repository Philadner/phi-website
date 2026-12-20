import { walk, inSector } from './town'
import type { Game, Player, Point, Input } from './engine'

// Actions and rewards are resolved on the host. Only small mutable fields go over the wire.
export const incidents = {
  wallpaper: {
    title: 'Public information campaign',
    hint: 'Choose a warning. Block the matching scam for a reward.',
    buttons: ['Phishing', 'Trojan'],
  },
  pages: {
    title: 'Stapled handbook',
    hint: 'Visit the three marked houses to permanently reduce wall damage.',
    buttons: [],
  },
  usb: {
    title: 'Suspicious USB',
    hint: 'Unknown drive. Open for loot or let Gerrard scan it safely.',
    buttons: ['Open', 'Scan'],
  },
  patch: {
    title: 'Patch night',
    hint: 'Disable one service until next defence to protect it from failures.',
    buttons: ['Slots', 'Missiles', 'Repairs'],
  },
  hoax: {
    title: 'Fake emergencies',
    hint: 'Urgent appeal! Pay two scrap or wait 7s for Oscar to verify.',
    buttons: ['Pay'],
  },
  fish: { title: 'Hassan’s fish', hint: 'Catch Hassan’s goldfish by the shore for 100 tickets.', buttons: [] },
  inbox: {
    title: 'Inbox avalanche',
    hint: 'Report three scams before they take your tickets.',
    buttons: ['Report'],
  },
  decoy: { title: 'Pharming', hint: 'One bag is fake. Expand the map to reveal the real one.', buttons: [] },
  shake: { title: 'Shake It Off', hint: 'Movement glitch! Dash three times without stopping.', buttons: [] },
  prank: {
    title: 'Wallpaper incident',
    hint: 'Map hijacked! Reach the PC to restore it and see spawn targets.',
    buttons: [],
  },
  lock: {
    title: 'Ransomware',
    hint: 'Match the flashing code to restore repairs, or wait for Gerrard.',
    buttons: ['◇', '△', '○'],
  },
  spread: {
    title: 'Spreading glitch',
    hint: 'Touch the first glitch before it infects neighbouring houses.',
    buttons: [],
  },
  eye: {
    title: 'Spyware',
    hint: 'The eye is following you. Lead the horde to the shore to disable it.',
    buttons: [],
  },
  tomato: {
    title: 'Angry tomato',
    hint: 'Throw a tomato ahead of you. Zombies chase it for 7s.',
    buttons: ['Throw'],
  },
  cheese: {
    title: 'Grilled cheese',
    hint: 'Dash to lay sticky traps. Zombies slow down on the cheese.',
    buttons: [],
  },
  caramel: {
    title: 'Caramel chocolate',
    hint: 'Grab the chocolate for speed, then toss the sticky wrapper.',
    buttons: [],
  },
  fire: {
    title: 'Fire brigade',
    hint: 'Keep zombies clear of the burning house for 4s for a free rebuild.',
    buttons: [],
  },
  blue: {
    title: 'Favourite colour blue',
    hint: 'Collect the blue diamonds for double scrap and tickets.',
    buttons: [],
  },
  echo: {
    title: 'Déjà vu',
    hint: 'Tomorrow starts with the same three targets. Intercept them for scrap.',
    buttons: [],
  },
  trolls: {
    title: 'Troll interception',
    hint: 'Stop both trolls before they reach the centre or face a giant.',
    buttons: [],
  },
  giant: {
    title: '500% rage',
    hint: 'Defeat the angry zombie before it grows fivefold and shoves you.',
    buttons: [],
  },
  source: {
    title: 'Uncaused cause',
    hint: 'Destroy the glowing source to bring down its followers.',
    buttons: [],
  },
  teddy: { title: 'Teddy', hint: 'Collect Teddy and bring him to the marked home.', buttons: [] },
  exit: {
    title: 'Emergency exit',
    hint: 'Open the emergency exit to drag the horde towards the shore.',
    buttons: ['Open'],
  },
  keepsake: {
    title: 'Joseph’s final request',
    hint: 'Carry the parcel across the island. Bombing drops it.',
    buttons: [],
  },
  pairs: {
    title: 'Two of every kind',
    hint: 'Collect a matching animal pair to shelter two houses from flood damage.',
    buttons: [],
  },
  ark: {
    title: 'Three decks',
    hint: 'Spend one scrap per deck to save supplies, protect walls and slow enemies.',
    buttons: ['Build'],
  },
  shelter: {
    title: 'A home for the homeless',
    hint: 'Choose a shelter. Draw zombies there and earn donations if it survives.',
    buttons: ['North', 'South'],
  },
  rivers: {
    title: 'Four rivers',
    hint: 'Four rivers cross the village. Follow the gold markers to mine scrap.',
    buttons: [],
  },
  babel: {
    title: 'Tower of Babel',
    hint: 'Messages scrambled. Reach both rescue symbols to restore speech.',
    buttons: [],
  },
  salt: {
    title: 'Pillar of salt',
    hint: 'Drop a decoy. Zombies turn towards it and get stuck in salt.',
    buttons: ['Drop'],
  },
  ladder: {
    title: 'Jacob’s ladder',
    hint: 'Step onto a ladder to cross the village. Works both ways.',
    buttons: [],
  },
  vines: {
    title: 'Three grape branches',
    hint: 'Protect the three vines. Each survivor cracks a layer of grape armour.',
    buttons: [],
  },
  plenty: {
    title: 'Seven years of plenty',
    hint: 'Bank a fifth of your scrap for the lean spell in seven days.',
    buttons: ['Reserve'],
  },
  crown: {
    title: 'Succession',
    hint: 'Pass the crown to refresh a decree and earn two scrap.',
    buttons: ['Pass'],
  },
  tiny: {
    title: 'Absurd power scaling',
    hint: 'A tiny zombie ignores explosions. Throw a zombie at it or grab it.',
    buttons: [],
  },
  print: {
    title: 'Fingerprint locks',
    hint: 'Repeat the fingerprint sequence for a supply crate.',
    buttons: ['◇', '△', '○'],
  },
  eco: {
    title: 'Perfect ecosystem',
    hint: 'Keep the farm, workshop and cottage standing for six scrap.',
    buttons: [],
  },
  water: {
    title: 'Walk on water',
    hint: 'Run beyond the shore to collect the floating ticket caches.',
    buttons: [],
  },
  ai: {
    title: 'Smartest AI ever',
    hint: 'The AI predicts a raid on house 1. Check its evidence or guess.',
    buttons: ['Trust', 'Doubt'],
  },
  speech: {
    title: 'Speechwriting',
    hint: 'Collect three speech drafts to restore trust and calm protesters.',
    buttons: [],
  },
  express: {
    title: 'Money loves speed',
    hint: 'Deliver the crate before the deadline for double pay.',
    buttons: [],
  },
  swap: {
    title: 'Doorstep substitution',
    hint: 'Redirect damage from the weakest home to the strongest.',
    buttons: ['Volunteer'],
  },
  spin: {
    title: 'Twenty-spin special',
    hint: 'Land 20 hits for a spinning volley. Basketball equipped.',
    buttons: [],
  },
  crowd: {
    title: 'Cheering crowd',
    hint: 'Score baskets to grow the crowd and shot power. Misses shrink both.',
    buttons: [],
  },
  contract: {
    title: 'Bare minimum',
    hint: 'Make three baskets for a kit. Beat that for a lasting GOAT upgrade.',
    buttons: ['Accept'],
  },
  short: {
    title: 'Daily dose',
    hint: 'Watch Shorts for random boosts. Extra views risk a distracting overlay.',
    buttons: ['Watch'],
  },
  edit: { title: 'CapCut assembly', hint: 'Film a repair, throw and long shot for 150 tickets.', buttons: [] },
  expert: {
    title: 'Specialist callout',
    hint: 'Solve the terminal or call Gerrard. His repair queue pauses while he works.',
    buttons: ['◇', '△', '○', 'Call'],
  },
  modem: {
    title: 'Dial-up congestion',
    hint: 'Share dial-up between repairs and strikes or spend 2 scrap on broadband.',
    buttons: ['Switch', 'Upgrade'],
  },
  library: {
    title: 'Shared library',
    hint: 'Upload a boost for another player to retrieve, or save it for later.',
    buttons: ['Upload', 'Retrieve'],
  },
  flip: { title: 'Bottle flip', hint: 'Land in the green to refund the next kit.', buttons: ['Flip'] },
  saga: {
    title: 'The Grape Man saga',
    hint: 'Defend vines, answer the bell, then score with a basketball for tickets.',
    buttons: [],
  },
  evidence: {
    title: 'The Wall Street investigation',
    hint: 'Check the doorstep and report the false forecast for cheaper tickets.',
    buttons: ['Report'],
  },
  network: {
    title: 'The haunted Windows 98 network',
    hint: 'A USB infected the dispatcher. Take the loot and clear popups or call Gerrard.',
    buttons: ['Open', 'Call'],
  },
  relief: {
    title: 'Floating-roof relief',
    hint: 'Collect stranded villagers and escort them to the shelter for scrap.',
    buttons: [],
  },
  school: {
    title: 'The school computing curriculum',
    hint: 'Bring your devices to both labs to improve dispatch for the party.',
    buttons: [],
  },
  reserve: {
    title: 'The seven-day economy',
    hint: 'A lean spell is coming. Spend the reserve on repair work or save for tomorrow.',
    buttons: ['Repair', 'Save'],
  },
}
export type Incident = keyof typeof incidents
export const incidentKeys = Object.keys(incidents) as Incident[]
type Marker = Point & { icon: string; house?: number }
const random = (n: number) => Math.floor(Math.random() * n)
// Keep the original grant for the HUD, including event-specific durations.
export function grantGoat(p: Player, seconds: number) {
  p.dunk = seconds
  p.dunkDuration = seconds
}

export const freshIncident = () => ({
  key: '' as Incident | '',
  delay: 0,
  age: 0,
  stage: 0,
  progress: 0,
  timer: 0,
  carrier: '',
  result: '',
  code: [] as number[],
  pins: [] as Marker[],
  house: -1,
  other: -1,
  actor: '',
  source: 0,
  used: false,
})
export const campaignExtras = () => ({
  incident: freshIncident(),
  bag: [] as Incident[],
  armoury: false,
  champion: false,
  patched: [] as string[],
  offline: '',
  echo: [] as number[],
  opening: [] as number[],
  repeated: false,
  savings: 0,
  maturity: 0,

  discount: false,
  school: false,
  stored: 0,
})
export const active = (g: Game) => (g.incident.delay <= 0 && !g.incident.result ? g.incident.key : '')
const near = (a: Point, b: Point, d = 2) => Math.hypot(a.x - b.x, a.z - b.z) <= d
const spot = (x: number, z: number, icon: string): Marker => ({ x, z, icon })
export function drawIncident(g: Game) {
  const t = freshIncident()
  g.incident = t
  if (g.night === 1) return
  if (!g.bag.length) g.bag = [...incidentKeys]
  t.key = g.bag.splice(random(g.bag.length), 1)[0]
  t.delay = 3 + random(6)
  g.offline = ''
  if (g.maturity && g.night >= g.maturity) {
    g.scrap += g.savings * 3
    g.savings = g.maturity = 0
  }
  g.opening = []
  g.repeated = g.echo.length > 0
}
function finish(g: Game, msg: string, scrap = 0) {
  const t = g.incident
  if (t.result) return
  g.scrap += scrap
  t.result = msg + (scrap ? ' · +' + scrap + ' scrap' : '')
  t.timer = 3
  t.pins = []
}
export function endIncident(g: Game) {
  const t = g.incident
  switch (active(g)) {
    case 'echo':
      g.echo = [...g.opening]
      break
    case 'shelter':
      if (t.used && g.walls[t.house]) g.scrap += 4
      break
    case 'eco':
      if (t.pins.every((p) => g.walls[p.house!])) g.scrap += 6
      break
    case 'contract':
      if (t.stage >= 3) g.kits++
      if (t.stage > 3) g.champion = true
      break
    case 'inbox':
      if (!g.patched.includes('Slots')) g.tickets = Math.max(0, g.tickets - 50)
      break
    case 'express':
      if (t.carrier) g.scrap += 2
      break
  }
}
function begin(g: Game, h: Point[]) {
  const t = g.incident
  const mark = (i: number, icon: string) => ({ ...h[i], house: i, icon })
  const weak = g.walls.indexOf(Math.min(...g.walls))
  const strong = g.walls.lastIndexOf(Math.max(...g.walls))
  const group = (icon: string) => [4, 6, 9].map((i) => mark(i, icon))
  const extra = (x: number, z: number, tag: string, hp = 1) => {
    const enemy = g.enemies
      .filter((e) => !e.tag && !e.boss)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
    if (!enemy) return -1
    Object.assign(enemy, { tag, hp })
    return enemy.id
  }
  const locals = g.players.filter((p) => inSector(p))
  t.actor = locals[random(locals.length)]?.id ?? g.players[0].id
  t.code = Array.from({ length: 3 }, () => random(3))
  if (t.key === 'rivers') t.code[0] = random(4)
  t.house = weak
  t.other = strong
  switch (t.key) {
    case 'pages':
      t.pins = group('Page')
      break
    case 'fish':
      t.pins = [spot(-14, -14, 'Fish')]
      break
    case 'decoy':
      t.pins = [spot(-9, 9, '+'), spot(0, -9, '+')]
      break
    case 'prank':
      t.pins = [mark(7, 'PC')]
      break
    case 'spread':
      t.pins = [mark(5, 'Origin')]
      break
    case 'caramel':
      t.pins = [spot(0, 6, 'Bar')]
      break
    case 'fire':
      t.pins = [mark(weak, 'Fire')]
      break
    case 'blue':
      t.pins = [spot(0, -8, '◆'), spot(-9, 0, '◆'), spot(8, 0, '◆')]
      break
    case 'trolls':
      extra(-4, -15, 'Troll')
      extra(4, -15, 'Troll')
      t.source = extra(0, -15, 'Rage', 4)
      break
    case 'giant':
      t.source = extra(0, -15, 'Rage', 5)
      break
    case 'source':
      t.source = extra(-15, 0, 'Source', 3)
      for (const z of [-3, 0, 3]) extra(-14, z, 'Link')
      break
    case 'teddy':
      t.pins = [spot(-8, 0, 'Teddy'), mark(8, 'Home')]
      break
    case 'keepsake':
    case 'express':
      t.pins = [spot(-13, 0, 'Parcel'), spot(13, 0, 'Deliver')]
      break
    case 'pairs':
      t.pins = [spot(0, -7, 'Ox'), spot(0, 7, 'Ox'), spot(7, 0, 'Ewe'), spot(-7, 0, 'Ewe')]
      break
    case 'rivers':
      for (let i = 0; i < 4; i++)
        for (const n of [3, 7, 11, 14])
          t.pins.push(spot([n, 0, -n, 0][i], [0, n, 0, -n][i], i === t.code[0] ? 'Gold' : '≈'))
      break
    case 'babel':
      t.pins = [mark(2, '⚒'), mark(0, '⚒')]
      break
    case 'ladder':
      t.pins = [mark(5, '↑'), mark(9, '↓')]
      break
    case 'saga':
    case 'vines':
      t.pins = group('Vine')
      if (t.key === 'saga') t.pins.push(mark(3, 'Bell'))
      break
    case 'tiny':
      extra(-15, 0, 'Tiny')
      break
    case 'eco':
      t.pins = [mark(1, 'Farm'), mark(6, 'Mill'), mark(7, 'Home')]
      break
    case 'water':
      t.pins = [spot(17, 0, '50'), spot(-17, 0, '50')]
      break
    case 'ai':
    case 'evidence':
      t.pins = [mark(0, 'Proof')]
      break
    case 'speech':
      t.pins = group('Draft')
      break
    case 'swap':
      t.pins = [mark(weak, 'From'), mark(strong, 'To')]
      break
    case 'spin':
    case 'crowd':
      // Early waves need enough targets to finish the twenty-hit challenge.
      if (t.key === 'spin') {
        for (let i = 0; i < 4; i++) extra(i % 2 ? 14 : -14, i < 2 ? 6 : -6, 'Hoop', 15)
      }
      for (const p of g.players) grantGoat(p, 30)
      break
    case 'modem':
      g.missiles += 3
      if (g.patched.includes('Missiles') || g.policies.includes('linux'))
        finish(g, 'Network protected · both services online')
      break
    case 'library':
      if (!g.stored) g.players[0].boost = 10
      break
    case 'relief':
      t.pins = [mark(weak, 'Rescue'), mark(strong, 'Shelter')]
      break
    case 'school':
      t.pins = [mark(0, 'Lab'), mark(2, 'Lab')]
      break
    case 'lock':
      if (g.patched.includes('Repairs')) finish(g, 'Repair patch blocked the lock')
      break
  }
}
export function eventButtons(g: Game): string[] {
  const key = active(g),
    t = g.incident
  if (!key || t.used) return []
  if (key === 'caramel' && t.stage === 1) return ['Wrapper']
  if (key === 'contract' && t.progress) return []
  if (key === 'library') return [g.stored ? 'Retrieve' : 'Upload']
  return incidents[key].buttons
}
export function eventAction(g: Game, p: Player, value: string, homes: Point[]) {
  const t = g.incident,
    key = active(g)
  if (!key || !eventButtons(g).includes(value)) return
  const i = (incidents[key].buttons as string[]).indexOf(value)
  const drop = () => spot(p.x + 5 * Math.sin(p.angle), p.z + 5 * Math.cos(p.angle), '!')
  switch (key) {
    case 'wallpaper':
      if (i === t.code[0] % 2) {
        g.tickets += 50
        finish(g, 'Scam blocked · +50 tickets')
      } else {
        p.infected = 2
        finish(g, 'Wrong warning · Trojan incoming')
      }
      break
    case 'usb':
    case 'network':
      if (i) {
        t.timer = 5
        t.used = true
      } else {
        g.scrap += 3
        if (key === 'network' || Math.random() < 0.5) p.infected = 2
        else g.kits++
        finish(g, 'Drive opened · +3 scrap')
      }
      break
    case 'patch':
      g.offline = value
      if (!g.patched.includes(value)) g.patched.push(value)
      finish(g, value + ' patched · offline until next wave')
      break
    case 'hoax':
      g.scrap = Math.max(0, g.scrap - 2)
      finish(g, 'Oscar confirms a hoax')
      break
    case 'inbox':
      if (++t.stage === 3) {
        g.tickets += 50
        finish(g, 'Treasury safe · +50 tickets')
      }
      break
    case 'print':
    case 'expert':
    case 'lock':
      if (value === 'Call') {
        t.timer = 6
        t.used = true
        break
      }
      t.stage = i === t.code[t.stage] ? t.stage + 1 : 0
      if (t.stage === 3) {
        g.kits++
        finish(g, 'Unlocked · +1 kit')
      }
      break
    case 'tomato':
    case 'salt':
    case 'caramel':
      t.pins = [drop()]
      t.used = true
      t.timer = 7
      break
    case 'exit':
      t.pins = [spot(15, 0, 'Exit')]
      t.timer = 6
      t.used = true
      break
    case 'ark':
      if (g.scrap && t.stage < 3) {
        g.scrap--
        if (++t.stage === 3) t.used = true
      }
      break
    case 'shelter':
      t.house = i ? 9 : 5
      t.used = true
      t.pins = [{ ...homes[t.house], icon: 'Shelter', house: t.house }]
      break
    case 'plenty':
      if (!g.maturity) {
        g.savings = Math.ceil(g.scrap / 5)
        g.scrap -= g.savings
        g.maturity = g.night + 7
        finish(g, 'Banked for triple return on day ' + g.maturity)
      }
      break
    case 'crown':
      g.mayor = g.players[(g.players.findIndex((v) => v.id === g.mayor) + 1) % g.players.length].id
      g.decree = false
      finish(g, 'Crown passed · decree refreshed', 2)
      break
    case 'ai':
      if (i === t.code[0] % 2) finish(g, 'Forecast called correctly', 4)
      else {
        g.walls[0] = Math.max(0, g.walls[0] - 1)
        finish(g, 'Bad advice · lost a wall')
      }
      break
    case 'swap':
      t.used = true
      break
    case 'contract':
      t.progress = 1
      for (const v of g.players) grantGoat(v, 30)
      break
    case 'short':
      if (t.stage++ && Math.random() < 0.45) {
        t.timer = 4
        t.used = true
      } else if (Math.random() < 0.5) grantGoat(p, 10)
      else p.boost = 10
      break
    case 'modem':
      if (!i) t.stage = 1 - t.stage
      else if (g.scrap >= 2) {
        g.scrap -= 2
        finish(g, 'Broadband connected')
      }
      break
    case 'library':
      if (g.stored) {
        p.boost += g.stored
        g.stored = 0
        finish(g, 'Boost downloaded')
      } else if (p.boost) {
        g.stored = p.boost
        p.boost = 0
      }
      break
    case 'flip':
      if (Math.abs(Math.sin(t.age * 3)) < 0.36) {
        g.refund = true
        finish(g, 'Landed! Next kit refunded')
      } else finish(g, 'Bottle fell over')
      break
    case 'evidence':
      if (t.stage) {
        g.discount = true
        finish(g, 'Evidence filed · half-price exchange')
      } else finish(g, 'Report rejected · no evidence')
      break
    case 'reserve':
      if (i) {
        g.savings += 2
        g.maturity ||= g.night + 1
        finish(g, 'Reserve pays out tomorrow')
      } else {
        g.orders++
        g.service = 5
        finish(g, 'Emergency repair booked')
      }
      break
  }
}

export function incidentTick(g: Game, h: Point[], dt: number, cleared = false) {
  const t = g.incident
  if (!t.key) return
  if (t.result) {
    t.timer = Math.max(0, t.timer - dt)
    return
  }
  if (t.delay > 0) {
    t.delay -= dt
    if (t.delay > 0) return
    begin(g, h)
  }
  t.age += dt
  const k = active(g)
  if (!k) return
  if (t.timer > 0) {
    t.timer -= dt
    if (t.timer <= 0) {
      if (k === 'usb' || k === 'network' || k === 'expert') {
        g.kits++
        finish(g, 'Gerrard finished · +1 kit')
      } else finish(g, 'Back to the walls!')
      return
    }
  }
  // Keep interactive tasks running, but don't continue damaging the district,
  // add new enemies or time out collectibles once the last zombie has gone.
  if (cleared && !['edit', 'fire', 'source', 'tiny', 'giant', 'trolls', 'eye', 'cheese'].includes(k)) return
  const source = g.enemies.find((e) => e.id === t.source)
  switch (k) {
    case 'fish':
      t.pins[0].x = 14 * Math.sin(t.age * 0.65)
      if (t.age > 18) finish(g, 'Hassan swam away')
      break
    case 'lock':
      if (t.age > 12) finish(g, 'Gerrard restored the network')
      break
    case 'hoax':
      if (t.age > 7) finish(g, 'Oscar confirmed a hoax', 2)
      break
    case 'spread':
      if (t.age > 3 * (t.stage + 1) && t.stage < 6) {
        const i = (6 + t.stage++) % h.length
        t.pins.push({ ...h[i], icon: 'Bug', house: i })
        g.walls[i] = Math.max(0, g.walls[i] - 1)
      }
      break
    case 'fire':
      t.progress = g.enemies.some((e) => near(e, h[t.house], 4)) ? 0 : t.progress + dt
      if (t.progress > 4) {
        g.walls[t.house] = 4
        finish(g, 'Fire out · house rebuilt')
      } else g.walls[t.house] = Math.max(0, g.walls[t.house] - dt * 0.2)
      break
    case 'source':
      if (!source) {
        g.enemies = g.enemies.filter((e) => e.tag !== 'Link')
        finish(g, 'Chain collapsed', 2)
      }
      break
    case 'tiny':
      if (!g.enemies.some((e) => e.tag === 'Tiny')) finish(g, 'Small victory', 3)
      break
    case 'trolls':
    case 'giant':
      if (!source) {
        finish(g, 'Rage defeated', 3)
        break
      }
      if (t.age < 6 && k === 'trolls' && !g.enemies.some((e) => e.tag === 'Troll')) {
        finish(g, 'Trolls intercepted', 4)
        break
      }
      if (t.age >= 6 && source.tag !== 'Giant') {
        source.tag = 'Giant'
        source.hp = 10
        for (const p of g.players)
          if (inSector(p) && near(source, p, 8)) {
            for (let i = 0; i < 10; i++)
              walk(g, p, Math.sign(p.x - source.x) * 0.5, Math.sign(p.z - source.z) * 0.5)
          }
      }
      break
    case 'ark':
    case 'pairs':
      if (t.age > 13) {
        if (k === 'ark' && !t.stage) g.scrap = Math.max(0, g.scrap - 2)
        if (t.stage < 2) for (const i of [4, 5]) g.walls[i] = Math.max(0, g.walls[i] - 1)
        if (t.stage < 3) finish(g, t.stage >= 2 ? 'Flood averted' : 'The river rose')
      }
      break
    case 'vines':
    case 'saga':
      if (t.age >= 9 && !t.source) {
        const vines = t.pins.filter((v) => v.icon === 'Vine' && g.walls[v.house!]).length
        t.source = extraGrape(g, 3 - vines)
        if (t.stage) {
          g.stun = 3
          g.players.forEach((p) => grantGoat(p, 12))
        }
        t.pins = []
      } else if (t.source && !source) finish(g, 'Vine guardian down', 3)
      break
    case 'eye':
      if (!g.players.some((p) => p.id === t.actor)) t.actor = g.players[0].id
      break
    case 'cheese':
      t.pins = t.pins.slice(-10)
      break
    case 'edit':
      if (t.stage === 7) {
        g.tickets += 150
        finish(g, 'Clip posted · +150 tickets')
      }
      break
  }
}
function extraGrape(g: Game, armour: number) {
  const enemy = g.enemies.find((e) => !e.tag && !e.boss)
  if (!enemy) return -1
  Object.assign(enemy, { hp: 6, tag: 'Grape', armour })
  return enemy.id
}
export function incidentMove(g: Game, p: Player, input: Input, dash: boolean, homes: Point[]) {
  const t = g.incident,
    k = active(g)
  if (!k) return
  if (k === 'eye' && p.id === t.actor && Math.max(Math.abs(p.x), Math.abs(p.z)) >= 14)
    finish(g, 'Spyware lost the signal', 2)
  if (k === 'cheese' && dash) t.pins.push(spot(p.x, p.z, 'Cheese'))
  if (k === 'shake' && p.id === t.actor) {
    if (!p.moving) t.stage = 0
    else if (dash && ++t.stage >= 3) finish(g, 'Glitch cleared', 3)
  }
  if (k === 'keepsake' && t.carrier === p.id && input.bomb) {
    t.pins.unshift(spot(p.x, p.z, 'Parcel'))
    t.carrier = ''
    return
  }
  if (k === 'ladder' && t.age > t.progress) {
    const i = t.pins.findIndex((m) => near(p, m, 2.7))
    if (i >= 0) {
      const dest = t.pins[1 - i]
      p.x = dest.x
      p.z = dest.z
      t.progress = t.age + 2
    }
    return
  }
  for (const m of [...t.pins]) {
    if (!near(m, p, m.house !== undefined ? 2.8 : 1.8)) continue
    const take = () => {
      t.pins = t.pins.filter((v) => v !== m)
    }
    switch (k) {
      case 'fish':
        g.tickets += 100
        finish(g, 'Fish caught · +100 tickets')
        break
      case 'decoy':
        if (m === t.pins[1]) {
          g.kits++
          finish(g, 'Real bag · +1 kit')
        } else {
          p.infected = 2
          finish(g, 'Decoy · Trojan!')
        }
        break
      case 'prank':
        if (!t.stage) {
          t.stage = 1
          t.pins = [0, 1, 2].map((i) => {
            const house = ((g.serial + i + 1) * 5) % 12
            return { ...homes[house], icon: 'Next', house }
          })
        }
        break
      case 'spread':
        if (m.icon === 'Origin') finish(g, 'Spread contained', 2)
        break
      case 'caramel':
        if (!t.stage) {
          t.stage = 1
          take()
        }
        break
      case 'blue':
        take()
        g.scrap += 2
        g.tickets += 50
        if (!t.pins.length) finish(g, 'All diamonds collected')
        break
      case 'teddy':
      case 'relief':
      case 'express':
      case 'keepsake':
        if (!t.carrier && m === t.pins[0]) {
          t.carrier = p.id
          take()
        } else if (t.carrier === p.id && m === t.pins[0])
          finish(g, 'Delivery made', k === 'express' && t.age <= 12 ? 8 : 4)
        break
      case 'pairs':
        if (!t.stage) {
          t.stage = 1
          t.pins = t.pins.filter((other) => other !== m && other.icon === m.icon)
        } else {
          take()
          t.stage = 2
        }
        break
      case 'rivers':
        if (m.icon === 'Gold') {
          take()
          g.scrap++
          if (++t.stage === 4) finish(g, 'River mined')
        }
        break
      case 'pages':
      case 'speech':
      case 'school':
      case 'babel':
        take()
        if (!t.pins.length) {
          if (k === 'pages') g.armoury = true
          if (k === 'speech') {
            g.discontent = 0
            g.protest = false
          }
          if (k === 'school') g.school = true
          finish(g, 'Mission complete', 3)
        }
        break
      case 'water':
        take()
        g.tickets += 50
        if (!t.pins.length) finish(g, 'Caches collected')
        break
      case 'ai':
      case 'evidence':
        take()
        t.stage = 1
        break
      case 'saga':
        if (m.icon === 'Bell') {
          t.stage = 1
          take()
        }
        break
    }
    if (t.result) break
  }
}
export function onImpact(g: Game, p: Player, kind: string, hits: number, range: number) {
  const t = g.incident,
    k = active(g)
  if (k === 'spin' && hits && (t.stage += hits) >= 20) {
    for (let i = 0; i < 20; i++)
      g.shots.push({
        kind: 'chain',
        x: p.x + 8 * Math.cos((i * Math.PI) / 10),
        z: p.z + 8 * Math.sin((i * Math.PI) / 10),
        from: { x: p.x, z: p.z },
        time: 0.15 + i * 0.03,
        owner: p.id,
      })
    finish(g, 'Twenty-spin special!', 3)
  }
  if (k === 'edit' && hits && range >= 7) t.stage |= 4
  if (kind !== 'ball') return
  if (k === 'crowd') t.stage = hits ? Math.min(5, t.stage + 1) : 0
  if (k === 'contract' && t.progress && hits) t.stage++
  if (k === 'saga' && t.stage && hits) {
    g.tickets += 50
    t.stage = 0
  }
}
export function servicePaused(g: Game) {
  const k = active(g),
    t = g.incident
  return k === 'lock' || (k === 'modem' && !t.stage) || (['network', 'usb', 'expert'].includes(k) && t.used)
}
export function lure(g: Game, e: Game['enemies'][number], homes: Point[]) {
  const t = g.incident,
    k = active(g)
  if (k === 'eye') return g.players.find((p) => p.id === t.actor)
  if (k === 'shelter' && t.used && e.id % 2 === 0 && g.walls[t.house]) return homes[t.house]
  if (k === 'trolls' && e.tag === 'Troll') return { x: 0, z: 0 }
  if (k === 'exit' || k === 'tomato' || k === 'salt') return t.pins[0]
}
export function pace(g: Game, e: Point) {
  const k = active(g),
    t = g.incident
  if (k === 'exit' && t.used) return 3
  if (k === 'ark' && t.stage >= 3) return 0.5
  if (k === 'salt' && t.pins.some((m) => near(m, e, 3))) return 0
  if ((k === 'cheese' || (k === 'caramel' && t.used)) && t.pins.some((m) => near(m, e, 3))) return 0.1
  return 1
}
