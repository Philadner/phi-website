import { memo, useEffect, useRef } from 'react'
import { createSculpture, sculptures } from '../lib/sculpture'

export default memo(function Backdrop({ index, paused }: { index: number; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pose = useRef({ x: 0, y: 0, time: 0 })
  const model = useRef<ReturnType<typeof createSculpture>>(undefined)

  useEffect(() => {
    const canvas = ref.current!
    model.current = createSculpture(canvas)
    return () => model.current?.dispose()
  }, [])

  useEffect(() => {
    const canvas = ref.current!
    const state = pose.current
    let targetX = state.x, targetY = state.y, frame = 0, last = 0
    let resumeAt = 0
    let accent = '#ffd700'
    const draw = () => {
      model.current?.draw(index, state.time, state.x, state.y, accent)
      canvas.hidden = !model.current
    }
    function render(now: number) {
      if (now >= resumeAt && now - last >= 32) {
        const dt = Math.min(now - last, 60) / 1000
        last = now
        state.time += dt
        state.x += (targetX - state.x) * dt * 3
        state.y += (targetY - state.y) * dt * 3
        draw()
      }
      frame = requestAnimationFrame(render)
    }
    function resize() {
      const size = Math.min(1080, Math.ceil(canvas.parentElement!.clientWidth * devicePixelRatio))
      canvas.width = canvas.height = size
      draw()
    }
    function theme() {
      accent = document.documentElement.style.getPropertyValue('--highlight').trim() || '#ffd700'
      draw()
    }
    function move(e: PointerEvent) {
      targetX = (.5 - e.clientX / innerWidth) * .65
      targetY = (e.clientY / innerHeight - .5) * .65
    }
    // Give wheel ripples and fast swipes priority over the background.
    function yieldToInput() {
      resumeAt = performance.now() + 500
    }
    function lost(e: Event) {
      e.preventDefault()
      cancelAnimationFrame(frame)
      canvas.hidden = true
    }
    function start() {
      theme()
      if (!paused && model.current) frame = requestAnimationFrame(render)
    }
    function restore() {
      model.current = createSculpture(canvas)
      start()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.parentElement!)
    const palette = new MutationObserver(theme)
    palette.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restore)
    window.addEventListener('pointermove', move)
    window.addEventListener('keydown', yieldToInput)
    window.addEventListener('wheel', yieldToInput, { passive: true })
    window.addEventListener('pointerdown', yieldToInput)
    start()
    return () => {
      observer.disconnect()
      palette.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restore)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', yieldToInput)
      window.removeEventListener('wheel', yieldToInput)
      window.removeEventListener('pointerdown', yieldToInput)
    }
  }, [index, paused])

  return <div className="backdrop" aria-hidden="true">
    <div className="sculpture">
      <canvas ref={ref} />
      <img src={`/art/${sculptures[index]}.webp`} alt="" loading="lazy" />
    </div>
  </div>
})
