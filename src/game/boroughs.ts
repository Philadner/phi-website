import * as T from 'three'
import { capitol, grounds } from './capitol'
import { sectors, spacing, republican, wallsAt } from './town'
import type { Game } from './engine'
import type { Model, Add } from './soundstage'

export const grass = ['#87c440', '#82cdb7', '#edb94b', '#b4d460', '#72b688']
export const roofs = ['#fa5c40', '#2a70b1', '#8e4371', '#18a28c', '#ee7934']
const wood = '#954831',
  ivory = '#fff4c7',
  dark = '#513351'
const dirs = [-1, 1]
function frameTown(camera: T.OrthographicCamera, w: number, h: number) {
  const span = Math.max((225 * h) / w, (170 * h) / Math.max(120, h - (h <= 520 ? 168 : 232)), 247)
  camera.position.set(27, 290, 215)
  camera.lookAt(0, 0, 0)
  Object.assign(camera, {
    top: span * 0.5 - ((w <= 620 && h > 520 ? 0 : 26) * span) / h,
    bottom: -span * 0.5 - ((w <= 620 && h > 520 ? 0 : 26) * span) / h,
    left: (-span * w) / h / 2,
    right: (span * w) / h / 2,
  })
  camera.updateProjectionMatrix()

  camera.updateMatrixWorld()
  return h / span
}
// Use the map's orthographic projection for the DOM text and keyboard targets.
export function projectTown(w: number, h: number) {
  const camera = new T.OrthographicCamera()
  frameTown(camera, w, h)
  return ({ x, z }: { x: number; z: number }) => {
    const point = new T.Vector3(x, 1, z).project(camera)
    return { left: ((1 + point.x) * w) / 2, top: ((1 - point.y) * h) / 2 }
  }
}
export function townLabels(w: number, h: number) {
  const camera = new T.OrthographicCamera()
  const scale = frameTown(camera, w, h)
  const width = spacing * 0.91 * scale
  return [...sectors, { x: 0, z: 0, name: 'Office' }].map(({ x, z, name }) => {
    const point = new T.Vector3(x, 0, z + 8).project(camera)
    return {
      name,
      style: {
        left: ((point.x + 1) * w) / 2,
        top: ((1 - point.y) * h) / 2,
        maxWidth: width,
        fontSize: Math.max(9, Math.min(16, width * 0.17)),
      },
    }
  })
}
export function boroughs(model: Model, add: Add) {
  const root = new T.Group()
  const map = new T.Scene()
  const camera = new T.OrthographicCamera(-110, 110, 110, -110, 0.1, 700)
  const sunlight = new T.DirectionalLight(0xffe9b5, 2.45)
  sunlight.position.set(-10, 20, 12)
  map.add(sunlight, new T.HemisphereLight(0xfffaff, 0xfdd6ad, 1.63))
  const block = (fn: () => void, x = 0, z = 0) => {
    const m = model(fn)
    root.add(m)
    m.position.set(x, 0, z)
    return m
  }
  const tiles = sectors.map(({ x, z, style }, index) =>
    block(
      () => {
        add('#795257', 0, -1.3, 0, 34, 2.1, 34)
        add(grass[style], 0, -0.19, 0, 34.2, 0.52, 34.2)
        for (const s of dirs) {
          add('#f5cb87', 0, 0.11, s * 7.6, 28, 0.08, 1.25)
          add('#f5cb87', s * 7.6, 0.11, 0, 1.25, 0.08, 28)
          for (let i = -15; i <= 15; i += 3) {
            for (let a = 0; a < 2; a++) {
              if (!i || (i + index + 8 * a) % 5 === 0) continue
              const u = a ? i : s * 15,
                v = a ? s * 15 : i
              const h = 2 + ((i * i + index + a) % 4) * 0.54
              add(wood, u, 0.9, v, 0.64, 1.8, 0.64)
              add(
                ['#378f4d', '#319369', '#eb6543', '#96c53b', '#19584d'][style],
                u,
                h * 0.6 + 1,
                v,
                2.88,
                h,
                2.88,
                style === 4 ? 'pine' : 'slope',
              )
              add(
                style === 1 ? ivory : ['#78bb45', '#a7e4dc', '#ffb548', '#b0ce44', '#4da64d'][style],
                u,
                h + 1,
                v,
                2.23,
                1.4,
                2.23,
                'pine',
              )
              add('#508453', u + 0.4, 0.09, v - 0.28, 2.58, 0.03, 2.39, 'pole')
              for (const side of [-1, 1]) {
                add('#629743', u + side, 0.32, v + side * 0.67, 0.79, 0.67, 0.72, 'rock')
                add(side === 1 ? '#ffcb36' : '#fff5cd', u + side, 0.65, v + side * 0.67, 0.28, 0.28, 0.28, 'rock')
              }
            }
          }
        }
        add('#f5cb87', 0, 0.13, 0, 2.2, 0.08, 34.3)
        add('#f5cb87', 0, 0.13, 0, 34.3, 0.08, 2.2)
        for (let j = -16; j <= 16; j++) {
          const a = Math.cos(j * 4.3) * 0.8,
            b = Math.sin(j * 2.5) * 0.9
          add('#efb968', j, 0.18, b, 0.35, 0.025, 0.23, 'pole')
          add('#ffe3a1', a, 0.18, j, 0.22, 0.025, 0.29, 'pole')
        }
      },
      x,
      z,
    ),
  )
  // Batch the cottages separately so a ruined lot can collapse its walls
  // without touching the trees and roads in the terrain batch.
  const streets = sectors.map(({ x, z, homes, style }, index) =>
    block(
      () => {
        for (const [j, h] of homes.entries()) {
          const roof = roofs[(style + (j % 2)) % 5]
          const height = 2 + ((index + j) % 3) * 0.14
          add('#536842', h.x + 0.39, 0.19, h.z - 0.35, 3.2, 0.035, 3.1)
          add(ivory, h.x, height / 2, h.z, 2.54, height, 2.54)
          add(wood, h.x, 0.9, h.z + 1.32, 1.09, 1.78, 0.14)
          add('#bd6b3b', h.x, 0.83, h.z + 1.41, 0.83, 1.59, 0.08)
          add('#ffdb63', h.x + 0.23, 0.82, h.z + 1.48, 0.13, 0.13, 0.13)
          for (const a of dirs) {
            add(wood, h.x + 1.24 * a, height / 2, h.z + 1.28, 0.17, height, 0.15)
            add(wood, h.x + 1.28, height / 2, h.z + 1.24 * a, 0.16, height, 0.17)
          }
          add(wood, h.x + 1.33, 1.18, h.z, 0.16, 1.14, 1.26)
          add('#ffe469', h.x + 1.43, 1.18, h.z, 0.08, 0.89, 1.03)
          add(wood, h.x + 1.48, 1.18, h.z, 0.04, 0.92, 0.09)
          add(wood, h.x + 1.49, 1.18, h.z, 0.04, 0.09, 1.08)
          add('#a94433', h.x + 1.44, 0.62, h.z, 0.39, 0.22, 1.34)
          for (let k = -2; k <= 2; k++)
            add(k % 2 ? '#ff6952' : '#72af42', h.x + 1.52, 0.78, h.z + k * 0.23, 0.21, 0.25, 0.21)
          add(dark, h.x, height, h.z, 3.14, 0.21, 3.14)
          for (let k = 0; k < 4; k++) {
            const size = 4.32 - k * 0.74
            add(roof, h.x, height + 0.26 + 0.33 * k, h.z, size, 0.69, size, 'slope').y = Math.PI / 8
          }
          add('#783f39', h.x + 0.71, height + 1.26, h.z - 0.45, 0.54, 1.71, 0.54)
          add(ivory, h.x + 0.71, height + 2.08, h.z - 0.45, 0.73, 0.22, 0.73)
        }
      },
      x,
      z,
    ),
  )
  const bridges = block(() => {
    for (const { x, z } of [...sectors, { x: 0, z: 0 }]) {
      for (const [dx, dz] of [
        [spacing, 0],
        [0, spacing],
      ]) {
        if ((x + dx || z + dz) && !sectors.some((q) => q.x === x + dx && q.z === z + dz)) continue
        const u = x + dx / 2,
          v = z + dz / 2
        add('#d98946', u, -0.14, v, dx ? 7 : 5.4, 0.5, dz ? 7 : 5.4)
        for (let k = -3; k <= 3; k++) {
          add(
            k % 2 ? '#b88044' : '#e0a261',
            u + (dx ? k : 0),
            0.155,
            v + (dz ? k : 0),
            dx ? 0.94 : 5,
            0.11,
            dz ? 0.94 : 5,
          )
        }
        for (const s of dirs)
          add(wood, u + (dz ? 2.56 * s : 0), 0.38, v + (dx ? 2.56 * s : 0), dx ? 7 : 0.28, 0.78, dz ? 7 : 0.28)
      }
    }
  })
  const gardens = block(() => grounds(add))
  const office = block(() => capitol(add))
  const mapPlaza = block(() => {
    add(wood, 0, -1.2, 0, 34, 2.1, 34)
    add('#73c77c', 0, -0.15, 0, 34, 0.4, 34)
    for (const i of dirs) add(ivory, 0, 0.1, 0, i < 0 ? 34 : 5, 0.12, i < 0 ? 5 : 34)
  })
  for (const group of [office, gardens]) {
    for (const mesh of group.children) mesh.castShadow = mesh.receiveShadow
  }
  const beacon = block(() => {
    for (const i of dirs) {
      add('#ffdb4c', i * 16.8, 1, 0, 0.68, 1, 34, 'cube', false)
      add('#ffdb4c', 0, 1, i * 16.8, 34, 1, 0.68, 'cube', false)
    }
    add('#ffdf41', 0, 14, 0, 11, 3, 11, 'pole', false)
    add(dark, 0, 16, 0, 1.8, 0.9, 4, 'cube', false)
    add(dark, 0, 16, 3.4, 1.8, 0.9, 1.5, 'cube', false)
  })
  const flags = sectors.map(({ x, z }) =>
    block(
      () => {
        add(dark, 0, 3, 0, 0.45, 6, 0.45)
        add('#d61137', 0, 7, 0, 13, 9, 9, 'pole', false)
        add(ivory, 0, 11.65, 0, 6, 0.65, 6, 'cube', false).y = Math.PI / 4
      },
      x,
      z,
    ),
  )
  const buildings = streets.map((tile, i) =>
    tile.children.map((node) => {
      const mesh = node as T.InstancedMesh
      return { mesh, base: mesh.instanceMatrix.clone(), stride: mesh.count / sectors[i].homes.length }
    }),
  )
  const matrix = new T.Matrix4()
  const previous = sectors.map(() => -1)
  function update(g: Game) {
    buildings.forEach((parts, i) => {
      const walls = wallsAt(g, i)
      const mask = walls.reduce((n, v, j) => (v ? n : n | (1 << j)), 0)
      if (previous[i] === mask) return
      previous[i] = mask
      walls.forEach((w, j) => {
        for (const { mesh, base, stride } of parts) {
          for (let n = j * stride; n < (j + 1) * stride; n++) {
            matrix.fromArray(base.array, n * 16)
            if (!w && mesh.geometry === parts[0].mesh.geometry && n % stride > 0 && n % stride < stride - 3)
              matrix.scale(new T.Vector3(1, 0.03, 1)).setPosition(matrix.elements[12], 0.23, matrix.elements[14])
            mesh.setMatrixAt(n, matrix)
          }
          mesh.instanceMatrix.needsUpdate = true
        }
      })
    })
    flags.forEach((m, i) => (m.visible = republican(g, i)))
  }
  function surround(scene: T.Scene, g: Game | null) {
    if (!g || g.phase === 'lobby') {
      root.removeFromParent()
      return
    }
    if (root.parent !== scene) scene.add(root)
    const s = sectors[g.sector]
    root.position.set(-s.x, 0, -s.z)
    gardens.visible = true
    mapPlaza.visible = false
    office.scale.setScalar(1)
    office.position.set(-8.55, 0, -8)
    // The simplified island models belong exclusively to the overhead map.
    beacon.visible = false

    tiles.forEach((m, i) => {
      m.visible = streets[i].visible = false
    })
    flags.forEach((m) => (m.visible = false))
    bridges.visible = true
  }
  function draw(renderer: T.WebGLRenderer, g: Game, w: number, h: number, time: number) {
    if (root.parent !== map) map.add(root)
    root.position.set(0, 0, 0)
    tiles.forEach((m, i) => {
      m.visible = streets[i].visible = true
    })
    beacon.visible = true
    gardens.visible = false
    mapPlaza.visible = true
    office.position.set(0, 0, 0)
    office.scale.setScalar(1.82)
    const s = sectors[g.phase === 'night' ? g.sector : g.nextSector]
    beacon.position.set(s.x, 0.42 * Math.sin(3 * time), s.z)
    update(g)
    frameTown(camera, w, h)
    renderer.render(map, camera)
  }
  const ray = new T.Raycaster()
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function pick(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera)
    const point = ray.ray.intersectPlane(ground, new T.Vector3())
    if (!point) return -1
    if (Math.max(Math.abs(point.x), Math.abs(point.z)) < 18) return -2
    return sectors.findIndex((s) => Math.max(Math.abs(s.x - point.x), Math.abs(s.z - point.z)) < 19)
  }
  return { draw, surround, pick }
}
