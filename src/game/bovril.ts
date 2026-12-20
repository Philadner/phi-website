import type { Add } from './soundstage'
const pi = Math.PI

// The same squat brown jar turns up on the road and in the civil service.
export function bovrilJar(add: Add, x: number, y: number, z: number, size: number, monogram = true) {
  const band = (colour: string, level: number, width: number, height: number) =>
    add(colour, x, y + level * size, z, width * size, height * size, width * size, 'pole')
  band('#321923', 0.51, 1, 1)
  band('#65291e', 0.99, 0.85, 0.16)
  band('#34171c', 1.1, 0.62, 0.16)
  band('#ffbf29', 1.22, 0.78, 0.19)
  band('#ffd66d', 0.52, 1.035, 0.63)
  band('#c61527', 0.52, 1.05, 0.54)
  // The office close-up uses a full printed label instead.
  if (!monogram) return
  // Cream lettering on the red band, visible from the isometric camera.
  for (const side of [0, pi / 2]) {
    for (const [dx, dy, w, h] of [
      [-0.13, 0, 0.08, 0.36],
      [0.1, 0, 0.08, 0.31],
      [0, 0.15, 0.25, 0.06],
      [0, 0, 0.25, 0.055],
      [0, -0.15, 0.25, 0.06],
    ]) {
      add(
        '#fff3bd',
        x + (Math.cos(side) * dx + Math.sin(side) * 0.52) * size,
        y + (0.52 + dy) * size,
        z + (Math.cos(side) * 0.52 - Math.sin(side) * dx) * size,
        w * size,
        h * size,
        0.04 * size,
        'cube',
        false,
      ).y = side
    }
  }
}

// The canteen van faces +X, with a striped serving hatch on the street side.
export function bovrilVan(add: Add) {
  const red = '#d22734',
    trim = '#fff1c4',
    ink = '#291e34',
    gold = '#ffbe34',
    glass = '#245470'
  add(ink, 0, 0.52, 0, 4.25, 0.38, 1.76)
  add(red, 0, 1, 0, 4.3, 0.86, 1.97)
  add(gold, 0, 1.3, 0, 4.33, 0.12, 2.02)
  add(red, -0.72, 1.94, 0, 2.86, 1.21, 2.02)
  add(trim, -0.72, 2.56, 0, 3, 0.18, 2.17)
  add(trim, 1.28, 1.79, 0, 1.17, 0.94, 1.93)
  add(glass, 1.33, 1.81, 0, 1.05, 0.67, 1.96)
  add(glass, 1.9, 1.81, 0, 0.1, 0.68, 1.64)
  add(red, 1.32, 2.25, 0, 1.36, 0.16, 2.04)
  add(ink, 2.16, 0.97, 0, 0.09, 0.48, 1.02)
  for (const y of [0.83, 0.98, 1.13]) add(trim, 2.215, y, 0, 0.045, 0.042, 0.93)
  add(trim, 2.16, 0.59, 0, 0.26, 0.19, 2.13)
  for (const side of [-1, 1]) {
    add('#ffe271', 2.18, 1, side * 0.74, 0.12, 0.34, 0.33, 'cube', false)
    add('#72bfd2', 1.41, 1.94, side * 0.985, 0.66, 0.12, 0.02)
    add(ink, 1.81, 1.62, side * 1.09, 0.17, 0.32, 0.17)
    for (const x of [-1.41, 1.4]) {
      add(ink, x, 0.46, side * 0.95, 0.91, 0.26, 0.91, 'pole').x = pi / 2
      add(trim, x, 0.46, side * 1.1, 0.54, 0.09, 0.54, 'pole').x = pi / 2
      add(red, x, 0.46, side * 1.16, 0.3, 0.05, 0.3, 'pole').x = pi / 2
    }
  }
  add(ink, -0.72, 1.87, 1.025, 2.52, 0.93, 0.07)
  add(trim, -0.72, 1.45, 1.22, 2.75, 0.12, 0.62)
  for (let i = -4; i <= 4; i++) {
    const x = -0.72 + i * 0.32
    const stripe = i % 2 ? red : trim
    add(stripe, x, 2.4, 1.36, 0.32, 0.11, 0.94).x = 0.29
    add(stripe, x, 2.21, 1.79, 0.32, 0.21, 0.1)
  }
  for (const x of [-1.65, -1.33, 0.16]) bovrilJar(add, x, 1.51, 1.29, 0.3, false)
  add(gold, -0.72, 2.7, 0, 1.85, 0.15, 1.85, 'pole')
  bovrilJar(add, -0.72, 2.78, 0, 1.66, false)
}
