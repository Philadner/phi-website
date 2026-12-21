import type { Game, Bill } from './engine'

export const issues = ['Housing', 'Safety', 'Jobs']
export const interests: Record<Bill, number> = {
  concentrate: 1,
  teaBreak: 2,
  masonry: 0,
  crater: 1,
  trebuchet: 2,
  double: 1,
  fast: 2,
  pierce: 1,
  daze: 1,
  doorstep: 0,
  design: 0,
  dialup: 0,
  ark: 0,
  light: 1,
  blue: 1,
  regress: 1,
  chicken: 1,
  glaze: 2,
  linux: 2,
  byod: 2,
  shorts: 2,
}
const names = [
  'Bell End',
  'Wall Street',
  'Olive Grove',
  'Twin Pines',
  'Babel Green',
  'Grape Hill',
  'Dial-up Docks',
  'King’s Court',
  'Kiln Bank',
  'Gerrard Vale',
  'Teddy Park',
  'Printer Row',
  'New Eden',
  'Jaywick',
  'Tullock End',
  'Oscar Quay',
  'Chicken Fields',
  'The Stacks',
  'Timmy Town',
  'Last Resort',
]
export const spacing = 40
// Six pairs across the square, north and south. Every lot has an opposite
// for the mirror horde, and a clear route from the central crossroads.
const plans = [
  [4, 4, 4, 4, 11, 4, 4, 11, 4, 11, 11, 4],
  [6, 3, 6, 3, 12, 3, 6, 11, 2, 11, 12, 6],
  [3, 6, 3, 6, 10, 5, 2, 12, 6, 12, 12, 2],
  [3, 4, 6, 5, 12, 6, 3, 11, 5, 11, 11, 2],
  [5, 6, 5, 6, 11, 2, 5, 12, 5, 12, 11, 2],
]
const positions = []
for (let z = -2; z <= 2; z++)
  for (let x = -2; x <= 2; x++) {
    if ((x || z) && Math.abs(x) + Math.abs(z) < 4) positions.push({ x: x * spacing, z: z * spacing })
  }
export const sectors = positions.map((pos, i) => {
  const v = plans[i % plans.length],
    style = Math.floor(i / plans.length)
  const pair = (j: number, s: number) => ({
    x: s * (v[2 * j] + (style === 1 ? 1 : style === 3 && j < 2 ? -1 : 0)),
    z: -(v[2 * j + 1] + (style >= 2 ? 1 : 0)),
  })
  const a = pair(0, -1),
    b = pair(1, 1)
  const outer = [pair(2, -1), pair(3, -1), pair(4, 1), pair(5, 1)]
  const invert = ({ x, z }: typeof a) => ({ x: -x, z: -z })
  return {
    ...pos,
    name: names[i],
    interest: (i * 7 + Math.floor(i / 5)) % 3,
    style: (i + style) % 5,
    homes: [a, b, invert(a), invert(b), ...outer, ...outer.map(invert)],
  }
})
export const attacksPerDay = (day: number) => Math.min(sectors.length, day + 2)
// Only the host draws the next target. Never send the party to a fallen
// district or back to an earlier fight in the same day.
export function randomSector(g: Game, exclude: number[]) {
  const pool = sectors.map((_, i) => i).filter((i) => !exclude.includes(i) && wallsAt(g, i).some(Boolean))
  return pool[Math.floor(Math.random() * pool.length)] ?? -1
}
export const majority = Math.floor(sectors.length / 2) + 1
export const newCity = () =>
  sectors.map((_, i) => ({
    walls: Array<number>(12).fill(4),
    anger: 0,
    rounds: 0,
    republican: false,
    base: 43 + ((i * 13) % 17),
    salvaged: [] as number[],
  }))
export const wallsAt = (g: Game, i: number) =>
  i === g.sector ? g.walls : i === g.other?.sector ? g.other.walls : g.city[i].walls
export const missing = (g: Game, i: number) => wallsAt(g, i).reduce((n, v) => n + 4 - Math.ceil(v), 0)
export function happiness(g: Game, i: number) {
  const s = g.city[i]
  return Math.max(0, Math.min(100, s.base - s.anger - missing(g, i)))
}
export const republican = (g: Game, i: number) => !wallsAt(g, i).some(Boolean) || happiness(g, i) < 30
export const votes = (g: Game) => g.city.reduce((sum, _, i) => sum + Number(!republican(g, i)), 0)
export function election(g: Game) {
  g.flips = []
  g.city.forEach((s, i) => {
    const red = republican(g, i)
    if (red !== s.republican) g.flips.push(i)
    s.republican = red
  })
  g.result = votes(g)
}
export function swing(g: Game, local: number, others = 0) {
  g.city.forEach((s, i) => {
    s.anger = Math.min(70, Math.max(-20, s.anger + (i === g.sector ? local : others)))
  })
}
export function passLaw(g: Game, b: Bill) {
  if (!g.policies.includes(b)) g.policies.push(b)
  g.city.forEach((s, i) => {
    if (sectors[i].interest === interests[b]) s.anger = Math.max(-20, s.anger - 3)
  })
}
export function moveDefence(g: Game, sector: number) {
  const origin = sectors[g.sector]
  const old = g.city[g.sector]
  old.walls = g.walls
  old.salvaged = g.salvaged
  g.sector = sector
  const next = g.city[g.sector]
  for (const p of g.players) {
    p.x += origin.x - sectors[g.sector].x
    p.z += origin.z - sectors[g.sector].z
  }
  g.walls = next.walls
  g.salvaged = next.salvaged
  g.priority = -1
}

export const civic = { x: 0, z: 0, name: 'Government office', homes: [] }
export const places = [...sectors, civic]
type Pos = { x: number; z: number }
const tiles = new Map(places.map((s, i) => [s.x * 1000 + s.z, i]))
export const inSector = (p: Pos) => Math.max(Math.abs(p.x), Math.abs(p.z)) <= 16.65
export function absolute(g: Game, p: Pos) {
  const s = sectors[g.sector]
  return { x: s.x + p.x, z: s.z + p.z }
}
export function location(x: number, z: number) {
  return tiles.get(Math.round(x / spacing) * spacing * 1000 + Math.round(z / spacing) * spacing) ?? -1
}
// The screen footprint is a diamond on the ground. Test both its axes and
// the district's axes so diagonal islands stay visible on wide screens.
export function detailSectors(pos: Pos, width: number, depth: number, tier: number) {
  const visible: number[] = []
  const fringe: { index: number; gap: number }[] = []
  const radius = 21 // includes rocks beyond the stepped shoreline
  const horizontal = width / 2
  const vertical = depth / 2 + 4 // allow for roofs and treetops above the ground
  const padding = [3, 10, 20][tier]
  for (let index = 0; index < sectors.length; index++) {
    const dx = sectors[index].x - pos.x,
      dz = sectors[index].z - pos.z
    const gap = Math.max(
      Math.abs(dx - dz) * Math.SQRT1_2 - horizontal - radius * Math.SQRT2,
      Math.abs(dx + dz) * Math.SQRT1_2 - vertical - radius * Math.SQRT2,
      (Math.max(Math.abs(dx), Math.abs(dz)) - radius) * Math.SQRT2 - horizontal - vertical,
    )
    if (gap <= 0) visible.push(index)
    else if (gap <= padding) fringe.push({ index, gap })
  }
  const preload = fringe
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 1 + 2 * tier)
    .map((v) => v.index)
  return { visible, preload }
}

// Hardware hints set the starting distance. Sustained gameplay frame times
// override them, including on browsers without deviceMemory. Give recovery
// twice as long as a slowdown to avoid repeatedly changing tiers.
export function sceneryBudget(cores: number, memory?: number) {
  let tier =
    (memory !== undefined && memory <= 2) || cores <= 4 ? 0 : cores >= 8 && (!memory || memory >= 8) ? 2 : 1
  let seconds = 0,
    frames = 0,
    fast = 0
  return (dt: number) => {
    if (dt <= 0 || dt > 0.25) return tier
    seconds += dt
    frames++
    if (seconds >= 2) {
      const average = seconds / frames
      fast = average < 0.02 ? fast + 1 : 0
      if (average > 0.029) tier = Math.max(0, tier - 1)
      if (fast >= 2) {
        tier = Math.min(2, tier + 1)
        fast = 0
      }
      seconds = frames = 0
    }
    return tier
  }
}
// Bridge decks meet the four cardinal streets. A player can slide along a
// shoreline to the next crossing but cannot dash through a stretch of water.
function passable(x: number, z: number, avoidLots: boolean) {
  const i = location(x, z)
  if (i < 0) return false
  const s = places[i]
  const dx = x - s.x,
    dz = z - s.z
  if (Math.abs(dx) > 16.65) return Math.abs(dz) <= 2.2 && location(s.x + Math.sign(dx) * spacing, s.z) >= 0
  if (Math.abs(dz) > 16.65) return Math.abs(dx) <= 2.2 && location(s.x, s.z + Math.sign(dz) * spacing) >= 0
  if (s === civic) return !(dx < -2.1 && dx > -15 && dz < -3 && dz > -13)
  return !avoidLots || !s.homes.some((h) => Math.abs(dx - h.x) < 1.74 && Math.abs(dz - h.z) < 1.74)
}
export function walk(g: Game, p: Pos, dx: number, dz: number) {
  const s = sectors[g.sector]
  let x = p.x + s.x,
    z = p.z + s.z
  if (passable(x + dx, z, false)) x += dx
  if (passable(x, z + dz, false)) z += dz
  p.x = x - s.x
  p.z = z - s.z
  return location(x, z)
}
// A reverse shortest-path field is shared by everyone going to the same
// sector. Costs are in tenths of a grid step. Diagonals cannot cut corners.
const side = 101
const centre = 50
const cell = (x: number, z: number) => (Math.round(z / 2) + centre) * side + Math.round(x / 2) + centre
const position = (code: number) => ({ x: ((code % side) - centre) * 2, z: (Math.floor(code / side) - centre) * 2 })
const nav = new Map<number, Int32Array>()
function directions(goal: number) {
  const cached = nav.get(goal)
  if (cached) return cached
  const distances = new Float64Array(side * side).fill(Infinity)
  const via = new Int32Array(side * side).fill(-1)
  const open: number[][] = []
  const target = places[goal]
  const root = cell(target.x, target.z)
  const valid = new Uint8Array(side * side)
  for (let i = 0; i < valid.length; i++) {
    const p = position(i)
    valid[i] = Number(passable(p.x, p.z, true))
  }
  distances[root] = 0
  open[0] = [root]
  for (let cost = 0; cost < open.length; cost++) {
    for (const i of open[cost] ?? []) {
      if (distances[i] !== cost) continue
      for (let u = -1; u <= 1; u++)
        for (let v = -1; v <= 1; v++) {
          if (!u && !v) continue
          const j = i + u + v * side
          const d = cost + (u && v ? 14 : 10)
          if (!valid[j] || d >= distances[j] || !valid[i + u] || !valid[i + v * side]) continue
          distances[j] = d
          via[j] = i
          ;(open[d] ??= []).push(j)
        }
    }
  }
  nav.set(goal, via)
  return via
}
export function route(g: Game, p: Pos, goal = g.sector) {
  const start = absolute(g, p)
  // Off-map positions have no grid cell. Don't steer toward a wrapped row
  // or dereference a missing waypoint while waiting for the next frame.
  if (location(start.x, start.z) < 0) return { path: [start], length: 0, dx: 0, dz: 0 }
  const target = sectors[goal],
    via = directions(goal)
  let current = cell(start.x, start.z)
  const root = cell(target.x, target.z)
  if (via[current] < 0 && current !== root) {
    let best = Infinity
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const k = cell(start.x, start.z) + a + b * side
        const pt = position(k)
        const d = Math.hypot(pt.x - start.x, pt.z - start.z)
        if (via[k] >= 0 && d < best) {
          current = k
          best = d
        }
      }
  }
  const path = [start]
  let length = 0
  while (current >= 0 && path.length < 300) {
    const pt = position(current),
      last = path[path.length - 1]
    length += Math.hypot(pt.x - last.x, pt.z - last.z)
    path.push(pt)
    if (inSector({ x: pt.x - target.x, z: pt.z - target.z })) break
    current = via[current]
  }
  let aim = path[1]
  for (const pt of path.slice(2, 10)) {
    const dx = pt.x - start.x,
      dz = pt.z - start.z,
      n = Math.ceil(Math.hypot(dx, dz))
    let visible = true
    for (let j = 1; j <= n; j++)
      if (!passable(start.x + (dx * j) / n, start.z + (dz * j) / n, true)) {
        visible = false
        break
      }
    if (!visible) break
    aim = pt
  }
  return { path, length, dx: aim.x - start.x, dz: aim.z - start.z }
}
// Route following steers around houses. The compass instead points to the
// far landing of the next bridge, even after the player crosses its midpoint.
export function bridgeAhead(path: Pos[]) {
  let crossing: Pos | undefined
  // The first sample is unsnapped. Just inside a bridge the grid sample
  // may still be on the near bank, which mustn't turn the arrow backwards.
  for (let i = 1; i < path.length; i++) {
    const pt = path[i]
    const district = places[location(pt.x, pt.z)]
    if (!district) continue
    if (!inSector({ x: pt.x - district.x, z: pt.z - district.z })) {
      crossing = pt
    } else if (crossing) {
      const dx = crossing.x - district.x,
        dz = crossing.z - district.z
      return Math.abs(dx) > Math.abs(dz)
        ? { x: district.x + Math.sign(dx) * 16, z: district.z }
        : { x: district.x, z: district.z + Math.sign(dz) * 16 }
    }
  }
  return path[path.length - 1]
}

export const bovril = 4
export const lootNames = ['3 scrap', 'Wall kit', '50 tickets', 'Running shoes', 'Bovril']
export function supplies(day: number, sector: number) {
  return sectors.flatMap((s, i) => {
    if (i === sector) return []
    // Two daily delivery stops. Raids can cut off a delivery.
    const k = (i + 3 * day) % 10 === 0 ? bovril : (i * 3 + day) % 4
    return [{ x: s.x + (i % 2 ? 0 : 7), z: s.z + (i % 2 ? -7 : 0), kind: k, sector: i }]
  })
}
