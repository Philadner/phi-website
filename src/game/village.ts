import { boroughs, grass, roofs } from './boroughs'
import { bovril, sectors, sceneryBudget, detailSectors, wallsAt } from './town'
import * as T from 'three'
import { soundstage } from './soundstage'
import { bovrilJar, bovrilVan } from './bovril'
import type { Story } from './story'
import { offsetFromFront, colours, flight, homes, type Game, type Point } from './engine'

const pi = Math.PI
const wood = '#774029'
const dark = '#392039'
const sun = '#ffdb60'
const cream = '#fff0b9'
const leaf = '#7abd42'
const tile = ['#ee5340', '#2784a7', '#ed8736', '#d83c44']

function hidesPlayer(h: Point, p: Point) {
  const x = h.x - p.x,
    z = h.z - p.z
  return x + z > 0 && x + z < 5 && Math.abs(x - z) < 2.7
}

// Build scenery in batches. One draw call per primitive, including the little flowers.
export function village(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-20, 20, 15, -15, 0.1, 160)
  const sky = new T.HemisphereLight(0xfff8ff, 0xffdeea, 1.65)
  const light = new T.DirectionalLight(0xffedba, 2.17)
  const sunOffset = new T.Vector3(-12, 24, 8).multiplyScalar(2)
  light.position.copy(sunOffset)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 110 })
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.normalBias = 0.035
  light.shadow.bias = -0.00035
  scene.add(sky, light)
  const shapes = {
    cube: new T.BoxGeometry(),
    pediment: new T.CylinderGeometry(0.5, 0.5, 1, 3)
      .rotateX(-pi / 2)
      .scale(2 / Math.sqrt(3), 4 / 3, 1)
      .translate(0, -1 / 6, 0),
    dome: new T.SphereGeometry(0.5, 24, 8, 0, pi * 2, 0, pi / 2),
    rib: new T.TorusGeometry(0.5, 0.009, 4, 16, pi),
    ripple: new T.PlaneGeometry().rotateX(-pi / 2),
    rock: new T.DodecahedronGeometry(0.55),
    pine: new T.ConeGeometry(0.5, 1, 8),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    slope: new T.CylinderGeometry(0.35, 0.5, 1, 8),
    ball: new T.IcosahedronGeometry(0.55, 1),
  }
  type Shape = keyof typeof shapes
  const material = new T.MeshStandardMaterial({ flatShading: true })
  const bright = new T.MeshBasicMaterial()
  const batches: T.InstancedMesh[] = []
  let seed = 918
  let scenery = true
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (a: string[]) => a[Math.floor(random() * a.length)]
  function model(build: () => void) {
    const root = new T.Group()
    const start = parts.length
    build()
    const items = parts.splice(start)
    for (const shape of Object.keys(shapes) as Shape[]) {
      for (const lit of [true, false]) {
        const instances = items.filter((item) => item.shape === shape && item.lit === lit)
        if (!instances.length) continue
        const mesh = new T.InstancedMesh(shapes[shape], lit ? material : bright, instances.length)
        mesh.castShadow = lit && scenery
        mesh.receiveShadow = lit
        instances.forEach(({ object, colour }, i) => {
          object.updateMatrix()
          mesh.setMatrixAt(i, object.matrix)
          mesh.setColorAt(i, new T.Color(colour))
        })
        root.add(mesh)
        batches.push(mesh)
      }
    }
    scene.add(root)
    return root
  }
  const parts: { object: T.Object3D; shape: Shape; colour: string; lit: boolean }[] = []
  function add(
    colour: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    shape: Shape = 'cube',
    lit = true,
  ) {
    const object = new T.Object3D()
    object.position.set(x, y, z)
    object.scale.set(w, h, d)
    parts.push({ object, shape, colour, lit })
    return object.rotation
  }
  function tree(x: number, z: number, size: number, fir: boolean) {
    add(wood, x, 0.54 * size, z, 0.3 * size, 1.15 * size, 0.3 * size, 'pole')
    if (fir) {
      for (let i = 0; i < 3; i++) {
        const w = size * (1.8 - i * 0.33)
        add(['#157364', '#189167', '#4eac59'][i], x, size * (1.35 + i * 0.6), z, w, 1.7 * size, w, 'pine')
      }
    } else {
      const red = random() < 0.36
      for (let i = 0; i < 4; i++) {
        const w = size * (i ? 1.48 : 1.84)
        add(
          red ? ['#f19126', '#eb6722', '#ffb42a', '#ffa822'][i] : ['#78b72e', '#4d9e26', '#a0cc32', '#93cd34'][i],
          x + Math.sin(i * 2) * size * 0.58,
          size * (i === 3 ? 2.4 : 1.8),
          z + Math.cos(i * 2) * size * 0.44,
          w,
          w * 1.14,
          w,
          'rock',
        ).y = i
      }
    }
  }
  function fence(x: number, z: number, alongX: boolean, count: number) {
    for (let i = 0; i <= count; i++) {
      const a = x + (alongX ? i : 0),
        b = z + (alongX ? 0 : i)
      add('#a95f33', a, 0.39, b, 0.18, 0.78, 0.18)
      add('#ffe5a1', a, 0.79, b, 0.19, 0.1, 0.19)
      if (i < count)
        for (const y of [0.3, 0.59])
          add(
            '#d48944',
            a + (alongX ? 0.5 : 0),
            y,
            b + (alongX ? 0 : 0.5),
            alongX ? 1 : 0.1,
            0.14,
            alongX ? 0.1 : 1,
          )
    }
  }
  const island = model(() => {
    // A stepped shoreline, with columns of exposed basalt under the turf.
    add('#67525b', 0, -1.09, 0, 20.3, 1.8, 20.3)
    add(leaf, 0, -0.2, 0, 20.5, 0.4, 20.5)
    for (let s = 0; s < 4; s++) {
      for (let i = -10; i <= 10; i++) {
        const offset = 10 + random() * 0.38
        const [x, z] = [
          [i, offset],
          [i, -offset],
          [offset, i],
          [-offset, i],
        ][s]
        const base = -random() * 0.3
        add(pick(['#78616a', '#856a69', '#765761', '#645366']), x, base - 1.2, z, 1.14, 2, 1.14, 'slope').y =
          random()
        add('#b57a47', x, base - 0.36, z, 1.2, 0.54, 1.2)
        add(pick([leaf, '#8fc942', '#79b743']), x, base - 0.06, z, 1.19, 0.26, 1.19)
        add('#95eee0', x * 1.05, -1.81, z * 1.05, 1.9, 0.1, 1.9, 'pole', false)
        if (random() < 0.28)
          add('#6495a1', x * 1.17, -1.7, z * 1.17, 1.4 * random() + 0.6, random() + 0.5, 1.3, 'rock')
      }
    }
    const dirt = '#e6b563'
    add(dirt, 0, 0.008, 0, 6.3, 0.035, 6.3, 'pole')
    for (const side of [-1, 1]) {
      add(dirt, side * 4.75, 0.005, 0, 9.5, 0.035, 1.8)
      add(dirt, 0, 0.005, side * 4.75, 1.8, 0.035, 9.5)
      for (let i = 0; i < 32; i++) {
        const a = i * 0.6 - 9.3,
          b = side * (0.8 + random() * 0.17)
        add(dirt, a, 0.014, b, 0.91, 0.036, 0.56, 'pole')
        add(dirt, b, 0.014, a, 0.56, 0.036, 0.91, 'pole')
      }
      for (const sign of [-1, 1]) {
        add(dirt, side * 4, 0.008, sign * 1.6, 1.35, 0.03, 2.6)
        fence(side * 5 - 1.5, sign * 8.15, true, 3)
        fence(side * 8.15, sign * 5 - 1.5, false, 3)
        for (let i = 0; i < 8; i++) {
          const a = 2 + (i % 4) * 2.26 + random() * 0.6,
            b = 8.6 + random() * 0.8
          tree(side * (i < 4 ? a : b), sign * (i < 4 ? b : a), 0.7 + random() * 0.84, i % 3 !== 1)
        }
        for (let i = 0; i < 5; i++) {
          const x = side * (7.8 + random() * 0.38),
            z = sign * (3.8 + i * 0.58)
          add(pick(['#389348', '#75b739', '#297952']), x, 0.44, z, 1, random() * 0.55 + 0.75, 0.98, 'rock')
        }
        for (let i = 0; i < 3; i++) {
          const x = side * (8 + random()),
            z = sign * (6.4 + random())
          add('#869495', x, 0.26, z, 0.8, 0.79, 1, 'rock').y = i
        }
        // Lampposts
        const x = side * 2.1,
          z = sign * 2.25
        add(wood, x, 0.9, z, 0.12, 1.8, 0.12)
        add(dark, x, 1.46, z, 0.42, 0.13, 0.42)
        add('#ffe473', x, 1.73, z, 0.32, 0.45, 0.32, 'cube', false)
        add('#693747', x, 2.1, z, 0.76, 0.39, 0.76, 'pine')
      }
    }
    for (let i = 0; i < 670; i++) {
      const x = random() * 19 - 9.5,
        z = random() * 19 - 9.5
      if (Math.abs(x) < 1.16 || Math.abs(z) < 1.16 || Math.hypot(x, z) < 3.1) {
        if (i % 3 === 0) add(pick(['#f6cc7b', '#dca458']), x, 0.044, z, 0.35, 0.03, 0.22, 'pole').y = i
        continue
      }
      if (i % 5 === 1) {
        add('#438b34', x, 0.11, z, 0.055, 0.23, 0.054)
        add(pick(['#fff5bc', '#ffeb43', '#fff3dd', '#fa6156']), x, 0.25, z, 0.16, 0.14, 0.16, 'rock')
      } else add(pick(['#97cd3f', '#a1d952', '#68ad3b']), x, 0.045, z, 0.22, 0.13, 0.13, 'rock').z = random()
    }
    // Landing stages
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++)
        add(i % 2 ? '#c37c41' : '#db9854', 0, 0.07, s * (9.6 + i * 0.48), 2.05, 0.18, 0.45)
      for (const x of [-0.94, 0.94])
        for (const z of [10.2, 12.8]) add(wood, x, -0.76, z * s, 0.22, 2.38, 0.22, 'pole')
    }
  })

  // Anchor the ripples to the world so loading a shoreline doesn't
  // change the water around other districts.
  const water = model(() => {
    for (let i = 0; i < 3200; i++) {
      const x = random() * 270 - 135,
        z = random() * 270 - 135
      add(
        pick(['#8ef1e5', '#68dcdd', '#b0f5df']),
        x,
        -1.86,
        z,
        0.2 + random() * 0.88,
        0.025,
        0.05 + random() * 0.055,
        'ripple',
        false,
      ).y = 0.76
    }
  })
  const streets = model(() => {
    for (const s of [-1, 1]) {
      const dirt = '#e6b563'
      add(dirt, s * 7.5, 0.045, 0, 1.8, 0.03, 24)
      add(dirt, 0, 0.045, s * 7.5, 24, 0.03, 1.8)
      for (let i = -11; i < 12; i++) {
        add('#f8c875', s * 7.5 + random() - 0.5, 0.067, i, 0.32, 0.02, 0.18, 'pole')
        add('#f8c875', i, 0.067, s * 7.5 + random() - 0.5, 0.32, 0.02, 0.18, 'pole')
      }
      for (const n of [-1, 1]) {
        fence(s * 4 - 1.5, n * 6.15, true, 3)
        tree(s * 11, n * 10, 1.42, false)
        tree(s * 10, n * 11, 1.05, true)
        for (let i = 0; i < 5; i++)
          add(i % 2 ? '#6caa38' : '#328944', s * (9.4 + i * 0.6), 0.42, n * 11.85, 0.88, 0.92, 0.87, 'rock')
        add(dirt, s * 11, 0.043, n * 2, 1.38, 0.03, 3.55)
        add(dirt, s * 4, 0.043, n * 9.1, 1.38, 0.03, 3.3)
      }
    }
  })

  function cottage(h: Point, i: number) {
    const place = (o: T.Group) => {
      o.position.set(h.x, 0, h.z)
      o.rotation.y = h.z < 0 ? 0 : pi
      return o
    }
    const walls = [0, 1, 2, 3].map((side) => {
      const wall = place(
        model(() => {
          add(cream, 0, 1, 1.15, 2.4, 1.96, 0.16)
          add(wood, -1.14, 1, 1.15, 0.2, 2, 0.21)
          for (const y of [0.2, 1.87]) add('#915033', 0, y, 1.25, 2.36, 0.17, 0.11)
          if (side === 0) {
            add(wood, 0, 0.75, 1.265, 0.97, 1.5, 0.12)
            add('#ae5a31', 0, 0.68, 1.34, 0.73, 1.35, 0.09)
            add(sun, 0.23, 0.69, 1.42, 0.11, 0.11, 0.11, 'ball')
            add('#b19679', 0, 0.09, 1.52, 1.25, 0.18, 0.47)
          } else {
            add(wood, 0, 1.06, 1.27, 1.14, 1.08, 0.09)
            add('#ffdb64', 0, 1.06, 1.33, 0.91, 0.84, 0.05, 'cube', false)
            add(wood, 0, 1.06, 1.38, 0.08, 0.87, 0.06)
            add(wood, 0, 1.06, 1.38, 0.91, 0.08, 0.06)
            add('#b16639', 0, 0.51, 1.4, 1.23, 0.22, 0.27)
            for (let j = -2; j <= 2; j++)
              add(j % 2 ? '#fb5f59' : '#82ae3c', j * 0.21, 0.68, 1.45, 0.22, 0.23, 0.23, 'rock')
          }
        }),
      )
      wall.rotation.y += (side * pi) / 2
      return wall
    })
    const roof = place(
      model(() => {
        add('#713644', 0, 2, 0, 3.15, 0.19, 3.15)
        for (let j = 0; j < 4; j++) {
          const size = 4.24 - j * 0.72
          add(tile[i % tile.length], 0, 2.27 + j * 0.32, 0, size, 0.68, size, 'slope').y = pi / 8
        }
        add('#91433a', 0, 3.51, 0, 1.08, 0.14, 1.08)
        add('#7a4240', 0.67, 3.39, -0.47, 0.49, 1.27, 0.49)
        add('#ffe1a6', 0.67, 4.05, -0.47, 0.65, 0.23, 0.65)
        add('#5c3342', 0.67, 4.18, -0.47, 0.4, 0.06, 0.4)
      }),
    )
    return { walls, roof }
  }
  const houses = homes.map(cottage)
  scenery = false
  renderer.shadowMap.autoUpdate = false
  let shadows = ''
  const smoke = homes.flatMap(() =>
    Array.from({ length: 3 }, () => model(() => add('#fff4d8', 0, 0, 0, 1, 1, 1, 'rock'))),
  )
  const actor = (colour: string, zombie = false, grape = false) =>
    model(() => {
      add('#453e51', 0, -0.02, 0, 1, 0.045, 0.78, 'pole')
      const skin = grape ? '#b457ed' : zombie ? '#8cdb55' : '#ffb576'
      for (const sign of [-1, 1]) {
        add(dark, sign * 0.18, 0.17, 0, 0.28, 0.34, 0.36)
        add(skin, sign * 0.45, 0.65, zombie ? 0.28 : 0, 0.22, 0.26, zombie ? 0.75 : 0.27)
      }
      add(colour, 0, 0.57, 0, 0.72, 0.65, 0.55)
      add(skin, 0, 1.13, 0, 0.94, 0.82, 0.81)
      for (const sign of [-1, 1]) {
        add(dark, sign * 0.22, 1.13, 0.42, 0.114, 0.17, 0.07, 'cube', false)
        if (zombie) add('#422144', sign * 0.23, 1.27, 0.43, 0.29, 0.065, 0.06).z = sign * 0.3
      }
      if (zombie) {
        add(dark, 0, 0.92, 0.426, 0.32, 0.08, 0.06)
        add(cream, 0.08, 0.92, 0.47, 0.075, 0.11, 0.033)
        if (grape) {
          for (let i = 0; i < 6; i++)
            add('#9031ce', Math.sin(i) * 0.42, 1.51, Math.cos(i) * 0.4, 0.55, 0.54, 0.55, 'ball')
          add(leaf, 0, 1.93, 0, 0.54, 0.22, 0.38, 'rock').z = 0.6
        } else add('#3b653e', -0.13, 1.54, 0, 0.6, 0.14, 0.66)
      } else {
        add('#532e35', 0, 1.17, -0.27, 1, 0.79, 0.48)
        add(colour, 0, 1.57, 0, 1.17, 0.42, 1.14, 'slope')
        add(colour, 0, 1.39, 0.39, 1.07, 0.13, 0.58)
        add('#fff2bf', 0, 1.62, 0.49, 0.25, 0.2, 0.06)
        add('#ffe575', 0, 0.8, 0, 0.84, 0.16, 0.65)
        add(colour, -0.23, 0.65, -0.54, 0.35, 0.14, 0.8).x = -0.41
      }
    })
  const heroes = colours.map((c) => actor(c))
  // Draw an unlit copy only at pixels occluded by the terrain. The normal
  // character pass then covers any self-overlap, leaving just the hidden part.
  const silhouette = new T.MeshBasicMaterial({ depthFunc: T.GreaterDepth, depthWrite: false })
  function outlineActor(group: T.Group, tint: string) {
    const body = group.children.find(
      (m) => m instanceof T.InstancedMesh && m.geometry === shapes.cube,
    ) as T.InstancedMesh
    const outline = body.clone()
    outline.material = silhouette
    outline.renderOrder = 1
    for (const part of group.children) part.renderOrder = 2
    for (let i = 0; i < outline.count; i++) outline.setColorAt(i, new T.Color(tint))
    group.add(outline)
    batches.push(outline)
    return group
  }
  heroes.forEach((group, i) => outlineActor(group, colours[i]))
  function enemyModel(colour: string, boss = false) {
    return outlineActor(actor(colour, true, boss), boss ? '#f797ff' : '#a3ea58')
  }
  // Repeat the model's part transforms in one batch per material/shape,
  // keeping the same number of draw calls for four zombies or two hundred.
  const prototype = enemyModel('#78517c')
  prototype.removeFromParent()
  const crowd = prototype.children.map((node) => {
    const source = node as T.InstancedMesh
    const parts = Array.from({ length: source.count }, (_, i) => {
      const matrix = new T.Matrix4(),
        color = new T.Color()
      source.getMatrixAt(i, matrix)
      source.getColorAt(i, color)
      return { matrix, color }
    })
    return { source, parts, mesh: source }
  })
  const zombie = new T.Object3D()
  const transform = new T.Matrix4()
  function prepareCrowd(size: number) {
    for (const group of crowd) {
      const { source, parts, mesh } = group
      const count = parts.length * size
      if (count > mesh.instanceMatrix.count || mesh === source) {
        if (mesh !== source) {
          scene.remove(mesh)
          mesh.dispose()
        }
        const capacity = parts.length * Math.max(32, 2 ** Math.ceil(Math.log2(size || 1)))
        const batch = new T.InstancedMesh(source.geometry, source.material, capacity)
        batch.renderOrder = source.renderOrder
        batch.receiveShadow = source.receiveShadow
        batch.frustumCulled = false
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
        for (let i = 0; i < capacity; i++) batch.setColorAt(i, parts[i % parts.length].color)
        scene.add(batch)
        group.mesh = batch
      }
      group.mesh.count = 0
      group.mesh.instanceMatrix.needsUpdate = true
    }
  }
  const grape = enemyModel('#632f95', true)
  const ball = () =>
    model(() => {
      add('#ff801a', 0, 0, 0, 0.85, 0.85, 0.85, 'ball')
      add(dark, 0, 0, 0, 0.93, 0.055, 0.93, 'pole')
      add(dark, 0, 0, 0, 0.93, 0.055, 0.93, 'pole').z = pi / 2
    })
  const bang = model(() => {
    add('#28e8ff', 0, 0, 0, 0.83, 0.83, 0.83, 'rock', false)
    add('#fff79b', 0, 0, 0, 1.26, 0.08, 1.26, 'pole', false).z = 0.34
  })
  const olive = model(() => {
    add(wood, 0, 0, 0, 0.09, 1.25, 0.09).z = -0.55
    for (const side of [-1, 1]) {
      add(side === 1 ? '#c2ec42' : leaf, side * 0.26, 0.19 + side * 0.15, 0, 0.45, 0.94, 0.27, 'rock', false).z =
        -side * 0.8
    }
  })
  const basketball = ball()
  const bags = homes.slice(0, 3).map(() =>
    model(() => {
      add('#873824', 0, 0.61, 0, 0.43, 0.31, 0.12)
      add('#eff2ed', 0, 0.34, 0, 0.84, 0.56, 0.43)
      for (const side of [-1, 1]) {
        add('#ed3443', 0, 0.34, side * 0.23, 0.13, 0.45, 0.06)
        add('#ed3443', 0, 0.34, side * 0.23, 0.45, 0.13, 0.06)
      }
    }),
  )
  const shots: { body: T.Group; burst: T.Group; kind: string }[] = []
  const pointer = model(() => {
    add('#ffea4c', 0, 0, 0, 0.58, 0.5, 0.58, 'pine', false).x = pi
  })
  const jars: T.Group[] = []
  const crates = sectors.map(() =>
    model(() => {
      add('#743e3d', 0, 0.56, 0, 1.52, 1.18, 1.52)
      add('#ffaa27', 0, 0.68, 0, 1.61, 0.84, 1.61)
      add('#ffe34b', 0, 1.24, 0, 1.69, 0.24, 1.69)
      add('#f4fff6', 0, 1.38, 0, 0.29, 0.1, 1.15)
      add('#f4fff6', 0, 1.39, 0, 1.15, 0.1, 0.29)
      for (const x of [-0.52, 0.52]) add('#7d4034', x, 0.61, 0, 0.17, 1.18, 1.66)
    }),
  )
  const ring = model(() => add('#fff8c2', 0, 0.09, 0, 1.48, 0.04, 1.48, 'pole', false))
  const crown = model(() => {
    add(sun, 0, 0, 0, 0.76, 0.23, 0.76, 'pole')
    for (let i = 0; i < 6; i++) add(sun, Math.sin(i) * 0.31, 0.16, Math.cos(i) * 0.31, 0.29, 0.41, 0.29, 'pine')
  })
  const ray = new T.Raycaster()
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function aim(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((2 * x) / canvas.clientWidth - 1, 1 - (2 * y) / canvas.clientHeight), camera)
    const hit = ray.ray.intersectPlane(ground, new T.Vector3())
    return hit ? { x: hit.x, z: hit.z } : undefined
  }
  // React owns the labels and their contents. Move them with the camera on
  // every frame, including frames between network snapshots and HUD updates.
  const anchors = new Map<HTMLElement, { point: Point; y: number }>()
  const projected = new T.Vector3()
  function position(node: HTMLElement, point: Point, y: number) {
    projected.set(point.x, y, point.z).project(camera)
    node.style.translate = ((projected.x + 1) * width) / 2 + 'px ' + ((1 - projected.y) * height) / 2 + 'px'
  }
  function anchor(point: Point, y: number) {
    let current: HTMLElement | null = null
    return (node: HTMLElement | null) => {
      if (current) anchors.delete(current)
      current = node
      if (node) {
        anchors.set(node, { point, y })
        position(node, point, y)
      }
    }
  }
  let width = 0,
    height = 0
  const target = new T.Vector3()
  let last = 0
  const focus = new T.Vector3()
  const city = boroughs(model, add)

  const decor = grass.map((_, k) =>
    model(() => {
      for (const s of [-1, 1])
        for (const d of [-1, 1]) {
          const x = 13.8 * s,
            z = 13.7 * d
          if (k === 1) {
            for (let j = 0; j < 4; j++) add('#f9fffe', x, 1.2 + j * 0.72, z, 4 - j * 0.6, 1.7, 4 - j * 0.6, 'pine')
          } else if (k === 2) {
            add(wood, x, 1.6, z, 1.83, 3.4, 1.83, 'slope')
            add('#d64354', x, 3.8, z, 2.35, 1.32, 2.35, 'pine')
            for (const r of [-1, 1]) add(cream, x, 2.63, z + 1, 0.35, 3.72, 0.23).z = r * 0.79
          } else if (k === 3) {
            for (let j = 0; j < 4; j++) {
              add('#342d49', x, 1.64, z, 0.24, 3.5, 0.24)
              add(
                j % 2 ? '#e45462' : '#ffb65b',
                x + ((j % 2) - 0.5) * 1.41,
                3 + j * 0.38,
                z,
                2.16,
                2.2,
                2.13,
                'rock',
              )
            }
          } else if (k === 4) {
            add('#8f5966', x, 1.7, z, 1.65, 3.46, 1.65, 'pole')
            add(cream, x, 2.44, z, 1.73, 0.75, 1.73, 'pole')
            add('#393053', x, 3.7, z, 2.1, 0.41, 2.1, 'pole')
            add(sun, x, 4.4, z, 1.31, 1.22, 1.31, 'pole', false)
            add('#275d93', x, 5.3, z, 2.33, 1, 2.33, 'pine')
          }
        }
    }),
  )
  const budget = sceneryBudget(
    navigator.hardwareConcurrency || 4,
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  )
  // All streets use the same models at every zoom. Keep prepared districts
  // detached until visible so they cost no animation or scene traversal.
  function district(copy: boolean) {
    const root = new T.Group()
    const attach = (source: T.Group) => {
      const group = copy ? source.clone() : source

      root.add(group)
      return group
    }
    return {
      root,
      index: -1,
      lastUsed: 0,
      island: attach(island),
      streets: attach(streets),
      decor: decor.map(attach),
      houses: houses.map((h) => ({ walls: h.walls.map(attach), roof: attach(h.roof) })),
      smoke: smoke.map(attach),
    }
  }
  const detail = [district(false)]
  function freeDistrict(slot: ReturnType<typeof district>) {
    slot.root.removeFromParent()
    slot.root.traverse((node) => {
      if (node instanceof T.InstancedMesh) node.dispose()
    })
  }
  scene.add(light.target)
  function showDistrict(
    slot: ReturnType<typeof district>,
    sector: number,
    origin: Point,
    g: Game | null,
    player: Point | undefined,
    t: number,
    intro: boolean,
    prepareOnly: boolean,
  ) {
    slot.lastUsed = t
    const { root, island, streets, decor, houses, smoke } = slot
    const s = sectors[sector]
    root.position.set(s.x - origin.x, 0, s.z - origin.z)
    const local = player && { x: player.x - root.position.x, z: player.z - root.position.z }
    const health = g && wallsAt(g, sector)
    island.scale.set(intro ? 1 : 1.6, 1, intro ? 1 : 1.6)
    streets.visible = !intro
    const { homes, style: k } = sectors[sector]
    if (slot.index !== sector) {
      slot.index = sector
      decor.forEach((node, i) => (node.visible = k === i))
      const turf = island.children[0] as T.InstancedMesh
      turf.setColorAt(1, new T.Color(grass[k]))
      turf.instanceColor!.needsUpdate = true
      houses.forEach(({ walls, roof }, i) => {
        const h = homes[i]
        // A cloned half-turn can be represented as rotations about X and Z.
        // Restore the Y turn before the floating-roof animation writes Z.
        roof.rotation.set(0, h.z < 0 ? 0 : pi, 0)
        for (const m of [...walls, roof]) {
          m.position.x = h.x
          m.position.z = h.z
        }
        const tiles = roof.children.find(
          (m) => m instanceof T.InstancedMesh && m.geometry === shapes.slope,
        ) as T.InstancedMesh
        for (let n = 0; n < tiles.count; n++)
          tiles.setColorAt(n, new T.Color(!sector ? tile[i % 4] : roofs[(k + (i % 2)) % 5]))
        tiles.instanceColor!.needsUpdate = true
      })
    }

    if (prepareOnly) return
    if (!root.parent) scene.add(root)
    houses.forEach(({ walls, roof }, i) => {
      const remaining = health?.[i] ?? 4
      const visible = !intro || i < 4
      walls.forEach((m, j) => {
        m.visible = visible && remaining > j
      })
      const behind = local && hidesPlayer(homes[i], local)
      roof.visible = visible && (intro || !behind)
      roof.position.y = remaining ? 0 : 0.52 + 0.23 * Math.sin(t * 3 + i)
      roof.rotation.z = remaining ? 0 : 0.12 * Math.sin(t * 2 + i)
      for (let j = 0; j < 3; j++) {
        const puff = smoke[i * 3 + j]
        puff.visible = roof.visible
        const u = (t * 0.36 + j / 3 + i * 0.17) % 1
        const s = homes[i].z < 0 ? 1 : -1
        puff.position.set(homes[i].x + s * 0.67 + u * u, 4.2 + u * 2.13 + roof.position.y, homes[i].z - s * 0.47)
        puff.scale.setScalar(0.45 * Math.sin(u * pi))
        puff.rotation.z = t + j
      }
    })
  }
  const stage = soundstage(renderer, model, add)
  const van = model(() => bovrilVan(add))
  stage.sign(van, 'BOVRIL', -0.72, 3.65, 0.89, 1.57, 0.55, '#fff3b5', '#c61527')
  stage.sign(van, 'BOVRIL', 0.17, 3.65, 0, 1.57, 0.55, '#fff3b5', '#c61527').rotation.y = Math.PI / 2
  // One live view plus up to two cleared fronts. Keep the old models visible
  // across the bridge, even if a teammate has already crossed it.
  const props = [{ van, bags, olive, basketball, bang }]
  function copyProp(source: T.Group) {
    const group = source.clone()
    group.traverse((node) => {
      if (node instanceof T.InstancedMesh) batches.push(node)
    })
    scene.add(group)
    return group
  }
  function drawSupplies(g: Game | null, intro: boolean, t: number) {
    while (props.length <= (g?.stops.length ?? 0))
      props.push({
        van: copyProp(van),
        bags: bags.map(copyProp),
        olive: copyProp(olive),
        basketball: copyProp(basketball),
        bang: copyProp(bang),
      })
    props.forEach(({ van, bags, olive, basketball, bang }, index) => {
      const supplies = index === 0 ? g : g?.stops[index - 1]
      const shiftItems = g && supplies ? offsetFromFront(g, supplies.sector) : { x: 0, z: 0 }
      const stop = supplies?.pickups.find((item) => item.kind === 'van')
      van.visible = intro ? index === 0 : !!stop
      van.position.set(
        intro ? 0.3 : shiftItems.x + (stop?.x ?? 0),
        0.03,
        intro ? 7.3 : shiftItems.z + (stop?.z ?? 0),
      )
      van.rotation.y = intro ? 0.19 : 0.23
      van.scale.setScalar(intro ? 1.18 : 0.71)
      bags.forEach((m, i) => {
        const item = supplies?.bags[i]
        m.visible = !!item && !intro
        if (item) m.position.set(item.x + shiftItems.x, 0.23 + 0.16 * Math.sin(t * 4), item.z + shiftItems.z)
        m.rotation.y = 0.72
      })
      for (const [kind, m] of [
        ['leaf', olive],
        ['ball', basketball],
        ['bang', bang],
      ] as const) {
        const item = supplies?.pickups.find((p) => p.kind === kind)
        m.visible = !!item && !intro
        if (item) m.position.set(item.x + shiftItems.x, 0.96 + Math.sin(t * 4) * 0.22, item.z + shiftItems.z)
        m.rotation.y = t * 2
      }
    })
  }
  function draw(
    g: Game | null,
    id: string,
    t: number,
    overview: boolean,
    story: Story | null,
    elapsed: number,
    town: boolean,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!h || !w) return
    // Menus and cinematics deliberately run at lower frame rates.
    const tier = budget(g?.phase === 'night' && !town && !g.cutaway && !document.hidden ? t - last : 0)
    const ratio = Math.min(devicePixelRatio, [1.15, 1.4, 1.65][tier])
    if (width !== w || height !== h || renderer.getPixelRatio() !== ratio) {
      width = w
      height = h
      renderer.setDrawingBufferSize(w, h, ratio)
    }
    if (g && town) {
      shadows = ''
      city.draw(renderer, g, w, h, t)
      last = t
      return
    }
    if (story && (g?.phase !== 'night' || g.cutaway > 0)) {
      shadows = ''
      stage.draw(story, t, elapsed, w, h)
      last = t
      return
    }
    const intro = !g || g.phase === 'lobby'
    const sector = intro ? 0 : g!.sector
    const local = g?.players.find((p) => p.id === id)
    drawSupplies(g, intro, t)
    const origin = sectors[sector]
    city.surround(scene, g)
    water.position.set(-origin.x, 0, -origin.z)
    let jarCount = 0
    crates.forEach((m, i) => {
      const item = g?.loot[i]
      m.visible = !!item && !intro && item.kind !== bovril
      if (!item || intro) return
      if (item.kind === bovril) {
        if (!jars[jarCount]) jars.push(model(() => bovrilJar(add, 0, 0, 0, 1.6)))
        m = jars[jarCount++]
        m.visible = true
      }
      m.position.set(item.x - sectors[sector].x, 0.42 + 0.19 * Math.sin(3 * t + i), item.z - sectors[sector].z)
    })
    for (let i = jarCount; i < jars.length; i++) jars[i].visible = false
    const wide = w / h > 1.12
    const span = intro
      ? wide
        ? Math.max(26, (49 * h) / w)
        : Math.max(26, (33 * h) / w)
      : overview
        ? Math.max(41, (50 * h) / w)
        : Math.max(25, (27 * h) / w)
    const turn = intro ? 0.68 + 0.05 * Math.sin(t * 0.25) : pi / 4
    const shift = intro && wide ? ((-span * w) / h) * 0.17 : 0
    const up = intro && !wide ? span * 0.185 : 0.22
    if (intro || !local || overview) target.set(Math.cos(turn) * shift, up, -Math.sin(turn) * shift)
    else {
      focus.set(local.x, 0.4, local.z)
      target.lerp(focus, target.distanceTo(focus) > 24 ? 1 : 1 - Math.exp(-12 * (t - last)))
    }
    last = t
    const pos = { x: target.x + origin.x, z: target.z + origin.z }
    const { visible, preload } = intro
      ? { visible: [0], preload: [] }
      : detailSectors(pos, (span * w) / h, (span * Math.hypot(54, 53)) / 53, tier)
    for (const slot of detail) if (!visible.includes(slot.index)) slot.root.removeFromParent()
    // Never evict an on-screen island. Prepare at most one speculative
    // district per frame, reusing the oldest spare buffers first.
    const wanted = [...visible, ...preload]
    let prepared = false
    for (const i of wanted) {
      const prepareOnly = !visible.includes(i)
      let slot = detail.find((v) => v.index === i)
      if (prepareOnly && slot) {
        slot.lastUsed = t
        continue
      }
      if (prepareOnly && prepared) continue
      if (!slot) {
        slot = detail.filter((v) => !wanted.includes(v.index)).sort((a, b) => a.lastUsed - b.lastUsed)[0]
        if (!slot) {
          slot = district(true)
          detail.push(slot)
        }
        prepared = true
      }
      showDistrict(slot, i, origin, g, local, t, intro, prepareOnly)
    }
    // Leave some time to reverse course before retiring excess buffers.
    const stale = detail.findIndex((slot, i) => i > 0 && !slot.root.parent && t - slot.lastUsed > 8)
    if (stale >= 0) freeDistrict(detail.splice(stale, 1)[0])
    // Keep the shadow camera on a small world grid. Crossing a bridge
    // used to move its entire coverage by a district in a single frame.
    const sx = intro ? 0 : Math.round(pos.x / 8) * 8 - origin.x
    const sz = intro ? 0 : Math.round(pos.z / 8) * 8 - origin.z
    light.target.position.set(sx, 0, sz)
    light.position.copy(light.target.position).add(sunOffset)
    const key = intro
      ? 'intro'
      : sx + '/' + sz + '/' + visible.map((i) => i + '-' + wallsAt(g!, i).map(Math.ceil).join('')).join('/')
    if (key !== shadows) {
      renderer.shadowMap.needsUpdate = true
      shadows = key
    }
    camera.position.set(54 * Math.sin(turn), intro ? 37 : 53, 54 * Math.cos(turn)).add(target)
    camera.lookAt(target)
    Object.assign(camera, {
      top: span / 2,
      bottom: -span / 2,
      left: (-span * w) / h / 2,
      right: (span * w) / h / 2,
    })
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const night = g?.phase === 'night'
    sky.color.set(night ? 0xb8caff : 0xfff8ff)
    sky.groundColor.set(night ? 0xaa8dd4 : 0xffdeea)
    light.color.set(night ? 0x8eacff : 0xffedba)
    light.intensity = night ? 1.82 : 2.17
    ring.visible = pointer.visible = crown.visible = false
    heroes.forEach((m, i) => {
      const p = g?.players[i]
      m.visible = intro ? i < 2 : !!p
      if (!m.visible) return
      const x = intro ? (i ? 1.35 : -0.55) : p!.x,
        z = intro ? (i ? -1.1 : 1) : p!.z
      m.position.set(x, 0.09 + Math.abs(Math.sin(t * (p?.moving ? 13 : 3))) * (p?.moving ? 0.2 : 0.05), z)
      m.rotation.y = intro ? 0.64 + Math.sin(t + i) * 0.35 : p!.angle
      m.rotation.z = p?.moving ? 0.13 * Math.sin(t * 15) : 0
      m.scale.setScalar(intro ? 1.42 : 1.03)
      if (!intro && p?.id === id) {
        ring.visible = pointer.visible = true
        pointer.position.set(x, 2.65 + Math.sin(t * 4) * 0.13, z)
        ring.position.set(x, 0, z)
      }
      if (!intro && p?.id === g?.mayor) {
        crown.visible = true
        crown.position.set(x, 2.06, z)
      }
    })
    const enemies = intro
      ? [
          { x: -1.7, z: -2, angle: 0.7, boss: false },
          { x: 5.9, z: 0.44, angle: -1.6, boss: false },
        ]
      : g!.enemies
    prepareCrowd(enemies.length)
    grape.visible = false
    enemies.forEach((e, i) => {
      const m = e.boss ? grape : zombie
      m.visible = true
      m.position.set(e.x, 0.05 + Math.abs(Math.sin(t * 6 + i)) * 0.1, e.z)
      m.rotation.y = e.angle
      m.rotation.z = 0.12 * Math.sin(t * 6 + i)
      const tag = 'tag' in e ? e.tag : ''
      m.scale.setScalar(
        tag === 'Giant'
          ? 4.75
          : tag === 'Tiny'
            ? 0.53
            : tag === 'Grape'
              ? 1.7
              : e.boss
                ? 1.68
                : intro
                  ? 1.24
                  : 0.95,
      )
      if (e.boss) return
      m.updateMatrix()
      for (const { mesh, parts } of crowd)
        for (const part of parts) {
          transform.multiplyMatrices(m.matrix, part.matrix)
          mesh.setMatrixAt(mesh.count++, transform)
        }
    })
    shots.forEach((s) => {
      s.body.visible = s.burst.visible = false
    })
    for (const shot of g?.shots ?? []) {
      const kind = shot.bovril ? 'bovril' : shot.kind
      let fx = shots.find((s) => s.kind === kind && !s.body.visible && !s.burst.visible)
      if (!fx) {
        const body =
          shot.kind === 'zombie'
            ? actor('#78517c', true)
            : shot.kind === 'ball'
              ? ball()
              : model(() => {
                  if (shot.bovril) return bovrilJar(add, 0, -0.55, 0, 0.86)
                  add(shot.kind === 'sprout' ? leaf : dark, 0, 0, 0, 0.62, 0.62, 0.62, 'ball')
                  add(wood, 0, 0.35, 0, 0.08, 0.28, 0.08)
                  add(sun, 0, 0.51, 0, 0.2, 0.2, 0.2, 'rock', false)
                })
        const burst = model(() => {
          for (let j = 0; j < 14; j++)
            add(
              shot.kind === 'bang' ? '#48edff' : j % 2 ? sun : shot.bovril ? '#dc2437' : '#ff8030',
              Math.cos(j * 0.45),
              0.34 + random() * 0.62,
              Math.sin(j * 0.45),
              0.34,
              0.36,
              0.33,
              'rock',
              false,
            )
        })
        fx = { body, burst, kind }
        shots.push(fx)
      }
      const { body, burst } = fx
      body.visible = shot.time > 0
      burst.visible = !body.visible
      const u = Math.max(0, 1 - shot.time / flight)
      body.position.set(
        shot.from.x * (1 - u) + shot.x * u,
        1 + 3 * Math.sin(u * pi),
        shot.from.z * (1 - u) + shot.z * u,
      )
      body.rotation.z = u * 6
      burst.position.set(shot.x, 0, shot.z)
      burst.scale.setScalar(
        -shot.time *
          (shot.kind === 'bang'
            ? Math.min(45, (shot.radius ?? 12) * 3)
            : shot.bovril
              ? g?.policies.includes('concentrate')
                ? 16
                : 12
              : 8),
      )
    }
    for (const [node, { point, y }] of anchors) position(node, point, y)
    renderer.render(scene, camera)
  }
  return {
    draw,
    aim,
    pickSector: city.pick,
    anchor,
    dispose() {
      anchors.clear()
      stage.dispose()
      detail.slice(1).forEach(freeDistrict)
      for (const { mesh, source } of crowd) if (mesh !== source) mesh.dispose()
      batches.forEach((m) => m.dispose())
      Object.values(shapes).forEach((shape) => shape.dispose())
      light.shadow.dispose()
      silhouette.dispose()
      material.dispose()
      bright.dispose()
      renderer.dispose()
    },
  }
}
