import * as T from 'three'
import { bovrilJar } from './bovril'
import { shotAt, type Story, type SetName } from './story'

type Shape = 'cube' | 'rock' | 'pole' | 'slope' | 'ball' | 'pine' | 'pediment' | 'dome' | 'rib'
export type Add = (
  colour: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h?: number,
  d?: number,
  shape?: Shape,
  lit?: boolean,
) => T.Euler
export type Model = (build: () => void) => T.Group
const ink = '#231c35',
  gold = '#ffbe43',
  paper = '#fff0c9',
  oak = '#a45030',
  walnut = '#592a2a',
  navy = '#242340',
  red = '#e84041',
  blue = '#2768d9'
const sides = [-1, 1]
const pi = Math.PI
const ease = (v: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3)

// Each set is built on its first cut. The island and the sets share the renderer,
// primitive buffers and instanced materials, but have independent lights and cameras.
export function soundstage(renderer: T.WebGLRenderer, model: Model, add: Add) {
  const camera = new T.OrthographicCamera(-5, 5, 3, -3, 0.1, 90)
  const sets = new Map<SetName, ReturnType<typeof build>>()
  const signs: T.MeshBasicMaterial[] = []
  const plane = new T.PlaneGeometry()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function sign(
    parent: T.Object3D,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    colour = paper,
    bg = ink,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = Math.max(64, Math.round((768 * h) / w))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = colour
    ctx.font = '900 ' + Math.round(canvas.height * 0.72) + 'px "Lilita One",sans-serif'
    ctx.fillText(text, 384, canvas.height * 0.53, 716)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    const mat = new T.MeshBasicMaterial({ map: texture })
    signs.push(mat)
    const plate = new T.Mesh(plane, mat)
    plate.position.set(x, y, z)
    plate.scale.set(w, h, 1)
    parent.add(plate)
    return plate
  }
  function build(name: SetName) {
    const scene = new T.Scene()
    const outdoor = name === 'park',
      office = name === 'office',
      campaign = name === 'campaign'
    const court = name === 'court',
      den = name === 'den',
      studio = name === 'studio',
      garage = name === 'garage'
    const bg = campaign
      ? '#922838'
      : office
        ? '#135666'
        : court
          ? '#863947'
          : den
            ? '#353666'
            : studio
              ? '#163582'
              : garage
                ? '#287a83'
                : '#70ced8'
    scene.background = new T.Color(bg)
    const key = new T.DirectionalLight(court ? 0xffdeba : 0xfff1db, 2.18)
    key.position.set(-5, 10, 7)
    key.castShadow = true
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 32 })
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.022
    const rim = new T.DirectionalLight(den ? 0x6fefff : 0xffcf93, 1.48)
    rim.position.set(4, 5, -5)
    scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffc6cd, 1.5))
    const movers: ((clock: number, actor: number, talk: boolean, beatTime: number) => void)[] = []
    function prop(create: () => void, x = 0, y = 0, z = 0, parent: T.Object3D = scene) {
      const node = model(create)
      node.position.set(x, y, z)
      node.traverse((m) => {
        if (m instanceof T.InstancedMesh) m.castShadow = m.receiveShadow
      })
      parent.add(node)
      return node
    }
    function plant(x: number, z: number) {
      add('#dc6b3e', x, 0.52, z, 0.9, 1, 0.9, 'slope').x = pi
      add('#ff9654', x, 0.98, z, 1, 0.16, 1, 'pole')
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4
        const leaf = add(
          i % 2 ? '#54c65d' : '#199f70',
          x + 0.28 * Math.cos(a),
          1.51 + (i % 3) * 0.2,
          z + 0.28 * Math.sin(a),
          0.4,
          1.45,
          0.44,
          'rock',
        )
        leaf.z = -Math.cos(a) * 0.61
        leaf.x = Math.sin(a) * 0.61
      }
    }
    function panel(x: number, y: number, z: number, w: number, h: number, c: string) {
      add(ink, x, y, z, w + 0.18, h + 0.18, 0.2)
      add(c, x, y, z + 0.13, w, h, 0.1, 'cube', false)
    }
    function desk(x: number, y: number, z: number, w: number, c: string, trim: string) {
      add(c, x, y / 2, z, w, y, 1.23)
      add(trim, x, y - 0.16, z, w + 0.14, 0.12, 1.32)
      add(c, x, y, z, w + 0.28, 0.2, 1.5)
      add(trim, x, 0.25, z, w + 0.12, 0.13, 1.32)
      for (const s of sides) add(trim, x + s * (w / 2 - 0.21), y / 2, z + 0.63, 0.1, y - 0.45, 0.09)
    }
    function windowAt(x: number) {
      panel(x, 3.6, -4.3, 3, 4.4, den ? '#28226a' : '#7ce1e7')
      for (let j = 0; j < 7; j++) {
        const height = 0.6 + ((j * 7) % 5) * 0.3
        add(den ? '#141742' : '#55aece', x - 1.22 + 0.4 * j, 1.4 + height / 2, -4.06, 0.41, height, 0.08)
        for (let i = 0; i < 3; i++)
          add(paper, x - 1.22 + 0.4 * j, 1.5 + i * 0.2, -4, 0.19, 0.1, 0.02, 'cube', false)
      }
      for (const s of [-1, 0, 1]) add(navy, x + 1.48 * s, 3.6, -3.98, 0.13, 4.6, 0.22)
      add(navy, x, 3.74, -3.95, 3.1, 0.13, 0.21)
      add(paper, x, 1.4, -3.9, 3.3, 0.15, 0.6)
    }
    prop(() => {
      const floor = outdoor ? '#e58b50' : court ? '#ac5b34' : studio ? '#383368' : den ? '#504a73' : '#8794a2'
      add(floor, 0, -0.22, 0, 50, 0.4, 45)
      for (let i = -14; i <= 14; i++) {
        add(ink, i * 1.4, -0.012, 0, 0.022, 0.012, 30)
        add(ink, 0, -0.012, i * 1.4, 40, 0.012, 0.022)
      }
      if (!outdoor) {
        add(bg, 0, 5, -4.69, 44, 14, 0.45)
        for (let i = -12; i <= 12; i++) {
          add(court ? walnut : navy, i * 1.5, 4.6, -4.42, 0.06, 9, 0.06)
        }
        add(court ? oak : navy, 0, 0.75, -4.32, 40, 1.5, 0.29)
        add(court ? gold : paper, 0, 1.52, -4.26, 40, 0.09, 0.4)
        add(ink, 0, 6.5, -4.25, 40, 0.3, 0.5)
      }
      if (court) {
        add('#91213b', 0, 0.01, 1, 6, 0.05, 11)
        for (const s of sides) {
          add(gold, s * 2.8, 0.05, 1, 0.06, 0.03, 11)
          for (let j = 0; j < 5; j++)
            add(j % 2 ? '#ae133b' : '#df3549', s * (2.6 + j * 0.41), 4.2, -4, 0.65, 6, 0.47, 'pole')
          for (const x of [2.3, 5.1, 8]) {
            add('#ffd795', s * x, 3, -3.45, 0.58, 6, 0.58, 'pole')
            for (const y of [0.4, 0.68, 5.64, 5.9])
              add(y > 0.5 && y < 5.8 ? gold : paper, s * x, y, -3.45, 0.95, 0.2, 0.95)
          }
          add(walnut, s * 4.55, 0.4, 1.3, 2.4, 0.8, 5)
          for (let i = 0; i < 7; i++) add(oak, s * (3.4 + 0.37 * i), 0.92, 3, 0.18, 1.8, 0.22)
          add(walnut, s * 4.55, 1.9, 3, 2.6, 0.22, 0.42)
        }
        // Brass scales on the judge's seal.
        for (const [z, r, c] of [
          [-4.04, 2.5, gold],
          [-3.93, 2.22, '#6f2638'],
        ] as const)
          add(c, 0, 4.72, z, r, 0.16, r, 'pole').x = pi / 2
        add(gold, 0, 4.74, -3.81, 0.1, 1.48, 0.07)
        add(gold, 0, 5.08, -3.78, 1.53, 0.09, 0.07)
        add(gold, 0, 4.1, -3.72, 0.68, 0.12, 0.09)
        for (const s of sides) {
          for (const b of sides) add(gold, s * 0.63 + b * 0.12, 4.82, -3.76, 0.035, 0.55, 0.05).z = b * 0.43
          add(gold, s * 0.63, 4.53, -3.74, 0.67, 0.16, 0.36, 'slope').x = pi
        }
        desk(-0.88, 2.03, -1, 4.5, walnut, gold)
        add(oak, -0.88, 2.96, -2.55, 1.8, 2.4, 0.45)
        add('#c82f42', -0.88, 2.96, -2.28, 1.45, 2.1, 0.15)
        add(oak, -2, 2.2, -0.66, 0.59, 0.12, 0.59, 'pole')
        desk(1.65, 1.02, 1.7, 2.4, oak, '#f4a344')
        for (let j = 0; j < 4; j++) add(paper, 1.96, 1.14 + 0.025 * j, 1.68, 0.63, 0.025, 0.58).y = j * 0.16
        plant(-4.3, -1.7)
      } else if (studio) {
        panel(0, 3.9, -4.1, 10.7, 5, '#24449c')
        for (let i = 0; i < 18; i++) {
          const x = (i - 8.5) * 0.6
          add('#345fc9', x, 3.9, -3.9, 0.02, 4.8, 0.015, 'cube', false)
          const h = 0.36 + ((i * 7) % 6) * 0.28
          add('#132770', x, 1.4 + h / 2, -3.84, 0.53, h, 0.1)
          for (let j = 0; j < 3; j++) add('#48ddea', x, 1.51 + 0.17 * j, -3.77, 0.25, 0.06, 0.04, 'cube', false)
        }
        for (const s of sides) {
          for (let i = 0; i < 3; i++)
            add(
              i % 2 ? '#78f8ff' : '#2385f3',
              s * (4.5 + 0.38 * i),
              3.6,
              -3.58,
              0.16,
              7.6,
              0.28,
              'cube',
              false,
            ).z = -0.23
          add('#2ad8f5', 0, 0.05, s * 2, 16, 0.04, 0.08, 'cube', false)
        }
        desk(0, 1.39, 1.24, 6.8, '#222566', '#55cde6')
        // The presenters have never acknowledged their sponsor.
        add('#bd192c', 0, 1.77, 1.48, 0.66, 0.56, 0.66, 'pole')
        add(paper, 0, 2.06, 1.48, 0.69, 0.055, 0.69, 'pole')
        add('#552618', 0, 2.092, 1.48, 0.58, 0.018, 0.58, 'pole')
        for (const y of [1.6, 1.94]) add('#bd192c', 0.405, y, 1.48, 0.32, 0.085, 0.1)
        add('#bd192c', 0.54, 1.77, 1.48, 0.09, 0.4, 0.1)
        for (const s of sides) {
          add(paper, s * 1.36, 1.513, 1.16, 0.98, 0.03, 0.63).y = -s * 0.2
          add(navy, s * 2.03, 1.57, 1.22, 0.3, 0.16, 0.3, 'pole')
          add(ink, s * 2.03, 1.88, 1.22, 0.07, 0.66, 0.07, 'pole').x = -0.2
          add(ink, s * 2.03, 2.2, 1.14, 0.25, 0.25, 0.4, 'ball')
        }
      } else if (den) {
        windowAt(3.4)
        windowAt(-5.1)
        for (let i = 0; i < 6; i++) {
          add(ink, -2.08, 0.54 + i * 0.74, -3.58, 2.6, 0.68, 1.05)
          for (let l = 0; l < 7; l++)
            add(
              l % 3 === 0 ? gold : '#58ffe5',
              -3 + i * 0.025 + l * 0.29,
              0.53 + i * 0.74,
              -3.02,
              0.12,
              0.13,
              0.08,
              'cube',
              false,
            )
        }
        desk(0, 1.04, 1.08, 7.7, '#72517c', '#ffa545')
        add('#a99787', 1.23, 2.02, 0.53, 2.35, 1.77, 1.84)
        add('#ffe5bc', 1.23, 2.18, 1.33, 2.54, 1.98, 0.55)
        panel(1.23, 2.22, 1.54, 2.05, 1.34, '#115b68')
        add(ink, 1.23, 1.39, 1.65, 1.51, 0.065, 0.07)
        add('#62faaa', 2.18, 1.4, 1.66, 0.1, 0.1, 0.05, 'cube', false)
        add(paper, 1.23, 1.18, 1.85, 2.17, 0.12, 0.55)
        for (let i = 0; i < 12; i++)
          for (let j = 0; j < 3; j++)
            add(j === 1 && i === 11 ? red : '#b8a498', 0.25 + 0.178 * i, 1.27, 1.7 + j * 0.14, 0.15, 0.084, 0.11)
        add(red, -2.63, 1.47, 1.08, 0.47, 0.67, 0.47, 'pole')
        add(paper, -2.63, 1.81, 1.08, 0.49, 0.1, 0.49, 'pole')
        add(gold, -2.63, 2.04, 1.08, 0.06, 0.47, 0.06, 'pole').z = 0.2
        plant(4.7, 0.1)
      } else if (campaign) {
        for (let i = -6; i <= 6; i++) {
          add(i % 2 ? red : '#a62637', i, 3.95, -3.99, 1, 7.9, 0.68, 'pole')
        }
        for (const s of sides) {
          add(navy, s * 3.82, 3, -3, 1.6, 6, 0.41)
          for (let j = 0; j < 5; j++) add(paper, s * 3.82, j + 1, -2.72, 0.41, 0.41, 0.12).z = pi / 4
          for (let j = 0; j < 6; j++)
            for (let k = 0; k < 4; k++)
              add(
                k % 2 ? '#b13e2f' : '#d55c3b',
                s * (2.54 + k * 0.85 + (j % 2) * 0.41),
                0.21 + j * 0.44,
                0.36,
                0.82,
                0.41,
                1,
              )
        }
        desk(0, 1.41, 1.7, 3.1, navy, gold)
        for (const s of sides) {
          add(ink, 0.83 * s, 1.78, 1.41, 0.07, 0.76, 0.07)
          add(ink, 0.83 * s, 2.16, 1.41, 0.22, 0.22, 0.36, 'ball')
        }
      } else if (office) {
        for (const s of sides) {
          windowAt(s * 4.55)
          plant(s * 4.7, 0.29)
          add(gold, s * 2.82, 2, -2.42, 0.105, 4.85, 0.105, 'pole')
          add(gold, s * 2.82, 4.48, -2.42, 0.3, 0.3, 0.3, 'ball')
          add(red, s * 2.23, 3.23, -2.45, 1.13, 2.06, 0.18)
          add(gold, s * 2.23, 3.68, -2.28, 0.61, 0.61, 0.07, 'pole').x = pi / 2
        }
        add('#115569', 0, 0.025, 1, 6, 0.05, 11)
        add(gold, 0, 3.81, -4.06, 2.54, 0.21, 2.54, 'pole').x = pi / 2
        add(navy, 0, 3.81, -3.9, 2.29, 0.24, 2.29, 'pole').x = pi / 2
        for (let i = -2; i <= 2; i++) add(paper, 0.3 * i, 3.75, -3.75, 0.15, 0.73, 0.12)
        add(gold, 0, 4.28, -3.72, 1.79, 0.18, 0.11)
        add(gold, 0, 3.26, -3.72, 1.79, 0.18, 0.11)
        desk(0, 1.21, 1.66, 6.66, walnut, gold)
        bovrilJar(add, 2.78, 1.31, 1.76, 0.72, false)
        add('#1f816c', 0, 1.34, 1.66, 3.8, 0.04, 1)
        for (let j = 0; j < 6; j++) add(paper, 1.72, 1.37 + 0.053 * j, 1.63, 1.12, 0.05, 0.86).y = j * 0.084
        add(ink, -1.81, 1.46, 1.6, 0.59, 0.27, 0.62)
        add(red, -1.81, 1.79, 1.6, 0.28, 0.54, 0.28, 'pole')
      } else if (garage) {
        windowAt(-4.3)
        panel(0, 3.45, -4.26, 4.9, 3.4, '#9a5639')
        for (let i = 0; i < 14; i++)
          for (let j = 0; j < 8; j++) add(walnut, -2.23 + 0.34 * i, 2.19 + j * 0.38, -4.02, 0.065, 0.065, 0.05)
        for (let i = 0; i < 6; i++) {
          const x = -1.89 + i * 0.73
          add(i % 2 ? red : gold, x, 3, -3.93, 0.18, 1.02, 0.14).z = i % 2 ? 0.23 : -0.15
          add('#b7d4de', x, 3.59, -3.85, 0.55, 0.34, 0.26)
        }
        for (let j = 0; j < 5; j++) {
          add(red, 3.4, 0.55 + 0.51 * j, -2.9, 2.16, 0.49, 1.1)
          add(paper, 3.4, 0.58 + 0.51 * j, -2.32, 1.57, 0.09, 0.12)
        }
        for (let i = 0; i < 3; i++) {
          add(ink, -3.5, 0.25 + i * 0.5, -1, 1.85, 0.49, 1.85, 'pole')
          add(navy, -3.5, 0.25 + i * 0.5, -1, 1.89, 0.12, 1.89, 'pole')
        }
        for (const s of sides)
          for (let j = 0; j < 7; j++) add(j % 2 ? ink : gold, s * 5.9, 0.46 + 0.83 * j, -2.25, 0.59, 0.82, 0.7)
        desk(0, 1.04, 1.5, 6.6, oak, walnut)
        for (let i = 0; i < 7; i++)
          add(
            i % 2 ? '#ec7147' : '#c94931',
            1 + (i % 3) * 0.63 + (i > 5 ? 0.35 : 0),
            1.32 + 0.32 * Math.floor(i / 3),
            1.49,
            0.59,
            0.3,
            0.6,
          )
        add('#267db5', -2.32, 1.48, 1.46, 1.07, 0.67, 0.7)
        add(ink, -2.32, 1.96, 1.46, 0.63, 0.19, 0.22)
      } else {
        for (let i = -8; i <= 8; i++) {
          add('#43879e', i * 1.5, 2, -6, 1.46, 4 + ((i * i) % 7), 1.5)
          for (let j = 0; j < 4; j++) add('#ffdd90', i * 1.5, 1 + j * 0.67, -5.22, 0.86, 0.34, 0.08, 'cube', false)
        }
        for (const s of sides) {
          add(paper, s * 3, 0.035, 0, 0.13, 0.05, 12)
          add(ink, s * 4, 0.6, -1, 0.18, 3, 0.18)
          add('#159160', s * 4, 2.76, -1, 2, 2.6, 2, 'rock')
        }
        add(paper, 0, 0.035, 1, 10, 0.04, 0.12)
        add(navy, 1.86, 2.6, -2.95, 0.24, 5.2, 0.24)
        panel(1.86, 4, -2.72, 3.13, 2.04, paper)
        panel(1.86, 3.86, -2.48, 1.1, 0.82, red)
        add(paper, 1.86, 3.86, -2.21, 0.96, 0.68, 0.05)
        for (let i = 0; i < 12; i++) {
          const a = (i * pi) / 6
          add(red, 1.86 + 0.57 * Math.sin(a), 3.43, -1.67 + 0.57 * Math.cos(a), 0.33, 0.12, 0.12).y = a
          add(paper, 1.86 + 0.46 * Math.sin(a), 3.05, -1.67 + 0.46 * Math.cos(a), 0.045, 0.73, 0.045)
        }
      }
    })

    if (court) {
      sign(scene, 'JUDGE', -0.88, 1.47, -0.34, 1.4, 0.38, gold, ink)
      sign(scene, 'JAY', 1.65, 0.61, 2.35, 1, 0.35, paper, walnut)
    } else if (studio) {
      sign(scene, 'VILLAGE NEWS', 0, 4.32, -3.62, 6.53, 1.08, paper, '#172568')
      sign(scene, 'ON AIR', 0, 0.83, 1.91, 2.15, 0.55, '#fffaf2', red)
      sign(scene, 'BOVRIL', 0, 1.79, 1.82, 0.64, 0.22, '#fff0ae', '#bf1429')
    } else if (campaign) {
      sign(scene, 'BUILD THE WALLS', 0, 4.14, -3.44, 5.68, 0.93, paper, navy)
      sign(scene, '★    ★    ★', 0, 1, 2.35, 2.59, 0.44, paper, red)
    } else if (office) {
      sign(scene, 'GOVERNMENT OFFICE', 0, 0.78, 2.34, 3.55, 0.48, gold, ink)
      sign(scene, 'BOVRIL', 2.78, 1.69, 2.16, 0.72, 0.23, '#fff0ae', '#bf1429')
    } else if (garage) sign(scene, 'GERRARD’S', 0, 4.58, -3.75, 3.86, 0.7, gold, ink)
    else if (den) {
      sign(scene, 'SERVER  98', -2.1, 4.89, -3.53, 2.57, 0.6, '#5cffe3', ink)
      const envelope = prop(
        () => {
          add(paper, 0, 0, 0, 1.11, 0.72, 0.08)
          for (const s of sides) add(gold, s * 0.27, 0.08, 0.061, 0.69, 0.07, 0.05).z = s * 0.58
          add(red, 0.59, 0.39, 0.1, 0.42, 0.42, 0.17, 'ball')
          add(paper, 0.59, 0.44, 0.21, 0.07, 0.15, 0.02)
          add(paper, 0.59, 0.31, 0.21, 0.07, 0.04, 0.02)
        },
        1.23,
        2.2,
        1.8,
      )
      movers.push((t) => {
        envelope.position.y = 2.21 + 0.08 * Math.sin(4 * t)
        envelope.rotation.z = 0.08 * Math.sin(3 * t)
      })
    }
    const focus: T.Vector3[] = []
    function character(x: number, y: number, z: number, colour: string, role: string, angle: number) {
      const id = focus.length
      const judge = role === 'judge',
        jay = role === 'jay',
        worker = role === 'gerrard',
        anchor = role === 'anchor',
        coach = role === 'coach'
      const skin = anchor ? '#a75536' : coach ? '#d88755' : jay ? '#ffc482' : '#ffb373'
      const hair = judge ? paper : jay ? '#67382d' : anchor ? '#301d28' : worker ? '#7a3524' : '#4c232f'
      const base = new T.Group()
      scene.add(base)
      base.position.set(x, y, z)
      base.rotation.y = angle
      focus.push(new T.Vector3(x, y + 1.63, z))
      prop(
        () => {
          for (const s of sides) {
            add(navy, s * 0.31, 0.32, 0, 0.47, 0.65, 0.53)
            add(ink, s * 0.31, 0.14, 0.09, 0.5, 0.28, 0.77)
          }
          add(colour, 0, 1.04, 0, 1.24, 1.1, 0.89)
          add(skin, 0, 1.54, 0, 0.52, 0.34, 0.49)
          if (studio || judge || office || campaign) {
            for (const s of sides) add(paper, 0.19 * s, 1.39, 0.46, 0.3, 0.54, 0.08).z = -s * 0.42
            add(judge ? paper : gold, 0, 1.09, 0.53, 0.2, 0.63, 0.09)
          } else {
            add(worker ? navy : paper, 0, 0.86, 0.47, 1.25, 0.16, 0.075)
            add(gold, 0.29, 1.29, 0.48, 0.29, 0.18, 0.08)
          }
        },
        0,
        0,
        0,
        base,
      )
      const head = prop(
        () => {
          add(skin, 0, 0, 0, 1.54, 1.34, 1.26)
          add(hair, 0, 0.2, -0.42, 1.62, 1.1, 0.63)
          add(skin, 0, -0.12, 0.65, 0.16, 0.13, 0.19)
          for (const s of sides) {
            add(skin, 0.79 * s, -0.08, 0, 0.21, 0.36, 0.35)
            add('#eb8563', 0.54 * s, -0.21, 0.64, 0.25, 0.105, 0.035)
            add(hair, 0.35 * s, 0.255, 0.65, 0.33, 0.075, 0.08).z = (judge ? 0.24 : jay ? -0.24 : 0.06) * s
            if (worker || anchor) {
              for (const j of sides) {
                add(ink, 0.35 * s, 0.035 + 0.2 * j, 0.68, 0.57, 0.046, 0.07)
                add(ink, 0.35 * s + 0.27 * j, 0.035, 0.68, 0.048, 0.43, 0.07)
              }
              add(ink, 0, 0.08, 0.68, 0.18, 0.06, 0.07)
            }
          }
          if (judge) {
            for (let i = -2; i <= 2; i++) add(paper, i * 0.33, 0.67, 0, 0.53, 0.53, 1.5, 'pole').x = pi / 2
            for (const s of sides)
              for (let i = 0; i < 4; i++)
                add(paper, 0.85 * s, 0.42 - i * 0.29, 0.03, 0.39, 0.39, 1.14, 'pole').x = pi / 2
          } else if (worker || jay || coach || campaign) {
            const hat = worker || campaign ? gold : colour
            add(hat, 0, 0.75, 0, 1.91, 0.63, 1.77, 'slope')
            add(hat, 0, 0.48, 0.35, 1.88, 0.14, 1.51)
            add(paper, 0, 0.78, 0.82, 0.38, 0.28, 0.08)
            if (worker) add(ink, 0, 0.81, 0.87, 0.2, 0.1, 0.04)
          } else {
            add(hair, 0, 0.65, 0, 1.68, 0.45, 1.44)
            for (let i = -2; i <= 2; i++) add(hair, i * 0.32, 0.76, 0.39, 0.45, 0.47, 0.61, 'rock').z = 0.25
          }
        },
        0,
        2.14,
        0,
        base,
      )
      const eyes = prop(
        () => {
          for (const s of sides) {
            add(ink, s * 0.34, 0, 0, 0.16, 0.246, 0.07, 'cube', false)
            add('#fffafa', s * 0.34 - 0.031, 0.062, 0.044, 0.055, 0.059, 0.025, 'cube', false)
          }
        },
        0,
        0.025,
        0.68,
        head,
      )
      const mouth = prop(() => add(ink, 0, 0, 0, 0.32, 0.18, 0.06, 'cube', false), 0, -0.339, 0.656, head)
      for (const s of sides) {
        const arm = prop(
          () => {
            add(colour, 0, -0.25, 0, 0.4, 0.62, 0.62)
            add(skin, 0, -0.65, 0.04, 0.39, 0.38, 0.49)
            if (judge && s === -1) {
              add(oak, 0, -0.68, 0.4, 0.13, 0.13, 1)
              add(walnut, 0, -0.71, 0.98, 0.42, 0.82, 0.42, 'pole')
              for (const n of sides) add(gold, 0, -0.71 + n * 0.25, 0.98, 0.45, 0.08, 0.45, 'pole')
            }
          },
          s * 0.793,
          1.38,
          0,
          base,
        )
        movers.push((t, speaker, talking, sec) => {
          const speaking = speaker === id && talking
          const strike = judge && s === -1
          arm.rotation.x = strike
            ? -0.39 - (speaking ? 1.38 * Math.sin(Math.min(sec * 5, pi)) : 0)
            : -0.41 - (speaking && s === 1 ? 0.78 + 0.28 * Math.sin(t * 5) : 0.15 * Math.sin(t * 2))
          arm.rotation.z = s * (0.12 + (speaking ? 0.09 : 0))
        })
      }
      movers.push((t, speaker, talking) => {
        const speaking = speaker === id && talking
        const blink = (t + id * 1.83) % 3.76 < 0.1
        eyes.scale.y = blink ? 0.11 : 1
        head.position.y = 2.14 + 0.035 * Math.sin(t * 3 + id)
        head.rotation.x = (speaking ? 0.065 : 0.027) * Math.sin(t * (speaking ? 8 : 3))
        head.rotation.y = (speaking ? -0.45 * angle : id ? -0.17 : 0.17) + 0.057 * Math.sin(t * 2)
        mouth.scale.y = speaking ? 0.48 + Math.abs(Math.sin(t * 13)) : 0.3
        base.rotation.z = 0.018 * Math.sin(t * 2.1 + id)
      })
    }
    if (court) {
      character(-0.91, 1.26, -1.95, ink, 'judge', 0.32)
      character(1.65, 0.04, 0.75, '#159d85', 'jay', -0.57)
    } else if (studio) {
      character(-1.35, 0.3, 0.13, blue, 'oscar', 0.1)
      character(1.35, 0.3, 0.13, '#d33b64', 'anchor', -0.1)
    } else if (den) {
      character(-1.04, 0.14, 0.02, '#148e99', 'gerrard', 0.44)
      focus.push(new T.Vector3(1.23, 2.2, 1.68))
    } else if (campaign) character(0, 0.36, 0.28, red, 'candidate', 0)
    else if (office) character(0, 0.15, 0.34, navy, 'anchor', 0)
    else if (garage) character(-0.3, 0.17, 0.48, '#148e99', 'gerrard', 0.12)
    else {
      character(-1.37, 0.03, 0.47, '#ec4d33', 'coach', 0.26)
      const ball = prop(() => {
        add('#fc7925', 0, 0, 0, 0.91, 0.91, 0.91, 'ball')
        add(ink, 0, 0, 0, 1, 0.052, 1, 'pole')
        add(ink, 0, 0, 0, 1, 0.052, 1, 'pole').x = pi / 2
      })
      movers.push((t) => {
        const u = (t * 0.43) % 1
        ball.position.set(-0.61 + 3.45 * u, 1.2 + 12.45 * u - 12 * u * u, 0.6 - 3 * u)
        ball.rotation.z = -t * 6
      })
    }
    return { scene, key, focus, movers }
  }
  let previous: SetName | undefined
  function draw(story: Story, time: number, elapsed: number, w: number, h: number) {
    const { beat, seconds, index } = shotAt(story, elapsed)
    const name = beat?.set ?? story.set
    let set = sets.get(name)
    if (!set) {
      set = build(name)
      sets.set(name, set)
    }
    const speaker = beat?.actor ?? 0
    const motion = !reduced.matches
    const clock = motion ? time : 1.3
    for (const move of set.movers) move(clock, speaker, !!beat && motion, motion ? seconds : 1.3)
    const aspect = w / h
    const close = motion && beat && name !== 'campaign' && (index > 0 || name === 'den')
    const centre = set.focus[speaker] ?? set.focus[0]
    const view = close ? Math.max(4.8, 5.5 / aspect) : Math.max(name === 'court' ? 7.5 : 6.55, 8.5 / aspect)
    const push = motion && beat ? ease(seconds / beat.seconds) : 1
    const height = view * (1.1 - 0.1 * push)
    const angle = (close ? -Math.sign(centre.x) : 1) * (0.13 + (motion ? 0.09 * (1 - push) : 0))
    const aim = new T.Vector3(
      close ? centre.x * 0.84 : 0,
      (close ? centre.y + 0.64 : name === 'court' ? 3.16 : name === 'campaign' ? 3.1 : 2.2) -
        height * (beat ? 0.105 : 0.16),
      close ? centre.z : 0,
    )
    camera.position.set(Math.sin(angle) * 18, close ? 3.5 : 5.1, Math.cos(angle) * 18).add(aim)
    camera.lookAt(aim)
    Object.assign(camera, {
      top: height / 2,
      bottom: -height / 2,
      left: (-height * aspect) / 2,
      right: (height * aspect) / 2,
    })
    camera.updateProjectionMatrix()
    if (previous !== name) {
      renderer.shadowMap.needsUpdate = true
      previous = name
    }
    renderer.render(set.scene, camera)
  }
  return {
    draw,
    sign,
    dispose() {
      for (const set of sets.values()) set.key.shadow.dispose()
      for (const m of signs) {
        m.map?.dispose()
        m.dispose()
      }
      plane.dispose()
    },
  }
}
