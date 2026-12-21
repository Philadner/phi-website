import { idle, type Input, type Point } from './engine'

export function controls(project: (x: number, y: number) => Point | undefined) {
  const keys = new Set<string>()
  const taps = new Set<string>()
  const buttons = new Map<string, { node: HTMLButtonElement; pointer: number }>()
  function hold(code: string, node: HTMLButtonElement, pointer: number) {
    node.setPointerCapture(pointer)
    buttons.set(code, { node, pointer })
    taps.add(code)
  }
  let stick: Point = { x: 0, z: 0 }
  let cursor: { x: number; y: number } | undefined
  function press(code: string) {
    keys.add(code)
    taps.add(code)
  }
  function clear() {
    keys.clear()
    buttons.clear()
    taps.clear()
    stick = { x: 0, z: 0 }
    cursor = undefined
  }
  function read(): Input {
    const pad = navigator.getGamepads?.()[0]
    // Combat buttons unmount during travel, so their pointer release may
    // never reach React. Only repeat while the button still owns the touch.
    for (const [code, { node, pointer }] of buttons) {
      if (!node.isConnected || !node.hasPointerCapture(pointer)) buttons.delete(code)
    }
    const has = (code: string) => keys.has(code) || buttons.has(code) || taps.has(code)
    const axis = (i: number) => (Math.abs(pad?.axes[i] ?? 0) > 0.18 ? pad!.axes[i] : 0)
    const x =
      Number(has('KeyD') || has('ArrowRight')) - Number(has('KeyA') || has('ArrowLeft')) + axis(0) + stick.x
    const z = Number(has('KeyS') || has('ArrowDown')) - Number(has('KeyW') || has('ArrowUp')) + axis(1) + stick.z
    const result = {
      ...idle(),
      x: (x + z) * Math.SQRT1_2,
      z: (z - x) * Math.SQRT1_2,
      follow: has('KeyF') || has('Route') || !!pad?.buttons[5]?.pressed,
      dash: has('Tab') || has('ShiftLeft') || !!pad?.buttons[1]?.pressed,
      bomb: has('PointerBomb') || has('Space') || !!pad?.buttons[0]?.pressed,
      throw: has('KeyE') || !!pad?.buttons[2]?.pressed,
      repair: has('KeyR') || !!pad?.buttons[3]?.pressed,
      // Project on each input sample so the camera can move under a stationary cursor.
      aim: has('PointerBomb') && cursor ? project(cursor.x, cursor.y) : undefined,
    }
    taps.clear()
    return result
  }
  return {
    clear,
    following: () => keys.has('KeyF'),
    press,
    hold,
    release: (code: string) => keys.delete(code),
    read,
    move: (v: Point) => {
      stick = v
    },
    aim: (x: number, y: number) => {
      cursor = { x, y }
    },
  }
}

export function sounds() {
  let audio: AudioContext | undefined
  let enabled = true
  function play(hz: number, duration = 0.12, end = hz * 1.44) {
    if (!enabled || !audio || audio.state !== 'running') return
    const osc = audio.createOscillator()
    const volume = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(hz, audio.currentTime)
    osc.frequency.exponentialRampToValueAtTime(end, audio.currentTime + duration)
    volume.gain.setValueAtTime(0.18, audio.currentTime)
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration)
    osc.connect(volume).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + duration)
  }
  return {
    play,
    toggle(on: boolean) {
      enabled = on
    },
    start() {
      if (!enabled || !window.AudioContext) return
      audio ??= new AudioContext()
      void audio.resume()
      play(460)
    },
    close() {
      void audio?.close()
      audio = undefined
    },
  }
}
