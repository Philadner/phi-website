import type { Add } from './soundstage'

const stone = '#fff0c8',
  trim = '#fffbe5',
  shadow = '#b88160',
  sandstone = '#e8bb86'
const slate = '#283c62',
  copper = '#1b919c',
  glass = '#254773',
  gold = '#ffbb36',
  crimson = '#d83345'
const sides = [-1, 1]
const pi = Math.PI

// The stairs and wings fit the walkable town's existing 13 by 10 footprint.
// The map reuses the same silhouette, enlarged to read at election-map scale.
export function capitol(add: Add) {
  const ring = (colour: string, y: number, width: number, height: number) =>
    add(colour, 0, y, -0.64, width, height, width, 'pole')
  // Rusticated plinth, central hall and the two projecting end pavilions.
  add(shadow, 0, 0.32, -0.72, 12.65, 0.64, 7.96)
  add(sandstone, 0, 0.67, -0.72, 12.53, 0.54, 7.89)
  add(trim, 0, 0.94, -0.72, 12.8, 0.19, 8.1)
  add(stone, 0, 2.52, -0.78, 11.98, 3.08, 7.32)
  add(sandstone, 0, 3.91, -0.78, 12.4, 0.29, 7.62)
  add(trim, 0, 4.12, -0.78, 12.74, 0.2, 7.95)
  add(slate, 0, 4.28, -0.78, 12.52, 0.17, 7.82)
  add('#37637b', 0, 4.42, -0.78, 12.04, 0.21, 7.45)
  for (let i = -11; i <= 11; i++) {
    add(stone, i * 0.51, 4, -4.63, 0.24, 0.26, 0.23)
    add(stone, i * 0.51, 4, 3.05, 0.24, 0.26, 0.23)
  }

  // Recessed panes, lintels and sills on all four elevations.
  function windowBay(x: number, z: number, side: boolean) {
    const face = (c: string, y: number, offset: number, w: number, h: number, d: number, lit = true) => {
      const s = Math.sign(side ? x : z)
      if (side) add(c, x + offset * s, y, z, d, h, w, 'cube', lit)
      else add(c, x, y, z + offset * s, w, h, d, 'cube', lit)
    }
    face(shadow, 2.46, 0.01, 0.94, 2.18, 0.14)
    face(glass, 2.45, 0.09, 0.78, 2, 0.11)
    face('#ffca61', 2.56, 0.155, 0.55, 1.52, 0.04, false)
    face(slate, 2.58, 0.19, 0.065, 1.74, 0.05)
    face(slate, 2.82, 0.19, 0.69, 0.1, 0.05)
    face(trim, 3.56, 0.13, 1.14, 0.17, 0.33)
    face(trim, 1.39, 0.12, 1.09, 0.19, 0.36)
  }
  for (const side of sides) {
    for (let i = -2; i <= 2; i++) windowBay(side * 6, -0.78 + i * 1.4, true)
    for (let i = 0; i < 2; i++) windowBay(side * (3.86 + i * 1.36), 2.9, false)
    for (let i = 0; i < 4; i++) windowBay(side * (0.77 + i * 1.47), -4.46, false)
    for (const z of [-4.26, 2.72]) add(trim, side * 5.86, 2.5, z, 0.48, 2.96, 0.54)
    // Bronze doors with lit transoms, flanked by paired stone columns.
    add('#642b35', side * 0.51, 2.15, 2.94, 0.99, 2.25, 0.24)
    add('#a5472c', side * 0.53, 2.1, 3.08, 0.75, 1.85, 0.1)
    add(gold, side * 0.2, 2.06, 3.18, 0.1, 0.31, 0.12)
    add('#ffc257', side * 0.5, 3.49, 2.98, 0.94, 0.34, 0.2, 'cube', false)
    for (const x of [1.32, 2.55]) {
      add(trim, side * x, 1.13, 3.72, 0.76, 0.32, 0.76)
      add(sandstone, side * x, 1.38, 3.72, 0.64, 0.2, 0.64, 'pole')
      add(trim, side * x, 2.52, 3.72, 0.48, 2.28, 0.48, 'pole')
      add(gold, side * x, 3.59, 3.72, 0.59, 0.16, 0.59, 'pole')
      add(stone, side * x, 3.77, 3.72, 0.76, 0.25, 0.76)
    }
    // Party colours on the two bays beside the portico.
    add(crimson, side * 3.13, 2.84, 3.28, 0.65, 2.04, 0.1)
    add(gold, side * 3.13, 3.85, 3.28, 0.86, 0.14, 0.22)
    add(gold, side * 3.13, 2.68, 3.35, 0.31, 0.31, 0.06).z = pi / 4
    for (let i = 0; i < 6; i++) {
      add(sandstone, side * 2.97, 0.24 + i * 0.085, 4.75 - i * 0.28, 0.47, 0.5 + i * 0.17, 0.29)
    }
  }
  for (let i = 0; i < 6; i++)
    add(i % 2 ? stone : '#efcc9c', 0, 0.1 + i * 0.08, 4.77 - i * 0.28, 5.62, 0.17 + i * 0.16, 0.33)
  add(stone, 0, 3.98, 3.52, 6.28, 0.33, 1.65)
  add(gold, 0, 4.18, 3.52, 6.6, 0.12, 1.86)
  add(trim, 0, 4.32, 3.52, 6.76, 0.18, 1.93)
  add(slate, 0, 5.05, 3.48, 6.8, 1.43, 2.02, 'pediment')
  add(trim, 0, 5, 4.51, 6.55, 1.41, 0.18, 'pediment')
  add(copper, 0, 4.98, 4.62, 5.08, 1.04, 0.1, 'pediment')
  // A clock above the chamber doors.
  add(gold, 0, 4.94, 4.73, 1.15, 0.16, 1.15, 'pole').x = pi / 2
  add(trim, 0, 4.94, 4.84, 0.91, 0.1, 0.91, 'pole').x = pi / 2
  add(slate, 0, 5.1, 4.91, 0.075, 0.38, 0.06)
  add(slate, 0.11, 4.88, 4.91, 0.31, 0.078, 0.06).z = -0.5

  // A windowed drum supports the ribbed copper dome and lantern.
  ring(slate, 4.67, 6.16, 0.34)
  ring(gold, 4.86, 5.96, 0.13)
  ring(stone, 5.04, 5.72, 0.28)
  ring(glass, 5.91, 5.16, 1.56)
  for (let i = 0; i < 16; i++) {
    const angle = (i * pi) / 8
    const x = Math.sin(angle),
      z = Math.cos(angle)
    add(trim, 2.58 * x, 5.93, 2.58 * z - 0.64, 0.39, 1.62, 0.41, 'pole')
    const pane = angle + pi / 16
    add('#ffe299', 2.55 * Math.sin(pane), 5.95, 2.55 * Math.cos(pane) - 0.64, 0.42, 0.95, 0.12, 'cube', false).y =
      pane
  }
  ring(stone, 6.7, 5.74, 0.32)
  ring(slate, 6.92, 6.06, 0.2)
  ring(gold, 7.07, 5.86, 0.13)
  add(copper, 0, 7.09, -0.64, 5.62, 5.92, 5.62, 'dome')
  for (let i = 0; i < 6; i++) add('#6cd2be', 0, 7.09, -0.64, 5.66, 5.97, 5.66, 'rib').y = (i * pi) / 6
  ring(gold, 10.02, 1.52, 0.22)
  ring(stone, 10.21, 1.27, 0.21)
  ring(glass, 10.66, 1, 0.74)
  for (let i = 0; i < 6; i++)
    add(trim, 0.49 * Math.sin((i * pi) / 3), 10.69, 0.49 * Math.cos((i * pi) / 3) - 0.64, 0.14, 0.82, 0.14)
  ring(gold, 11.1, 1.4, 0.17)
  add(copper, 0, 11.16, -0.64, 1.33, 1.3, 1.33, 'dome')
  ring(slate, 12.88, 0.105, 2.47)
  add(gold, 0, 14.15, -0.64, 0.31, 0.31, 0.31, 'ball')
  for (let i = 0; i < 5; i++) {
    const a = i * 0.46
    add(
      i % 2 ? '#ed3942' : crimson,
      a + 0.24,
      13.38 - 0.13 * Math.sin(a * 3),
      -0.64 + 0.15 * Math.sin(a * 3),
      0.53,
      1.12,
      0.16,
    )
  }
  add(gold, 0.65, 13.29, -0.33, 0.45, 0.45, 0.07).z = pi / 4
}

// Keep both bridge axes clear. A compass in the paving marks the junction.
export function grounds(add: Add) {
  add('#765557', 0, -1.17, 0, 34, 2.05, 34)
  add('#9cce56', 0, -0.19, 0, 34, 0.48, 34)
  for (const side of sides) {
    for (let i = -16; i <= 16; i += 2) {
      const colour = i % 4 ? '#d5a16d' : '#e5b580'
      add(colour, side * 16.83, -0.7, i, 0.62, 1.52, 1.92)
      add(colour, i, -0.7, side * 16.83, 1.92, 1.52, 0.62)
    }
    for (const j of sides) {
      add(trim, side * 16.8, 0.065, j * 9.85, 0.62, 0.14, 13.6)
      add(trim, j * 9.85, 0.065, side * 16.8, 13.6, 0.14, 0.62)
    }
    add('#d59258', 0, 0.057, 0, side < 0 ? 34 : 6, 0.05, side < 0 ? 6 : 34)
  }
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      if (Math.abs(i) > 1 && Math.abs(j) > 1) continue
      add((i + j) % 2 ? '#f6d99d' : '#ffdfac', i * 2, 0.1, j * 2, 1.97, 0.06, 1.97)
    }
  add(slate, 0, 0.14, 0, 9, 0.06, 9, 'pole')
  add(gold, 0, 0.18, 0, 8.52, 0.05, 8.52, 'pole')
  add('#2c7789', 0, 0.215, 0, 8.12, 0.05, 8.12, 'pole')
  for (let i = 0; i < 8; i++) {
    const angle = (i * pi) / 4
    const length = i % 2 ? 1.46 : 1.91
    const rot = add(
      i % 2 ? stone : gold,
      Math.sin(angle) * length,
      0.25,
      Math.cos(angle) * length,
      1.24,
      length * 1.9,
      0.045,
      'pediment',
    )
    rot.order = 'YXZ'
    rot.set(pi / 2, angle, 0)
  }
  add(trim, 0, 0.29, 0, 1.92, 0.05, 1.92, 'pole')
  add(gold, 0, 0.33, 0, 1.4, 0.045, 1.4, 'pole')
  for (const i of sides)
    for (const j of sides) {
      if (i < 0 && j < 0) continue
      // Parterre gardens with clipped hedges, tulips and cedar trees.
      for (const edge of [5, 14]) {
        add('#19714f', i * edge, 0.37, j * 10, 1, 0.69, 9.7)
        add('#40a958', i * edge, 0.71, j * 10, 0.93, 0.2, 9.66)
        for (let k = 0; k < 10; k++) {
          const z = j * (5.6 + k * 0.97)
          add(k % 2 ? '#ff6744' : '#ffdd44', i * edge, 0.88, z, 0.38, 0.32, 0.38, 'rock')
        }
      }
      for (const x of [7.5, 11.5])
        for (const z of [7, 13]) {
          add('#904d35', i * x, 0.74, j * z, 0.48, 1.38, 0.48, 'pole')
          add('#1c7757', i * x, 1.82, j * z, 2.62, 2.7, 2.62, 'pine')
          add('#36a060', i * x, 2.88, j * z, 2.04, 2.68, 2.04, 'pine')
          add('#66bc5d', i * x, 3.88, j * z, 1.46, 2, 1.46, 'pine')
        }
      add(stone, i * 9.5, 0.26, j * 10, 5.44, 0.42, 5.44, 'pole')
      add('#4fd8ec', i * 9.5, 0.49, j * 10, 4.9, 0.1, 4.9, 'pole')
      add(stone, i * 9.5, 0.95, j * 10, 0.77, 1.14, 0.77, 'pole')
      add(stone, i * 9.5, 1.54, j * 10, 2.71, 0.21, 2.71, 'pole')
      add('#80eeef', i * 9.5, 1.67, j * 10, 2.38, 0.1, 2.38, 'pole')
      add(gold, i * 9.5, 1.94, j * 10, 0.65, 0.74, 0.65, 'ball')
    }
  // Cast-iron lamps line the approaches and the steps.
  for (const i of sides)
    for (const j of sides)
      for (const dist of [5.1, 12]) {
        for (const [x, z] of [
          [i * dist, j * 3.25],
          [i * 3.25, j * dist],
        ]) {
          if (x === -3.25 && z < 0) continue
          add(slate, x, 0.31, z, 0.63, 0.58, 0.63, 'pole')
          add(slate, x, 1.41, z, 0.21, 2.11, 0.21, 'pole')
          add(gold, x, 2.39, z, 0.47, 0.13, 0.47, 'pole')
          add('#ffeb99', x, 2.79, z, 0.56, 0.67, 0.56, 'cube', false)
          add(slate, x, 3.23, z, 0.96, 0.44, 0.96, 'pine')
        }
      }
}
