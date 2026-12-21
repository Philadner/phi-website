import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

function compile(file, dependency = '') {
  const source = readFileSync(new URL('../src/game/' + file + '.ts', import.meta.url), 'utf8')
    .replace("'./incidents'", "'" + dependency + "'")
    .replace("'./engine'", "'" + dependency + "'")
    .replace("'./town'", () => "'" + townUrl + "'")
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  })
  return 'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')
}
const townUrl = compile('town')
const {
  bovril,
  supplies,
  absolute,
  bridgeAhead,
  route,
  inSector,
  places,
  sectors,
  majority,
  votes,
  republican,
  happiness,
  attacksPerDay,
  detailSectors,
  sceneryBudget,
  wallsAt,
} = await import(townUrl)
const eventsUrl = compile('incidents')
const engineUrl = compile('engine', eventsUrl)
const { controls } = await import(compile('controls', engineUrl))
const { incidentKeys, eventButtons, drawIncident } = await import(eventsUrl)
const {
  perspective,
  hudFrame,
  lawAllowance,
  offensive,
  bills,
  game,
  person,
  act,
  tick,
  homes,
  idle,
  raceText,
  waveSize,
  serviceTime,
  inks,
  flight,
} = await import(engineUrl)
const advance = (g, seconds, inputs = new Map()) => {
  for (let i = 0; i < seconds * 40; i++) tick(g, inputs, 0.025)
}

const send = (g, type, value, i = 0) => act(g, g.players[i].id, { type, value })
function start(n = 1, mail = 'report', campaign = false) {
  const g = game(Array.from({ length: n }, (_, i) => person(String(i), 'Player ' + i)))
  send(g, 'start')
  for (let i = 0; i < n; i++) send(g, 'mail', mail, i)
  assert.equal(g.phase, 'night')
  if (!campaign) atFront(g)
  return g
}
function closeBattle(g) {
  g.enemies = []
  g.goal = 1
  g.travel = g.cutaway = 0
  g.introduced = true
  advance(g, 0.025)
}
function finish(g) {
  closeBattle(g)
  completeBallot(g)
  assert.equal(g.phase, 'workshop')
}
function completeBallot(g) {
  for (let r = 0; g.phase === 'vote' && r < 4; r++) g.players.forEach((_, i) => send(g, 'vote', g.offers[0], i))
}
function atFront(g) {
  g.travel = 0.01
  g.goal = 1
  g.other = null
  g.attacked = [g.sector]
  for (const p of g.players) Object.assign(p, { x: 0, z: 0 })
  advance(g, 0.025)
}
function next(g, travel = false) {
  send(g, 'ready')
  if (g.phase === 'trial') g.players.forEach((_, i) => send(g, 'trial', g.alibi ? 'alibi' : 'guilty', i))
  if (g.phase === 'mail') g.players.forEach((_, i) => send(g, 'mail', 'report', i))
  assert.equal(g.phase, 'night')
  g.incident.key = ''
  if (!travel) atFront(g)
}
const held = (input, id = '0') => new Map([[id, { ...idle(), ...input }]])
// A delivery is shared once. The district gets the votes boost and the finder gets three blasts.
{
  const stops = (day) =>
    supplies(day, -1)
      .filter((item) => item.kind === bovril)
      .map((item) => item.sector)
  assert.equal(stops(1).length, 2)
  assert.notDeepEqual(stops(1), stops(2))
  const g = start(1, 'report', true)
  const p = g.players[0]
  const jar = g.loot.find((item) => item.kind === bovril)
  const old = happiness(g, jar.sector)
  p.x = jar.x - sectors[g.sector].x
  p.z = jar.z - sectors[g.sector].z
  advance(g, 0.1)
  assert.equal(g.loot.includes(jar), false)
  assert.equal(happiness(g, jar.sector), old + 5)
  assert.equal(p.bovrilShots, 3)
  atFront(g)
  g.stun = 10
  const fire = () => {
    p.bomb = 0
    advance(g, 0.025, held({ bomb: true, aim: { x: 0, z: 0 } }))
    return g.shots.at(-1)
  }
  p.dunk = 1
  assert.equal(fire().kind, 'ball')
  assert.equal(p.bovrilShots, 3)
  p.dunk = 0
  g.shots = []
  for (let i = 0; i < 4; i++) {
    const enemy = g.enemies[0]
    Object.assign(enemy, { x: 3, z: 0, armour: 0, hp: 10, tag: '' })
    assert.equal(!!fire().bovril, i < 3)
    advance(g, flight + 0.025)
    assert.equal(enemy.hp < 10, i < 3)
  }
  assert.equal(p.bovrilShots, 0)
}
assert.deepEqual([1, 2, 3, 4, 18, 20].map(attacksPerDay), [3, 4, 5, 6, 20, 20])
{
  const budget = sceneryBudget(12, 8)
  assert.equal(budget(0), 2)
  assert.equal(sceneryBudget(8, 2)(0), 0)
  assert.equal(sceneryBudget(6)(0), 1)
  for (let i = 0; i < 42; i++) budget(0.05)
  assert.equal(budget(1), 1)
  for (let i = 0; i < 42; i++) budget(0.05)
  assert.equal(budget(0), 0)
  for (let i = 0; i < 410; i++) budget(1 / 60)
  assert.ok(budget(0) >= 1)
  const low = detailSectors({ x: 0, z: 0 }, 44, 36, 0)
  const high = detailSectors({ x: 0, z: 0 }, 44, 36, 2)
  assert.deepEqual(low.visible, high.visible)
  assert.ok(high.preload.length > low.preload.length)
}
for (const [i, s] of sectors.entries()) {
  assert.ok(detailSectors(s, 44, 36, 0).visible.includes(i))
  for (const [j, d] of sectors.entries()) {
    if (Math.abs(d.x - s.x) + Math.abs(d.z - s.z) !== 40) continue
    for (const fraction of [0.3, 0.45, 0.55, 0.7]) {
      const pos = { x: s.x + (d.x - s.x) * fraction, z: s.z + (d.z - s.z) * fraction }
      for (const [width, depth] of [
        [27, 82],
        [44, 36],
        [86, 58],
      ]) {
        const { visible } = detailSectors(pos, width, depth, 0)
        assert.ok(visible.includes(i) && visible.includes(j))
        for (const [k, tile] of sectors.entries()) {
          // Any shoreline corner or centre projected onto the screen must
          // be drawn, including diagonal neighbours.
          for (const a of [-17, 0, 17])
            for (const b of [-17, 0, 17]) {
              const x = tile.x + a - pos.x,
                z = tile.z + b - pos.z
              if (Math.abs(x - z) * Math.SQRT1_2 <= width / 2 && Math.abs(x + z) * Math.SQRT1_2 <= depth / 2)
                assert.ok(visible.includes(k))
            }
        }
      }
    }
  }
}
// Each front has its own van. A party member can only take its delivery once.
{
  const g = start(2, 'report', true)
  const van = (state) => state.pickups.find((v) => v.kind === 'van')
  assert.ok(van(g) && van(g.other))
  const a = sectors[g.sector],
    b = sectors[g.other.sector]
  Object.assign(g.players[0], { x: 0, z: -7 })
  Object.assign(g.players[1], { x: b.x - a.x, z: b.z - a.z - 7 })
  g.policies.push('masonry')
  g.walls[3] = 1
  g.other.walls[5] = 0
  advance(g, 0.15)
  assert.equal(van(g), undefined)
  assert.equal(van(g.other), undefined)
  assert.deepEqual(
    g.players.map((p) => p.bovrilShots),
    [3, 3],
  )
  assert.equal(g.walls[3], 4)
  assert.equal(g.other.walls[5], 4)
  assert.equal(g.kits, 1)
  g.enemies = []
  g.other.enemies = []
  advance(g, 0.025)
  assert.ok(van(g))
}
{
  const g = start()
  const p = g.players[0],
    s = g.city[g.sector]
  g.stun = 10
  p.perk = 'dinner'
  g.policies.push('concentrate')
  s.anger = s.base - 29
  assert.equal(republican(g, g.sector), true)
  p.bovrilShots = 5
  for (let round = 0; round < 5; round++) {
    const group = g.enemies.slice(0, round === 0 ? 3 : 4)
    for (const enemy of group) Object.assign(enemy, { x: 4.4, z: 0, hp: 1 })
    advance(g, 0.025, held({ bomb: true, aim: { x: 0, z: 0 } }))
    advance(g, flight + 0.1)
    assert.ok(group.every((e) => !g.enemies.includes(e)))
    assert.equal(happiness(g, g.sector), 29 + 2 * Math.min(round, 3))
  }
  assert.equal(republican(g, g.sector), false)
  assert.equal(s.rounds, 3)
  closeBattle(g)
  assert.ok(g.offers.some((b) => ['masonry', 'teaBreak'].includes(b)))
  completeBallot(g)
  send(g, 'outreach', 1)
  next(g, true)
  assert.equal(p.bovrilShots, 3)
  assert.equal(s.rounds, 0)
}
// Repairs on a detour must affect the visited district, including a collapsed home.
{
  const g = start(1, 'report', true)
  const p = g.players[0],
    here = sectors[1],
    home = here.homes[0]
  const origin = sectors[g.sector]
  g.travel = 10
  g.loot = []
  g.city[1].walls[0] = 0
  g.city[1].salvaged = [0]
  g.policies.push('teaBreak')
  g.city[1].walls[1] = 2
  g.walls[0] = 1
  g.kits = 2
  Object.assign(p, { x: here.x + home.x - origin.x, z: here.z + home.z - origin.z })
  advance(g, 0.1, held({ repair: true }))
  assert.equal(g.city[1].walls[0], 4)
  assert.equal(g.city[1].walls[1], 2)
  assert.deepEqual(g.city[1].salvaged, [])
  assert.equal(g.walls[0], 1)
  assert.equal(g.kits, 1)
  assert.ok(g.travel < 10 && g.travel > 9)
  Object.assign(p, { x: here.x + here.homes[1].x - origin.x, z: here.z + here.homes[1].z - origin.z })
  advance(g, 0.1, held({ repair: true }))
  assert.equal(g.kits, 1)
  advance(g, 0.05)
  advance(g, 0.1, held({ repair: true }))
  assert.equal(g.city[1].walls[1], 4)
  assert.equal(p.bovrilShots, 2)
  assert.equal(g.kits, 0)
  assert.equal(g.enemies.length, 0)
}
// Arrival, including a simultaneous one, starts one horde and pays once.
{
  const g = start(1, 'report', true)
  const p = g.players[0]
  g.travel = 6.5
  Object.assign(p, { x: 16.8, z: 0 })
  const before = g.scrap
  tick(g, held({ x: -1 }), 0.025)
  assert.equal(g.travel, 0)
  assert.equal(g.scrap, before + 7)
  assert.ok(g.enemies.length)
  const serial = g.serial
  advance(g, 0.25)
  assert.equal(g.serial, serial)
  assert.equal(g.scrap, before + 7)
}
{
  const g = start(1, 'report', true)
  Object.assign(g.players[0], { x: 40, z: 0 })
  g.travel = 0.05
  const before = g.scrap
  advance(g, 0.075)
  assert.equal(g.scrap, before)
  assert.ok(g.enemies.length)
}
{
  const g = start(3, 'report', true)
  const before = g.scrap,
    grace = g.travel
  advance(g, 0.25)
  assert.equal(g.scrap, before + grace)
  assert.ok(g.enemies.length && !g.travel && g.other.travel > 0)
  assert.equal(g.other.enemies.length, 0)
  assert.equal(perspective(g, '1').travel, g.other.travel)
  const second = g.other.sector
  Object.assign(g.players[1], {
    x: sectors[second].x - sectors[g.sector].x,
    z: sectors[second].z - sectors[g.sector].z,
  })
  const reward = Math.ceil(g.other.travel - 0.025)
  tick(g, new Map(), 0.025)
  assert.equal(g.scrap, before + grace + reward)
  assert.ok(g.other.enemies.length && !g.other.travel)
  assert.ok(g.fightSeconds > g.other.fightSeconds)
}
for (const n of [1, 2, 3, 4]) {
  const g = start(n, 'report', true)
  const first = waveSize(1, n)
  assert.equal(g.goal, 3)
  assert.equal(g.wave, first)
  // Measure an undefended horde. Auto-follow can otherwise collect GOAT or
  // Big Bang on the way out and clear the next attack without any input.
  g.pickups = []
  if (g.other) g.other.pickups = []
  const inputs = new Map(g.players.map((p) => [p.id, { ...idle(), follow: true }]))
  while (g.phase === 'night') {
    assert.ok(g.travel >= 5)
    assert.equal(g.enemies.length, 0)
    for (const p of g.players) {
      const view = perspective(g, p.id)
      assert.ok(
        route(
          view,
          view.players.find((q) => p.id === q.id),
        ).length /
          10 +
          4 <=
          g.travel,
      )
    }
    const dual = n > 1 && !g.completed
    assert.equal(!!g.other, dual)
    const deadline = g.travel
    const onRoad = () => g.players.some((p) => !inSector(perspective(g, p.id).players.find((q) => q.id === p.id)))
    for (let step = 0; (g.travel || g.other?.travel || onRoad()) && step < deadline * 40; step++) {
      const waiting = g.travel > 0
      tick(g, inputs, 0.025)
      // Check the initial targets before defenders on longer routes arrive.
      if (waiting && !g.travel) assert.ok(new Set(g.enemies.map((e) => e.target)).size >= 6)
    }
    assert.equal(g.travel, 0)
    assert.ok(g.earlyScrap > 0)
    if (dual) assert.ok(g.other.earlyScrap > 0)
    for (const p of g.players) assert.ok(inSector(perspective(g, p.id).players.find((q) => p.id === q.id)))
    const serial = g.serial
    assert.ok(g.enemies.length >= 40)
    if (dual) {
      assert.ok(g.other.enemies.length >= 40)
      assert.notEqual(g.sector, g.other.sector)
      assert.equal(perspective(g, '1').sector, g.other.sector)
    }
    advance(g, 6)
    assert.equal(g.serial, serial)
    assert.ok(g.walls.some((w) => w < 4))
    if (dual) {
      assert.ok(g.other.walls.some((w) => w < 4))
      g.enemies = []
      advance(g, 0.05)
      assert.equal(g.completed, 1)
      assert.equal(perspective(g, '0').sector, g.other.sector)
      g.other.enemies = []
    } else g.enemies = []
    advance(g, 0.025)
  }
  assert.equal(g.serial, first)
  assert.equal(g.phase, 'vote')
  assert.equal(g.completed, 3)
  assert.equal(new Set(g.attacked).size, 3)
  assert.notEqual(g.nextSector, g.sector)
  completeBallot(g)
  assert.equal(g.phase, 'workshop')
  if (n > 1) {
    send(g, 'ready', undefined, 1)
    assert.equal(g.phase, 'workshop')
  }
  next(g, true)
  assert.equal(g.goal, 4)
  assert.equal(g.wave, waveSize(2, n))
}
for (const difficulty of ['relaxed', 'classic']) {
  const random = Math.random
  try {
    Math.random = () => 0.38
    const g = start(1, 'report', true)
    g.difficulty = difficulty
    const inputs = held({ bomb: true })
    let arrivalCredit = 0
    for (let i = 0; i < 40 * 230 && g.phase === 'night'; i++) {
      if (g.travel) {
        Object.assign(g.players[0], { x: 0, z: 0 })
        arrivalCredit += Math.ceil(g.travel - 0.025)
      }
      tick(g, inputs, 0.025)
    }
    const loss = g.city.reduce((sum, _, i) => sum + 48 - wallsAt(g, i).reduce((a, w) => a + Math.ceil(w), 0), 0)
    console.log('Day one, stationary bombing', difficulty, loss, 'walls lost', g.tonight, 'KOs')
    assert.equal(g.tonight, 180)
    assert.ok(loss >= 3 && loss < 60)
    assert.ok(g.scrap >= arrivalCredit && g.scrap - arrivalCredit <= 12)
  } finally {
    Math.random = random
  }
}
{
  const g = start()
  g.walls.fill(0)
  advance(g, 0.025)
  assert.equal(g.phase, 'vote')
  assert.equal(g.result, 19)
  assert.equal(g.city[g.sector].republican, true)
  assert.deepEqual(g.flips, [0])
}
{
  const g = start()
  for (const s of g.city.slice(1, majority + 1)) s.anger = 60
  closeBattle(g)
  assert.equal(g.result, 9)
  assert.equal(g.phase, 'over')
  send(g, 'replay')
  assert.equal(g.phase, 'lobby')
  assert.equal(g.night, 1)
  assert.ok(g.walls.every((w) => w === 4))
}
{
  const g = start(2)
  g.walls.fill(0)
  g.walls[0] = 4
  g.stun = 2
  advance(g, 0.1, held({ repair: true }))
  assert.equal(g.kits, 1)
  Object.assign(g.players[1], homes[5])
  advance(g, 0.1, held({ repair: true }, '1'))
  assert.equal(g.kits, 0)
  assert.equal(g.walls[5], 4)
  closeBattle(g)
  assert.equal(g.phase, 'vote')
}
{
  const g = start()
  g.players[0].boost = 0
  advance(g, 0.025, held({ bomb: true }))
  assert.ok(g.players[0].bomb <= 0.3)
  assert.ok(flight <= 0.23)
  advance(g, 0.31, held({ bomb: true }))
  assert.equal(g.shots.length, 2)
}
{
  const g = start(1, 'pay')
  g.players.forEach((p) => (p.infected = 0.1))
  advance(g, 0.25)
  assert.ok(g.players[0].blocked)
  const t = g.fightSeconds
  advance(g, 2, held({ x: 1 }))
  assert.equal(g.fightSeconds, t)
  send(g, 'dismiss')
  advance(g, 1)
  assert.ok(g.fightSeconds > t)
}
{
  const g = start(2, 'pay')
  g.players.forEach((p) => (p.infected = 0.1))
  advance(g, 0.25)
  assert.ok(g.fightSeconds > 0.2)
  send(g, 'dismiss', undefined, 1)
  assert.equal(g.players[0].blocked, true)
  assert.equal(g.players[1].blocked, false)
}
{
  const g = start(2)
  finish(g)
  g.scrap = 6
  send(g, 'trade', undefined, 1)
  send(g, 'order')
  send(g, 'order')
  assert.equal(g.orders, 1)
  assert.equal(g.scrap, 0)
  assert.equal(g.tickets, 50)
  const old = Math.random
  Math.random = () => 0
  try {
    const beforeSpin = g.kits
    send(g, 'spin', undefined, 1)
    send(g, 'ready')
    assert.equal(g.phase, 'workshop')
    advance(g, 1.1)
    assert.equal(g.kits, beforeSpin + 4)
    assert.equal(g.tickets, 0)
  } finally {
    Math.random = old
  }
  send(g, 'fire', 1, 1)
  send(g, 'fire', 1)
  assert.equal(g.missiles, 3)
  for (let i = 0; i < 3; i++) send(g, 'ink', inks[g.ink.ink], i % 2)
  assert.ok(g.rush)
  g.city[g.nextSector].walls[10] = 0
  g.city[g.nextSector].walls[11] = 1
  next(g)
  assert.equal(g.players[1].boost, 18)
  // Isolate the repair timer from the opening rush.
  g.stun = 10
  send(g, 'priority', 11, 1)
  assert.equal(g.priority, 11)
  advance(g, serviceTime(g) - 2.1)
  assert.equal(g.walls[11], 1)
  advance(g, 0.15)
  assert.ok(g.walls[11] > 3.9)
  assert.equal(g.orders, 0)
  g.stun = 0
  advance(g, 0.25)
  assert.ok(g.missiles < 3)
}
{
  const g = start()
  Object.assign(g.players[0], homes[0])
  advance(g, 0.1)
  assert.ok(g.alibi)
  finish(g)
  next(g)
  assert.ok(g.cleared)
  advance(g, 1)
  assert.equal(g.remaining, 0)
  finish(g)
  next(g)
  Object.assign(g.players[0], { x: 0, z: 10 })
  advance(g, 0.1)
  assert.ok(g.leaf || g.policies.includes('ark'))
}
for (const choice of ['race', 'irl']) {
  const g = start()
  finish(g)
  send(g, 'challenge')
  for (let i = 0; i < 10; i++) {
    g.board = [1, 2, 1, 1, 2, 2, 2, 1, 0]
    g.turn = 0
    send(g, 'cell', 8)
  }
  assert.equal(g.phase, 'decide')
  send(g, 'decide', choice)
  if (choice === 'race') {
    for (let i = 0; i < raceText.length; i++) send(g, 'type', raceText.slice(0, i + 1))
  } else send(g, 'irl', 'win')
  assert.equal(g.phase, 'workshop')
  assert.equal(g.mandate, true)
}
{
  const g = start()
  for (let n = 1; n <= 18; n++) {
    assert.equal(g.night, n)
    g.walls.fill(4)

    finish(g)
    next(g)
  }
  assert.equal(g.policies.length, Object.keys(bills).length)
}
console.log('Campaign, co-op, dawn votes, repairs, rewards, infections, events and tiebreaks passed.')

assert.equal(incidentKeys.length, 58)
for (const key of incidentKeys) {
  const g = start(2)
  finish(g)
  g.bag = [key]
  send(g, 'ready')
  for (const v of g.players) act(g, v.id, { type: 'trial', value: 'guilty' })
  atFront(g)
  assert.equal(g.incident.key, key)
  const mission = g.incident // Moves to the cleared district once this fight ends.
  g.incident.delay = 0.1
  for (let step = 0; step < 1500; step++) {
    if (g.players[0].blocked) send(g, 'dismiss')
    if (g.players[1].blocked) send(g, 'dismiss', undefined, 1)
    const t = g.incident
    if (step % 30 === 0) {
      const buttons = eventButtons(g)
      if (buttons.length) send(g, 'event', buttons[t.code[t.stage] ?? 0] ?? buttons[0])
      const pin = t.pins[0]
      if (pin) {
        g.players[0].x = pin.x
        g.players[0].z = pin.z
      }
    }
    tick(g, held({ bomb: step % 3 === 0, dash: step % 100 === 0 }), 0.025)
  }
  assert.ok(mission.age > 0, key)
  assert.ok(
    g.walls.every((v) => Number.isFinite(v) && v >= 0 && v <= 4),
    key,
  )
  assert.ok(
    g.players.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z)),
    key,
  )
}
console.log('All 52 events and six crossovers ran through the host simulation.')

{
  const g = start()
  assert.equal(g.incident.key, '')
  g.night = 2
  const drawn = new Set()
  for (let i = 0; i < incidentKeys.length; i++) {
    drawIncident(g)
    drawn.add(g.incident.key)
  }
  assert.equal(drawn.size, 58)
}
{
  const g = start(2)
  g.city[1].anger = 60
  closeBattle(g)
  send(g, 'vote', g.offers[0])
  send(g, 'vote', g.offers[1], 1)
  assert.equal(g.phase, 'grid')
  g.board = [1, 1, 0, 2, 0, 0, 2, 0, 0]
  send(g, 'cell', 2, 1)
  assert.equal(g.phase, 'workshop')
  assert.equal(g.policies.length, 2)
  send(g, 'decree', 'protest')
  assert.equal(g.policies.length, 3)
  send(g, 'pledge', 1)
  send(g, 'pin', 6, 1)
  send(g, 'minister', 2)
  send(g, 'minister', 2, 1)
  next(g)
  assert.equal(g.office, 2)
  assert.equal(g.enemies.length, Math.floor(g.wave / 4) + 7)
  Object.assign(g.players[1], sectors[g.sector].homes[6])
  advance(g, 0.1)
  closeBattle(g)
  assert.ok(g.pledgeMet)
  assert.equal(g.discontent, 0)
  assert.equal(g.offers.length, 4)
}
{
  const g = start()
  finish(g)
  g.scrap = 9
  send(g, 'kiln')
  send(g, 'hammer')
  g.nextSector = 2 // The two central roofs here are within hammer range.
  next(g)
  const kits = g.kits
  const homes = sectors[g.sector].homes
  g.walls[0] = g.walls[1] = 0
  Object.assign(g.players[0], homes[0])
  advance(g, 0.025, held({ dash: true }))
  assert.equal(g.players[0].x, homes[1].x)
  advance(g, 0.025, held({ repair: true }))
  assert.equal(g.walls[0], 1)
  assert.equal(g.walls[1], 4)
  assert.equal(g.kits, kits - 1)

  finish(g)
  assert.equal(g.kits, kits + 1)
  assert.equal(g.kiln, 0)
  assert.ok(waveSize(7, 1) < waveSize(6, 1))
}
// A basketball collected just before the last KO must keep ticking on the road.
for (const duration of [12, 18, 24]) {
  const g = start(1, 'report', true)
  if (duration >= 18) g.policies.push('glaze')
  g.champion = duration === 24
  const p = g.players[0]
  g.travel = 0.025
  advance(g, 0.025)
  const ball = g.pickups.find((item) => item.kind === 'ball')
  Object.assign(p, { x: ball.x, z: ball.z })
  advance(g, 0.025)
  assert.equal(p.dunk, duration)
  assert.equal(p.dunkDuration, duration)
  g.enemies = []
  advance(g, 0.025)
  assert.ok(g.travel > 2)
  const before = p.dunk
  advance(g, 2)
  assert.ok(Math.abs(p.dunk - (before - 2)) < 1e-6)
  g.travel = duration + 1
  advance(g, duration)
  assert.equal(p.dunk, 0)
  assert.ok(g.travel > 0)
}
{
  const players = ['0', '1'].map((id) => ({ ...person(id, id), bonus: 'luck' }))
  const g = game(players)
  send(g, 'start')
  players.forEach((_, i) => send(g, 'mail', 'report', i))
  assert.ok(g.other)
  advance(g, 1)
  for (const p of players) assert.ok(Math.abs(p.dunk - 11) < 1e-6)
}
function surprise(key) {
  const g = start(2)
  finish(g)
  g.bag = [key]
  send(g, 'ready')
  for (const v of g.players) act(g, v.id, { type: 'trial', value: 'guilty' })
  atFront(g)
  g.incident.delay = 0.01
  const before = g.fightSeconds
  advance(g, 0.25)
  assert.ok(g.cutaway > 0)
  assert.equal(g.fightSeconds, before)
  assert.equal(g.incident.age, 0)
  send(g, 'skipScene', undefined, 1)
  assert.ok(g.cutaway > 0)
  send(g, 'skipScene')
  advance(g, 0.05)
  return g
}
{
  const g = surprise('crowd')
  for (const p of g.players) {
    assert.equal(p.dunkDuration, 30)
    assert.ok(p.dunk > 29 && p.dunk <= 30)
  }
}
{
  const g = surprise('print')
  const kits = g.kits
  for (const i of g.incident.code) send(g, 'event', eventButtons(g)[i], 1)
  assert.equal(g.kits, kits + 1)
  send(g, 'event', '◇')
  assert.equal(g.kits, kits + 1)
}
{
  const g = surprise('pages')
  for (const v of [...g.incident.pins]) {
    g.players[1].x = v.x
    g.players[1].z = v.z
    advance(g, 0.1)
  }
  assert.equal(g.armoury, true)
}
{
  const g = surprise('network')
  send(g, 'event', 'Open', 1)
  advance(g, 2.5)
  assert.equal(g.players[0].blocked, false)
  assert.equal(g.players[1].blocked, true)
}
{
  const g = surprise('library')
  send(g, 'event', 'Upload')
  send(g, 'event', 'Retrieve', 1)
  assert.ok(g.players[1].boost > 0)
  assert.equal(g.stored, 0)
}
for (const skip of [false, true]) {
  const g = start(2)
  finish(g)
  g.bag = ['fish']
  send(g, 'ready')
  for (const p of g.players) act(g, p.id, { type: 'trial', value: 'guilty' })
  g.travel = 0.01
  g.incident.delay = 0.01
  advance(g, 0.1)
  assert.ok(g.cutaway > 0)
  assert.equal(g.fightSeconds, 0)
  assert.equal(perspective(g, '1').incident.key, 'fish')
  if (skip) send(g, 'skipScene')
  advance(g, skip ? 0.1 : 4)
  assert.equal(g.cutaway, 0)
  assert.ok(g.fightSeconds > 0)
  assert.equal(g.incident.pins.length, 1)
}
console.log('Event rewards, full pool, emergency powers, shared assignments and roof repairs passed.')

assert.equal(sectors.length, 20)
assert.equal(new Set(sectors.map((s) => JSON.stringify(s.homes))).size, 20)
for (const { homes } of sectors) {
  assert.equal(homes.length, 12)
  for (const h of homes) {
    assert.ok(homes.some((p) => p.x === -h.x && p.z === -h.z))
    assert.ok(homes.every((p) => p === h || Math.hypot(p.x - h.x, p.z - h.z) >= 4))
  }
}
{
  const g = start(2)
  const s = g.city[0]
  s.anger = s.base - 30
  assert.equal(happiness(g, 0), 30)
  assert.equal(republican(g, 0), false)
  g.walls[0] = 3
  assert.equal(happiness(g, 0), 29)
  assert.equal(republican(g, 0), true)
  g.walls.fill(0)
  s.base = 100
  s.anger = 0
  assert.ok(happiness(g, 0) >= 30)
  assert.ok(republican(g, 0))
  g.walls.fill(4)
  for (const s of g.city.slice(1, 11)) s.anger = s.base - 29
  closeBattle(g)
  assert.equal(g.phase, 'vote')
  assert.equal(g.result, 10)
  assert.equal(g.flips.length, 10)
  for (let i = 0; i < 2; i++) send(g, 'vote', g.offers[0], i)
  const before = happiness(g, 1)
  send(g, 'outreach', 1, 1)
  assert.equal(g.outreach, -1)
  send(g, 'outreach', 1)
  send(g, 'outreach', 2)
  assert.equal(g.outreach, 1)
  assert.equal(happiness(g, 1), before + 10)
  assert.ok(votes(g) > 10)
}
{
  const g = start()
  g.walls[3] = 0

  finish(g)
  g.scrap = 8
  send(g, 'ready')
  send(g, 'trial', 'innocent')
  g.incident.key = ''
  assert.equal(g.sector, g.nextSector)
  assert.equal(wallsAt(g, 0)[3], 0)
  const before = happiness(g, 0),
    here = happiness(g, g.sector)
  atFront(g)
  advance(g, 0.025)
  assert.equal(g.disaster, 'Wall Street crash')
  assert.equal(before - happiness(g, 0), 4)
  assert.equal(here - happiness(g, g.sector), 26)
  assert.ok(g.walls.every((v) => v === 3))
  assert.equal(wallsAt(g, 0)[0], 4)

  finish(g)
  send(g, 'rebuild', 0)
  assert.equal(wallsAt(g, 0)[3], 4)
  assert.ok(g.walls.every((v) => v === 3))
  for (let day = 3; day <= 21; day++) {
    const prior = g.sector
    next(g)
    assert.notEqual(g.sector, prior)
    finish(g)
  }
  assert.equal(g.policies.length, Object.keys(bills).length)
}
console.log('Town, election thresholds, split council, relief, Wall Street and sector rotation passed.')

assert.deepEqual([10, 14, 15, 19, 20].map(lawAllowance), [1, 1, 2, 2, 4])
for (const n of [10, 14, 15, 19, 20]) {
  const g = start()
  for (const s of g.city.slice(n)) s.anger = 65
  closeBattle(g)
  assert.equal(g.result, n)
  assert.ok(g.offers.some((b) => offensive.includes(b)))
  completeBallot(g)
  assert.equal(g.phase, 'workshop')
  assert.equal(new Set(g.policies).size, lawAllowance(n))
}
{
  const g = start()
  g.players[0].perk = 'server'
  advance(g, 0.825)
  const { x, z } = g.enemies[1]
  const count = g.enemies.length
  g.shots.push({ x, z, from: { x: 0, z: 0 }, kind: 'bomb', time: 0.01, owner: '0' })
  advance(g, 0.05)
  assert.ok(count - g.enemies.length >= 3)
}
{
  const g = start(2)

  finish(g)
  const startAt = absolute(g, g.players[0])
  next(g, true)
  // This case needs the first attack to keep running while the second waits.
  for (const stop of g.stops) stop.pickups = []
  const now = absolute(g, g.players[0])
  assert.ok(Math.hypot(now.x - startAt.x, now.z - startAt.z) < 1e-6)
  const grace = g.travel
  assert.ok(grace > 0)
  const loot = g.loot.find((item) => item.kind === 1)
  const p = g.players[1],
    kits = g.kits
  p.x = loot.x - sectors[g.sector].x
  p.z = loot.z - sectors[g.sector].z
  advance(g, 0.2)
  assert.equal(g.kits, kits + 1)
  assert.equal(g.loot.length, 17)
  for (let i = 0; g.travel && i < grace * 40; i++) tick(g, held({ follow: true }), 0.025)
  assert.ok(inSector(g.players[0]))
  assert.ok(!inSector(p))
  assert.equal(g.travel, 0)
  assert.ok(g.other.travel > 0)
  assert.equal(g.other.enemies.length, 0)
  advance(g, 10)
  assert.ok(g.enemies.length >= 6)
  assert.ok(g.walls.some((v) => v < 4))
  g.stun = g.other.stun = 60
  advance(g, g.other.travel + 0.025)
  assert.equal(g.other.earlyScrap, 0)
  assert.ok(g.other.enemies.length)
  advance(g, 30, held({ follow: true }, '1'))
  assert.ok(inSector(perspective(g, '1').players[1]))
}
{
  const g = start()
  const p = g.players[0]
  for (const [i, s] of sectors.entries())
    for (const [j, from] of places.entries()) {
      if (i === j) continue
      g.sector = i
      Object.assign(p, { x: from.x - s.x, z: from.z - s.z, dash: 0 })
      const { path, length: d } = route(g, p)
      const bridge = bridgeAhead(path)
      // The arrow targets the far landing of the first crossing, not a bend around a house.
      const bx = Math.abs(bridge.x - from.x),
        bz = Math.abs(bridge.z - from.z)
      assert.ok((bx === 24 && !bz) || (bz === 24 && !bx))
      const crossing = path.findIndex((pt) => Math.max(Math.abs(pt.x - from.x), Math.abs(pt.z - from.z)) >= 20)
      assert.ok(crossing > 0)
      assert.deepEqual(bridgeAhead(path.slice(crossing)), bridge)
      g.attacked = [i]
      g.remaining = 60
      g.enemies = []
      g.travel = Math.ceil(d / 10) + 3
      const follow = held({ follow: true })
      for (let step = 0; !inSector(p) && g.travel > 0 && step < 1500; step++) tick(g, follow, 0.025)
      assert.ok(inSector(p), JSON.stringify({ i, j, x: p.x, z: p.z, d, route: route(g, p).path.slice(0, 4) }))
      assert.equal(g.travel, 0)
      assert.equal(g.enemies.length, 60)
      assert.ok(g.earlyScrap > 0)
    }
}
console.log('Mandates, splash damage, split travel and all 400 town routes passed.')

assert.deepEqual(bridgeAhead([16.75, 16, 18, 20, 22, 24].map((x) => ({ x, z: 0 }))), { x: 24, z: 0 })

// Re-rendering the previous HUD frame while holding the stick across a
// horde clear used to combine sector 0 with positions relative to sector 19.
{
  const g = start()
  g.goal = 2
  for (const district of g.city.slice(1, -1)) district.walls.fill(0)
  g.enemies.length = 1
  const enemy = g.enemies[0]
  enemy.hp = 1
  enemy.armour = 0
  g.shots.push({ kind: 'bomb', owner: '0', from: { x: 0, z: 0 }, x: enemy.x, z: enemy.z, time: 0.01 })
  const old = hudFrame(g)
  const before = absolute(old, old.players[0])
  tick(g, held({ x: 1 }), 0.025)
  const current = hudFrame(g)
  assert.equal(current.sector, sectors.length - 1)
  assert.equal(current.players[0].kills, 1)
  assert.ok(current.players[0].moving && current.travel > 0)
  assert.deepEqual(absolute(old, old.players[0]), before)
  const after = absolute(current, current.players[0])
  assert.ok(after.x > before.x && after.x - before.x < 1)
  assert.equal(after.z, before.z)
  assert.ok(route(current, current.players[0]).length > 0)
  const invalid = route(old, current.players[0])
  assert.equal(invalid.path.length, 1)
  assert.deepEqual([invalid.dx, invalid.dz], [0, 0])
  assert.deepEqual(bridgeAhead(invalid.path), invalid.path[0])
}

// Travel removes the held Bomb button before the finger comes up.
// The stick should keep working and the next wave shouldn't auto-fire.
{
  const pad = controls(() => undefined)
  const button = {
    isConnected: true,
    setPointerCapture(id) {
      this.pointer = id
    },
    hasPointerCapture(id) {
      return this.pointer === id
    },
  }
  pad.move({ x: 1, z: 0 })
  pad.hold('Space', button, 2)
  assert.ok(pad.read().bomb)
  assert.ok(pad.read().bomb)
  button.isConnected = false
  const next = pad.read()
  assert.ok(next.x > 0 && !next.bomb)
  button.isConnected = true
  assert.equal(pad.read().bomb, false)
  pad.hold('Route', button, 3)
  assert.ok(pad.read().follow)
  button.pointer = undefined
  assert.equal(pad.read().follow, false)
}

// Tap requests carry a district and house, even from a co-op guest. Recheck
// the position, stock and damage on the host when the action arrives.
{
  const g = start(2, 'report', true)
  const guest = g.players[1]
  const front = g.other
  const sector = front.sector
  const h = sectors[sector].homes[0]
  front.walls[0] = 2
  g.kits = 2
  const tap = { type: 'repair', sector, house: 0 }
  act(g, guest.id, tap)
  assert.equal(g.kits, 2)
  guest.x = sectors[sector].x - sectors[g.sector].x + h.x + 2
  guest.z = sectors[sector].z - sectors[g.sector].z + h.z
  act(g, guest.id, { ...tap, sector: g.sector })
  act(g, guest.id, { ...tap, house: -1 })
  assert.equal(g.kits, 2)
  act(g, guest.id, tap)
  act(g, guest.id, tap)
  assert.equal(front.walls[0], 4)
  assert.equal(g.kits, 1)
  g.kits = 0
  front.walls[0] = 1
  act(g, guest.id, tap)
  assert.equal(front.walls[0], 1)
}

// Keep pickups and errands at the cleared district until the next spawn.
{
  const g = start(1, 'report', true)
  advance(g, 0.025)
  const p = g.players[0]
  const old = sectors[g.sector]
  const here = g.sector
  g.stun = 20
  g.introduced = true
  Object.assign(g.incident, { key: 'pages', delay: 0, pins: [{ x: 3, z: 0, icon: 'Page' }] })
  g.walls[0] = 1
  p.pin = 2
  g.bell = 2
  g.enemies = []
  advance(g, 0.025)
  assert.ok(g.travel > 0)
  const visit = (x, z) => {
    Object.assign(p, { x: old.x - sectors[g.sector].x + x, z: old.z - sectors[g.sector].z + z })
    advance(g, 0.05)
  }
  assert.equal(g.stops[0].sector, here)
  assert.equal(g.stops[0].pickups.length, 3)
  assert.equal(g.pickups.length, 1)
  visit(3, 0)
  assert.equal(g.armoury, true)
  visit(0, -7)
  visit(0, -7)
  assert.equal(p.bovrilShots, 3)
  assert.equal(g.stops[0].pickups.length, 2)
  for (const bag of [...g.stops[0].bags]) visit(bag.x, bag.z)
  assert.equal(g.city[here].walls[0], 4)
  visit(7, 0)
  assert.equal(p.storedBang, true)
  visit(-7, 0)
  assert.ok(p.dunk > 11)
  assert.equal(g.stops[0].pickups.length, 0)
  const { scrap, kits } = g
  visit(old.homes[2].x, old.homes[2].z)
  assert.equal(g.scrap, scrap + 2)
  assert.equal(g.kits, kits + 1)
  assert.equal(g.stops[0].assignments.length, 0)
  Object.assign(p, { x: 0, z: 0 })
  advance(g, 0.05)
  assert.equal(g.stops.length, 0)
  assert.ok(g.pulled > 0)
  assert.equal(p.storedBang, false)
  assert.equal(g.pickups[0].kind, 'van')
}
{
  const g = start(1, 'report', true)
  advance(g, 0.025)
  g.introduced = true
  Object.assign(g.incident, { key: 'print', delay: 0, code: [0, 1, 2] })
  g.enemies = []
  advance(g, 0.025)
  const incident = g.stops[0].incident
  const kits = g.kits
  for (const i of incident.code) send(g, 'event', eventButtons({ ...g, incident })[i])
  assert.equal(g.kits, kits + 1)
}
{
  const g = start(2, 'report', true)
  const a = sectors[g.sector],
    b = sectors[g.other.sector]
  Object.assign(g.players[1], { x: b.x - a.x, z: b.z - a.z })
  advance(g, 0.05)
  g.other.enemies = []
  advance(g, 0.025)
  assert.ok(g.other.resolved && !g.resolved)
  g.players[1].z -= 7
  advance(g, 0.05)
  assert.equal(g.players[1].bovrilShots, 3)
  assert.equal(g.players[0].bovrilShots, 0)
  assert.equal(g.stops.length, 1)
  g.enemies = []
  advance(g, 0.025)
  assert.equal(g.stops.length, 2)
  g.travel = 0.025
  advance(g, 0.025)
  assert.equal(g.stops.length, 0)
}
console.log('Cleared districts, shared pickups, mission handoff and bridge guidance passed.')
