import { projectTown } from '../game/boroughs'
import {
  absolute,
  bridgeAhead,
  bovril,
  inSector,
  route,
  location as districtAt,
  places,
  lootNames,
  wallsAt,
  sectors,
  votes,
  happiness,
} from '../game/town'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faArrowLeft,
  faBasketball,
  faBookOpen,
  faCrown,
  faExpand,
  faCompress,
  faPause,
  faUser,
  faUsers,
  faVolumeHigh,
  faVolumeXmark,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { active } from '../game/incidents'
import { Bulletin } from '../game/Bulletin'
import { Names, SceneOverlay, type Venue } from '../game/SceneOverlay'
import { script, shotAt, type Story } from '../game/story'
import { clearedDistrict, offsetFromFront, perspective, cutawaySeconds } from '../game/engine'
import { Council } from '../game/Council'
import { Arcade } from '../game/Arcade'
import { controls, sounds } from '../game/controls'
import {
  colours,
  person,
  eventFor,
  repairOptions,
  hudFrame,
  type Action,
  type Bonus,
  type Game,
  type Point,
} from '../game/engine'
import { browseRooms, connect, online, randomCode, type Listing, type Session } from '../game/room'
import { village } from '../game/village'
import '@fontsource/lilita-one/latin.css'
import '@fontsource/nunito/latin-800.css'
import '../stylesheets/GamePlan.css'

type View = ReturnType<typeof village>
const codeFromLink = () => new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 6) || ''

function useGameFullscreen() {
  const root = useRef<HTMLElement>(null)
  const attempted = useRef(false)
  const [full, setFull] = useState(false)
  const supported = document.fullscreenEnabled && !!document.documentElement.requestFullscreen

  useEffect(() => {
    const landscape = matchMedia('(orientation: landscape)')
    function rotate() {
      // Wait for a user gesture after rotation. Exiting manually stays respected.
      if (!landscape.matches) attempted.current = false
    }
    const changed = () => setFull(document.fullscreenElement === root.current)
    landscape.addEventListener('change', rotate)
    document.addEventListener('fullscreenchange', changed)
    return () => {
      landscape.removeEventListener('change', rotate)
      document.removeEventListener('fullscreenchange', changed)
    }
  }, [])

  function enter() {
    attempted.current = true
    void root.current?.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
      // An embedded browser may decline. The regular controls remain available.
    })
  }

  function onAction(e: React.MouseEvent) {
    if (!supported || attempted.current || document.fullscreenElement) return
    if (!matchMedia('(orientation: landscape) and (pointer: coarse)').matches) return
    if ((e.target as Element).closest('a, input, .gp-fullscreen')) return
    enter()
  }

  const button = supported && (
    <button
      className="gp-fullscreen"
      aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
      onClick={() => {
        attempted.current = true
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
        else enter()
      }}
    >
      <Icon icon={full ? faCompress : faExpand} />
    </button>
  )
  return { root, onAction, button }
}

export default function GamePlan() {
  const fullscreen = useGameFullscreen()
  const [panel, setPanel] = useState<'menu' | 'multi' | 'help' | 'arcade'>(codeFromLink() ? 'multi' : 'menu')
  const [bonus, setBonus] = useState<Bonus>('none')
  const [name, setName] = useState('')
  const [code, setCode] = useState(codeFromLink)
  const [session, setSession] = useState<Session>()
  const [state, setState] = useState<Game>()
  const [film, setFilm] = useState<{ story: Story; elapsed: number }>()
  const venue = useRef<Venue>('town')
  const movie = useRef<{ story: Story | null; start: number }>({ story: null, start: 0 })
  const [problem, setProblem] = useState('')
  const [muted, setMuted] = useState(false)
  const [pause, setPause] = useState(false)
  const [failed, setFailed] = useState(false)
  const [audio] = useState(sounds)
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<View | null>(null)
  const [pad] = useState(() => controls((x, y) => view.current?.aim(x, y)))
  const room = useRef<ReturnType<typeof connect> | null>(null)
  const live = useRef<Game | null>(null)
  const currentId = useRef('')
  const paused = useRef(false)
  const overview = useRef(false)
  const still = useRef(false)
  const send = (a: Action) => room.current?.action(a)
  const me = state?.players.find((v) => v.id === session?.me.id)
  const blocked = me?.blocked && state?.phase !== 'over'
  const inPlay = state?.phase === 'night' && !blocked
  const playing = inPlay && !state.cutaway
  function skip() {
    if (state?.cutaway) return send({ type: 'skipScene' })
    movie.current.start = performance.now() - 12000
    if (film) setFilm({ ...film, elapsed: 12 })
  }
  function stop() {
    overview.current = false
    room.current?.close()
    room.current = null
    movie.current.story = null
    setFilm(undefined)
    live.current = null
    pad.clear()
    setPause(false)
    paused.current = false
    setSession(undefined)
    setState(undefined)
    setProblem('')
    setPanel('menu')
  }
  function start(host: boolean, code = '', listed = false) {
    if (!host && !/^[A-Z2-9]{6}$/.test(code)) return setProblem('Enter a six-character room code.')
    const me = person(randomCode() + randomCode(), name.trim() || (code ? (host ? 'Host' : 'Friend') : 'Player 1'))
    me.bonus = bonus
    currentId.current = me.id
    const cfg = { me, host, code, listed }
    setProblem('')
    setSession(cfg)
    let last = 0,
      phase = '',
      onRoad = false,
      sector = -1,
      beat = -1,
      kills = 0,
      shots = 0
    room.current = connect(
      cfg,
      pad.read,
      (frame) => {
        const g = perspective(frame, me.id)
        live.current = g
        const now = performance.now()
        const count = g.players.reduce((n, v) => n + v.kills, 0)
        const nowMoving = travelling(g, me.id)
        const switched = nowMoving !== onRoad || sector !== g.sector
        if (switched) overview.current = false
        onRoad = nowMoving
        sector = g.sector
        const key = g.cutaway ? 'surprise' : g.phase
        if (phase !== key) {
          venue.current = 'town'
          movie.current = { story: script(g), start: now - (g.cutaway ? cutawaySeconds - g.cutaway : 0) * 1000 }
          beat = 0
          paused.current = false
          if (g.phase === 'mail' || g.phase === 'night') setBonus('none')
          audio.play(410, 0.3, 780)
          // A cutaway hides the pad, but a held route key is still down.
          const keepRoute = g.phase === 'night' && (key === 'surprise' || phase === 'surprise') && pad.following()
          pad.clear()
          if (keepRoute) pad.press('KeyF')
          setPause(false)
        } else if (count > kills) audio.play(165, 0.19, 38)
        else if (g.shots.length > shots) audio.play(315, 0.09, 530)
        kills = count
        shots = g.shots.length
        if (switched || now - last > 65 || phase !== key) {
          const { story, start } = movie.current
          const elapsed = (now - start) / 1000
          if (story) {
            const shot = shotAt(story, elapsed)
            if (shot.index !== beat && shot.beat)
              audio.play(story.set === 'court' ? 145 : 355, 0.12, story.set === 'court' ? 52 : 590)
            beat = shot.index
          }
          setFilm(story ? { story, elapsed } : undefined)
          setState(hudFrame(g))
          last = now
          phase = key
        }
      },
      (reason) => {
        stop()
        setPanel('multi')
        setProblem(reason)
      },
      () => paused.current,
    )
  }
  function togglePause() {
    pad.clear()
    paused.current = !pause && !session?.code
    setPause(!pause)
  }
  useEffect(() => {
    const previous = document.title
    document.title = 'Bovrilocracy'
    return () => {
      document.title = previous
    }
  }, [])
  useEffect(() => {
    still.current = pause || (session ? !playing : panel !== 'menu')
  }, [pause, session, playing, panel])
  useEffect(() => {
    const node = canvas.current!
    if (!node.getContext('webgl2', { antialias: true, alpha: true })) {
      setFailed(true)
      return
    }
    const scene = village(node)
    view.current = scene
    let frame = 0,
      last = 0
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      const { story: queued, start } = movie.current
      const story = live.current?.phase === 'night' && !live.current.cutaway ? null : queued
      if (now - last < (story ? 30 : still.current ? 800 : live.current?.phase === 'night' ? 12 : 32)) return
      last = now
      const elapsed = (now - start) / 1000
      const atMap = story && live.current?.phase === 'workshop' && !shotAt(story, elapsed).beat
      const office = atMap && venue.current === 'office'
      scene.draw(
        live.current,
        currentId.current,
        now * 0.001,
        overview.current,
        office ? { set: 'office', heading: 'Government office', beats: [] } : story,
        elapsed,
        (!!atMap && venue.current === 'town') ||
          (!!live.current && overview.current && !story && travelling(live.current, currentId.current)),
      )
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      view.current = null
      scene.dispose()
      room.current?.close()
      audio.close()
    }
  }, [audio])
  useEffect(() => {
    if (!inPlay || pause) return
    function down(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || live.current?.cutaway) return
      if (e.code === 'KeyM' && !e.repeat) overview.current = !overview.current
      if (e.code === 'Escape') {
        paused.current = !session?.code
        setPause(true)
      }
      if (/^(Key[WASDERF]|Space|Tab|ShiftLeft|Arrow(Left|Right|Up|Down))$/.test(e.code)) {
        e.preventDefault()
        pad.press(e.code)
      }
    }
    const up = (e: KeyboardEvent) => pad.release(e.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', pad.clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', pad.clear)
      pad.clear()
    }
  }, [pad, inPlay, pause, session])
  const home = !session && panel === 'menu'
  return (
    <main
      ref={fullscreen.root}
      onClick={fullscreen.onAction}
      className={'gp' + (playing ? ' gp-night' : '')}
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest('button')) audio.start()
      }}
    >
      <canvas
        ref={canvas}
        aria-label={film?.story.heading ?? 'Isometric island village'}
        onPointerDown={(e) => {
          if (!playing || pause) return
          e.currentTarget.setPointerCapture(e.pointerId)
          pad.aim(e.clientX, e.clientY)
          pad.press('PointerBomb')
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pad.aim(e.clientX, e.clientY)
        }}
        onLostPointerCapture={() => pad.release('PointerBomb')}
      />
      {!playing && (
        <div className="gp-corners">
          {home ? (
            <Link to="/">
              <Icon icon={faArrowLeft} /> Home
            </Link>
          ) : (
            <button onClick={stop}>
              <Icon icon={faArrowLeft} />
              {session ? ' Leave' : ' Back'}
            </button>
          )}
          {fullscreen.button}
          <button
            aria-label={muted ? 'Enable sound' : 'Mute'}
            onClick={() => {
              audio.toggle(muted)
              setMuted(!muted)
            }}
          >
            <Icon icon={muted ? faVolumeXmark : faVolumeHigh} />
          </button>
        </div>
      )}
      {home && (
        <section className="gp-menu">
          <h1 aria-label="Bovrilocracy">
            <span className="gp-ribbon">
              <Icon icon={faCrown} /> MINISTRY OF BEEF
            </span>
            <span>BOVRIL</span>
            <span>OCRACY</span>
          </h1>
          <button className="gold" disabled={failed} onClick={() => start(true)}>
            <Icon icon={faUser} /> Singleplayer
          </button>
          <button disabled={failed} onClick={() => setPanel('multi')}>
            <Icon icon={faUsers} /> Multiplayer
          </button>
          <div className="gp-links">
            <button className="gp-book" onClick={() => setPanel('arcade')}>
              Arcade
            </button>
            <button className="gp-book" onClick={() => setPanel('help')}>
              <Icon icon={faBookOpen} /> How to play
            </button>
          </div>
          {failed && <p>This game needs WebGL 2. Enable hardware acceleration and reload.</p>}
        </section>
      )}
      {film && !playing && state && session && !blocked && !pause ? (
        <SceneOverlay
          key={state.phase}
          g={state}
          session={session}
          send={send}
          skip={skip}
          visit={(v) => {
            venue.current = v
          }}
          pick={(x, y) => view.current?.pickSector(x, y) ?? -1}
          {...film}
        />
      ) : (
        !home &&
        (!playing || pause) && (
          <div className="gp-layer" key={blocked ? 'blocked' : state?.phase}>
            <section className="gp-panel">
              {blocked ? (
                <Calculators send={send} solo={state?.players.length === 1} />
              ) : pause ? (
                <>
                  <h2>{session?.code ? 'Still live' : 'Paused'}</h2>
                  <Help />
                  <button className="gold" onClick={togglePause}>
                    Resume
                  </button>
                  <div className="gp-row">
                    {fullscreen.button}
                    <button onClick={stop}>Leave game</button>
                  </div>
                </>
              ) : !session ? (
                panel === 'arcade' ? (
                  <Arcade bonus={bonus} award={setBonus} />
                ) : panel === 'help' ? (
                  <>
                    <h2>How to play</h2>
                    <Help />
                    <button className="gold" onClick={stop}>
                      Got it
                    </button>
                  </>
                ) : (
                  <>
                    <small>{online ? 'Supabase Realtime' : 'Local play · Same browser'}</small>
                    <h2>Co-op party</h2>
                    <p>
                      {online
                        ? 'Public rooms show your name and party to everyone.'
                        : 'Local rooms are visible only in other tabs of this browser.'}
                    </p>
                    <input
                      placeholder="Your name"
                      aria-label="Your name"
                      value={name}
                      maxLength={14}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <div className="gp-row">
                      <button className="gold" onClick={() => start(true, randomCode(), true)}>
                        Create public room
                      </button>
                      <button onClick={() => start(true, randomCode())}>Private room</button>
                    </div>
                    <div className="gp-row">
                      <input
                        aria-label="Room code"
                        placeholder="Room code"
                        value={code}
                        maxLength={6}
                        onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
                      />
                      <button disabled={code.length !== 6} onClick={() => start(false, code)}>
                        Join
                      </button>
                    </div>
                    {problem && <p role="alert">{problem}</p>}
                    <Rooms join={(roomCode) => start(false, roomCode)} />
                  </>
                )
              ) : !state ? (
                <h2>Connecting…</h2>
              ) : (
                <>
                  {state.time > 0 && <span className="gp-clock">{Math.ceil(state.time)}s</span>}
                  <Council g={state} session={session} send={send} />
                </>
              )}
            </section>
          </div>
        )
      )}
      {playing && !pause && me && (
        <HUD
          g={state}
          id={me.id}
          expanded={overview.current}
          scene={view.current}
          pad={pad}
          pause={togglePause}
          send={send}
          zoom={() => {
            overview.current = !overview.current
          }}
        />
      )}
    </main>
  )
}

function Help() {
  return (
    <>
      <p>
        Each of 20 sectors casts one vote at dawn. No walls or less than 30% happiness means a Republican vote.
        They win with 11. A tie keeps you in office. Hold 15 seats for two laws or all 20 for four.
      </p>
      <div className="gp-guide">
        <b>Move</b> WASD · left stick
        <br />
        <b>Travel</b> The arrow points to the next bridge. Hold F / RB to follow the route. Each second left on
        arrival earns 1 scrap. Finish errands and grab leftover pickups before the next swarm starts. Collect gold
        crates on detours.
        <br />
        <b>Bovril</b> Run to the red van during each attack or collect jars on detours. Each gives three wider
        bombs. Score four KOs with one Bovril bomb for +2 local happiness, up to three times per district each day.
        <br />
        <b>Zoom</b> M · tap the map. Red houses need help.
        <br />
        <b>Dash</b> Tab · B / Circle
        <br />
        <b>Bomb</b> Hold and drag to aim · hold Space / A to auto-aim
        <br />
        <b>Throw</b> E / X near a zombie to hurl it at another
        <br />
        <b>Repair</b> Tap a nearby damaged house or use R / Y / Fix, even on the road. One kit rebuilds the whole
        house.
      </div>
      <p>
        Dash, throw and land a bomb within five seconds for three scrap. A close dash interrupts a bite. Dash
        beneath a floating roof to jump to another ruin.
      </p>
      <p>
        Gerrard handles booked repairs automatically. Type FIX 07 at his terminal to prioritise house 7 and save
        two seconds. Protect ten homes to earn a kit. Three medical bags rebuild everything. The blue Big Bang
        clears the map. Basketball gives unlimited range for 12 seconds. Score three times for Rage Essence.
      </p>
    </>
  )
}

function Rooms({ join }: { join: (code: string) => void }) {
  const [rooms, setRooms] = useState<Listing[] | null>([])
  useEffect(() => browseRooms(setRooms), [])
  return (
    <section className="gp-rooms" aria-label="Room browser">
      <h3>
        Open rooms <span>{rooms?.length ?? '–'}</span>
      </h3>
      {!rooms ? (
        <p role="status">Room list unavailable. You can still join by code.</p>
      ) : !rooms.length ? (
        <p role="status">No open rooms yet. Start a public room to appear here.</p>
      ) : (
        <div>
          {rooms.map((r) => (
            <button key={r.code} onClick={() => join(r.code)}>
              <span>
                <b>{r.party}</b>
                <span>
                  {r.host} · {r.difficulty === 'relaxed' ? 'Relaxed' : 'Classic'} · {r.players}/4
                </span>
              </span>
              <strong>Join →</strong>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function marker({ x, z }: Point) {
  return { left: 50 + (x - z) * 1.45 + '%', top: 50 + (x + z) * 1.45 + '%' }
}

function travelling(g: Game, id: string) {
  const p = g.players.find((v) => v.id === id)
  return g.phase === 'night' && !!p && (g.travel > 0 || !inSector(p))
}
function Travel({
  repairIndex,
  g,
  id,
  zoom,
  expanded,
  scene,
  pad,
}: {
  g: Game
  id: string
  zoom: () => void
  expanded: boolean
  repairIndex: number
  scene: View | null
  pad: ReturnType<typeof controls>
}) {
  const [selected, select] = useState(-1)
  const p = g.players.find((v) => v.id === id)!
  const { path } = route(g, p)
  const here = absolute(g, p)
  const bridge = bridgeAhead(path)
  const dx = bridge.x - here.x,
    dz = bridge.z - here.z
  const index = districtAt(here.x, here.z)
  const districtName = places[index]?.name
  const target = sectors[g.sector]
  const angle = Math.atan2((dx + dz) * 0.7, dx - dz)
  const supply = g.loot.find((v) => v.sector === selected)
  const title =
    target.name +
    (g.other && !g.other.resolved ? ' · Also ' + sectors[g.other.sector].name : '') +
    (g.travel ? ' · Horde in ' + Math.ceil(g.travel) + 's' : ' · Under attack!')
  if (expanded) {
    const project = projectTown(window.innerWidth, window.innerHeight)
    return (
      <section className="gp-film gp-town gp-travel-map">
        <div className="gp-location">
          {title}
          <small>White dot · you · Gold line · fastest route · Pick a sector for supplies</small>
        </div>
        <svg className="gp-line">
          <polyline
            points={path
              .map((v) => {
                const pt = project(v)
                return pt.left + ',' + pt.top
              })
              .join(' ')}
            fill="none"
            stroke="#ffda42"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {g.players.map((v, i) => {
            const pt = project(absolute(g, v))
            return (
              <circle
                key={v.id}
                cx={pt.left}
                cy={pt.top}
                r="7"
                stroke="#26203d"
                strokeWidth="3"
                fill={v.id === id ? 'white' : colours[i]}
              />
            )
          })}
        </svg>
        <Names g={g} selected={selected < 0 ? g.sector : selected} choose={select} />
        <div className="gp-caption">
          <strong>
            {selected < 0
              ? (districtName ? 'You’re in ' + districtName : 'Between districts') + ' · Clock running'
              : places[selected].name +
                ' · ' +
                (supply
                  ? supply.kind === bovril
                    ? 'Bovril · +5 local happiness · 3 wider blasts'
                    : lootNames[supply.kind]
                  : selected === g.sector || (selected === g.other?.sector && !g.other.resolved)
                    ? 'Defend here'
                    : 'No supplies')}
          </strong>
          <button className="gold" onClick={zoom}>
            Back to streets · M
          </button>
        </div>
      </section>
    )
  }
  return (
    <>
      <div className={'gp-news gp-trip' + (g.travel ? '' : ' danger')}>{title}</div>
      <button className="gp-map gp-travel-mini" onClick={zoom} aria-label="Open town map" title="Town map (M)">
        <svg viewBox="-106 -106 212 212">
          {places.map(({ x, z }, i) => (
            <rect
              key={i}
              x={x - 16}
              y={z - 16}
              rx="5"
              width="32"
              height="32"
              fill={
                i === g.sector || (g.other && !g.other.resolved && i === g.other.sector)
                  ? '#ff554a'
                  : i === sectors.length
                    ? '#eedbb8'
                    : '#458379'
              }
              stroke={i === g.sector ? '#ffdb39' : 'none'}
              strokeWidth="4"
            />
          ))}
          {g.loot.map((v) => (
            <circle
              key={v.sector}
              cx={v.x}
              cy={v.z}
              r="3.8"
              fill={v.kind === bovril ? '#ee3446' : '#ffd96a'}
              stroke={v.kind === bovril ? '#ffdc74' : 'none'}
              strokeWidth="1.5"
            />
          ))}
          <polyline
            points={path.map((v) => v.x + ',' + v.z).join(' ')}
            stroke="#ffe357"
            strokeWidth="5"
            fill="none"
          />
          {g.players.map((v, i) => {
            const w = absolute(g, v)
            return (
              <circle
                key={v.id}
                cx={w.x}
                cy={w.z}
                r="8"
                stroke="#211d35"
                strokeWidth="3"
                fill={v.id === id ? 'white' : colours[i]}
              />
            )
          })}
        </svg>
        <span>Map · M</span>
      </button>
      {g.loot.map((v) => (
        <div
          className={v.kind === bovril ? 'gp-name gp-loot gp-bovril' : 'gp-name gp-loot'}
          key={v.sector}
          ref={scene?.anchor({ x: v.x - target.x, z: v.z - target.z }, v.kind === bovril ? 4.1 : 2.8)}
        >
          {lootNames[v.kind]}
        </div>
      ))}
      {sectors[index]?.homes.map((h, i) => {
        const walls = wallsAt(g, index)[i]
        if (walls >= 4) return null
        const ready = repairIndex === i && g.kits > 0
        return (
          <div
            key={i}
            className={ready ? 'gp-wall ready' : 'gp-wall'}
            ref={scene?.anchor(
              { x: sectors[index].x + h.x - target.x, z: sectors[index].z + h.z - target.z },
              4.4,
            )}
          >
            {ready ? 'FIX' : walls === 0 ? 'FLOATING' : null}
            {[0, 1, 2, 3].map((n) => (
              <i key={n} style={{ opacity: n < walls ? 1 : 0.22 }} />
            ))}
            {walls > 0 && <WallHealth walls={walls} house={i} />}
          </div>
        )
      })}
      <div className="gp-route-note">
        <strong>
          {repairIndex >= 0
            ? g.kits
              ? 'Fix house ' + (repairIndex + 1)
              : 'Wall kit needed'
            : g.cheerTime > 0
              ? g.cheer
              : (districtName ?? 'Between districts')}
        </strong>
        {!inSector(p) ? (
          <button onPointerDown={(e) => pad.hold('Route', e.currentTarget, e.pointerId)}>
            <svg viewBox="-16 -16 32 32" style={{ transform: 'rotate(' + angle + 'rad)' }}>
              <path d="M-14 -10 L14 0 -14 10 -8 0Z" fill="currentColor" />
            </svg>
            <span>
              Hold<span className="gp-route-key"> F to follow</span>
            </span>
          </button>
        ) : (
          <strong>In position · {g.remaining} incoming</strong>
        )}
      </div>
      {!inSector(p) && (
        <div className="gp-compass" ref={scene?.anchor(p, 1)}>
          <svg viewBox="-18 -18 36 36" style={{ transform: 'rotate(' + angle + 'rad) translateX(58px)' }}>
            <path
              d="M-11 -12 L14 0 -11 12 -5 0Z"
              fill="#ffe03e"
              stroke="#241939"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </>
  )
}

function WallHealth({ walls, house }: { walls: number; house: number }) {
  const count = Math.ceil(walls)
  const health = walls - count + 1
  const percent = Math.ceil(health * 100)
  return (
    <span
      role="progressbar"
      aria-label={'House ' + (house + 1) + ' current wall health'}
      aria-valuenow={percent}
      className={'gp-integrity' + (health <= 0.25 ? ' critical' : health <= 0.5 ? ' worn' : '')}
    >
      <span key={count} style={{ transform: 'scaleX(' + health + ')' }} />
    </span>
  )
}

function HUD({
  g,
  id,
  scene,
  expanded,
  pad,
  pause,
  send,
  zoom,
}: {
  g: Game
  id: string
  scene: View | null
  expanded: boolean
  pad: ReturnType<typeof controls>
  pause: () => void
  send: (a: Action) => void
  zoom: () => void
}) {
  const { homes, name } = sectors[g.sector]
  const p = g.players.find((v) => v.id === id)!
  const boss = g.enemies.find((e) => e.boss)
  const [command, setCommand] = useState('')
  const [terminal, setTerminal] = useState(false)
  const thumb = useRef<HTMLSpanElement>(null)
  function moveStick(x: number, z: number) {
    // Thumb movement shouldn't re-render the map or rebuild every house label.
    if (thumb.current) thumb.current.style.transform = `translate(${x * 50}%, ${z * 50}%)`
    pad.move({ x, z })
  }
  function steer(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - rect.left - rect.width / 2
    const dy = e.clientY - rect.top - rect.height / 2
    const scale = Math.max(rect.width / 4, Math.hypot(dx, dy))
    moveStick(dx / scale, dy / scale)
  }
  const actions = [
    ['Tab', 'Dash', p.dash],
    ['KeyE', 'Throw', p.toss],
    ['KeyR', 'Fix', 0],
    ['Space', p.bovrilShots && !p.dunk ? 'Bovril ×' + p.bovrilShots : 'Bomb', p.bomb],
  ] as const

  const trip = travelling(g, id)
  useEffect(() => {
    if (trip && expanded) pad.move({ x: 0, z: 0 })
  }, [trip, expanded, pad])
  const stop = clearedDistrict(g, p)
  const supplies = stop ?? g
  const mission = stop ? { ...g, incident: stop.incident } : g
  const shift = stop ? offsetFromFront(g, stop.sector) : { x: 0, z: 0 }
  const at = (item: Point) => ({ x: item.x + shift.x, z: item.z + shift.z })
  const twist = active(g)
  const t = g.incident
  const hijack = twist === 'prank' && !t.stage
  const repairs = repairOptions(g, p)
  const target = repairs.houses[0] ?? -1
  const event = eventFor(g.night)
  const alibi = eventFor(g.night + 1) === 1

  function news() {
    if (!g.walls.some(Boolean)) return name + ' will vote Republican! Rebuild before dawn.'
    if (g.earlyScrap && g.fightSeconds < 2.5) return name + ' · Early arrival · +' + g.earlyScrap + ' scrap'
    if (g.other && !g.other.resolved)
      return (
        name +
        ' · ' +
        g.enemies.length +
        ' left / ' +
        sectors[g.other.sector].name +
        ' · ' +
        (g.other.travel ? 'in ' + Math.ceil(g.other.travel) + 's' : g.other.enemies.length + ' left')
      )
    if (g.fightSeconds < 3 && g.night > 1) return name + ' under attack · ' + happiness(g, g.sector) + '% happy'
    if (g.cheerTime > 0) return g.cheer
    if (g.flash > 0) return 'House ' + (g.fixed + 1) + ' rebuilt!'
    if (happiness(g, g.sector) < 30) return name + ' · Below 30% · Repair walls to win votes'
    if (g.bell >= 0) return g.answered ? 'Door answered · +1 kit' : 'Ding dong! Run to the doorbell!'
    if (g.stun) return 'Horde stunned · ' + Math.ceil(g.stun) + 's'
    if (g.pulled > 0) return 'First Cause · Gravity well'
    if (boss?.armour) return 'Armour ×' + boss.armour + ' · Throw a zombie!'
    if (boss) return 'Grape Man · ' + boss.hp + ' HP'
    if (g.night === 1 && g.fightSeconds < 5) return name + ' · Hold Space, A or Bomb to auto-aim'
    if (target >= 0 && g.kits) return 'Repair nearby · Tap house or use Fix'
    if (event === 2 && !g.crash && !g.leaf && !g.policies.includes('ark'))
      return 'Find the olive leaf before the flood'
    if (event === 1 && !g.crash && !g.cleared)
      return g.guilty
        ? 'Protesters at the next attack'
        : g.players.some((v) => v.perk === 'server')
          ? 'Crash backup ready'
          : 'Wall Street crash at mid-day'
    if (alibi && !g.alibi) return 'Check Jay’s door for an alibi'
    if (p.dunk > 0) return p.threes * 3 + ' pts · Three baskets earn Rage Essence'
    if (p.boost > 0) return 'Rage Essence · ' + Math.ceil(p.boost) + 's'
    if (alibi && g.alibi) return 'Alibi secured' + (g.bags.length ? ' · ' + g.saved + '/3 bags' : '')
    return g.saved === 3
      ? 'All bags rescued'
      : g.bags.length
        ? g.saved + '/3 rescue bags · 10 homes earn a kit'
        : 'Protect 10 homes to earn a kit'
  }
  return (
    <div className="gp-hud">
      {!expanded &&
        g.kits > 0 &&
        repairs.houses.map((house) => {
          const sector = repairs.sector
          const home = sectors[sector].homes[house]
          const shift = offsetFromFront(g, sector)
          return (
            <button
              key={sector + '-' + house}
              className="gp-house-tap"
              aria-label={'Repair house ' + (house + 1)}
              ref={scene?.anchor({ x: home.x + shift.x, z: home.z + shift.z }, 2.1)}
              onClick={() => send({ type: 'repair', sector, house })}
            />
          )
        })}
      {p.dunk > 0 && (
        <div
          className={'gp-goat' + (p.dunk <= 3 ? ' expiring' : '')}
          role="progressbar"
          aria-label="GOAT mode remaining"
          aria-valuemax={p.dunkDuration}
          aria-valuenow={Math.ceil(p.dunk)}
          aria-valuetext={Math.ceil(p.dunk) + ' seconds left'}
        >
          <Icon icon={faBasketball} /> GOAT <b>{Math.ceil(p.dunk)}s</b>
          <span>
            <i style={{ transform: 'scaleX(' + p.dunk / p.dunkDuration + ')' }} />
          </span>
        </div>
      )}
      {!(trip && expanded) && (
        <div className="gp-status">
          <strong>
            Day {g.night} · {g.completed + '/' + g.goal + ' attacks'}
          </strong>
          <span>
            <b>{votes(g)}/20 votes</b> · {happiness(g, g.sector)}% happy · {g.kits} {g.kits === 1 ? 'kit' : 'kits'}{' '}
            · {g.scrap} scrap
          </span>
          <button onClick={pause} aria-label="Game menu">
            <Icon icon={faPause} />
          </button>
        </div>
      )}
      {(!trip || (stop && !expanded)) && (
        <>
          {stop && (
            <>
              {stop.assignments.map((a) => (
                <div
                  key={a.id}
                  className="gp-name"
                  ref={scene?.anchor(at(sectors[stop.sector].homes[a.house]), 6.6)}
                >
                  ⚑ {g.players.find((v) => v.id === a.id)?.name}
                </div>
              ))}
              {stop.bell >= 0 && (
                <div
                  className="gp-name gp-objective"
                  ref={scene?.anchor(at(sectors[stop.sector].homes[stop.bell]), 4.8)}
                >
                  Ding dong!
                </div>
              )}
              {alibi && !g.alibi && (
                <div className="gp-name gp-objective" ref={scene?.anchor(at(sectors[stop.sector].homes[0]), 4.2)}>
                  JAY
                </div>
              )}
            </>
          )}
          <Bulletin g={mission} send={send} />
          {active(mission) &&
            mission.incident.pins.map((m, i) => (
              <div
                key={i}
                className={'gp-name gp-objective' + (active(mission) === 'blue' ? ' gp-blue' : '')}
                ref={scene?.anchor(at(m), m.house !== undefined ? 2.45 : 1.2)}
              >
                {active(mission) === 'decoy' && expanded ? (i ? 'Real' : 'Fake') : m.icon}
              </div>
            ))}

          {supplies.pickups.map((v) => (
            <div
              key={v.kind}
              className={v.kind === 'van' ? 'gp-name gp-loot gp-bovril' : 'gp-name'}
              ref={scene?.anchor(at(v), v.kind === 'van' ? 4.25 : 1.9)}
            >
              {v.kind === 'van'
                ? 'Bovril ×3'
                : v.kind === 'bang'
                  ? 'Big Bang'
                  : v.kind === 'leaf'
                    ? 'Olive leaf'
                    : 'GOAT'}
            </div>
          ))}
        </>
      )}
      {trip ? (
        <Travel repairIndex={target} {...{ g, id, zoom, expanded, scene, pad }} />
      ) : (
        <>
          <div className="gp-news">{twist === 'babel' ? '⚒ + ⚒' : news()}</div>
          {g.enemies.map(
            (e) =>
              e.tag && (
                <div key={e.id} className="gp-name gp-tag" ref={scene?.anchor(e, e.tag === 'Giant' ? 7 : 2.1)}>
                  {e.tag}
                </div>
              ),
          )}
          {twist === 'eye' &&
            g.players.map(
              (v) =>
                v.id === t.actor && (
                  <div key={v.id} className="gp-name" ref={scene?.anchor(v, 3)}>
                    ◉
                  </div>
                ),
            )}
          {g.players.map(
            (v, i) =>
              g.sector === g.attacked[0] &&
              v.pin >= 0 && (
                <div
                  key={v.id}
                  className="gp-name"
                  ref={scene?.anchor(homes[v.pin], 6.6)}
                  style={{ color: colours[i] }}
                >
                  {v.checked ? '✓' : '⚑'} {v.name}
                </div>
              ),
          )}
          <button
            className={hijack ? 'gp-map gp-pranked' : 'gp-map'}
            onClick={zoom}
            title="Zoom map (M)"
            aria-label="Zoom map"
          >
            {homes.map((h, i) => (
              <i
                key={i}
                style={{
                  ...marker(h),
                  background: g.walls[i]
                    ? g.enemies.some((e) => e.target === i)
                      ? '#ff5c57'
                      : g.walls[i] < 4
                        ? '#ff994d'
                        : '#ffe29d'
                    : '#68647d',
                }}
              />
            ))}
            {g.enemies.map((e) => (
              <i key={'z' + e.id} className="gp-zed" style={marker(e)} />
            ))}
            {g.bell >= 0 && <b style={marker(homes[g.bell])}>!</b>}
            {alibi && !g.alibi && <b style={marker(homes[0])}>J</b>}
            {twist &&
              t.pins.map((m, i) => (
                <b key={'event' + i} style={marker(m)}>
                  {twist === 'decoy' && expanded ? (i ? '✓' : '×') : '!'}
                </b>
              ))}
            {p.pin >= 0 && <b style={marker(homes[p.pin])}>⚑</b>}
            {g.bags.map((b, i) => (
              <b key={i} style={marker(b)}>
                +
              </b>
            ))}
            {g.players.map(
              (v, i) =>
                inSector(v) && (
                  <em key={i} style={{ ...marker(v), background: v.id === id ? '#fff' : colours[i] }} />
                ),
            )}
            <span>{expanded ? name : g.walls.filter(Boolean).length + '/' + homes.length}</span>
          </button>
          {homes.map((h, i) =>
            expanded ||
            g.walls[i] < 4 ||
            g.enemies.some((e) => e.target === i) ||
            g.guard === i ||
            (g.flash > 0 && i === g.fixed) ||
            g.bell === i ||
            (i === 0 && alibi && !g.alibi) ||
            target === i ? (
              <div
                key={i}
                className={
                  'gp-wall' +
                  ((g.flash > 0 && i === g.fixed) || (target === i && g.kits)
                    ? ' ready'
                    : g.enemies.some((e) => e.target === i)
                      ? ' danger'
                      : '')
                }
                ref={scene?.anchor(h, 4.4)}
              >
                {g.district === Math.floor(i / 4) ? '★ ' : ''}
                {g.bell === i
                  ? 'DING DONG'
                  : i === 0 && alibi && !g.alibi
                    ? 'JAY'
                    : g.guard === i
                      ? 'GUARD'
                      : g.flash > 0 && g.fixed === i
                        ? 'FIXED'
                        : g.orders
                          ? '#' + (i + 1)
                          : ''}
                {g.walls[i]
                  ? [0, 1, 2, 3].map((v) => <i key={v} style={{ opacity: v < g.walls[i] ? 1 : 0.22 }} />)
                  : 'FLOATING'}
                {g.walls[i] > 0 && <WallHealth walls={g.walls[i]} house={i} />}
              </div>
            ) : null,
          )}
          {g.players.map((v, i) =>
            v.id === id ? null : (
              <div key={v.id} className="gp-name" ref={scene?.anchor(v, 2.4)} style={{ color: colours[i] }}>
                {v.name}
              </div>
            ),
          )}
          {g.orders > 0 && (
            <div className="gp-terminal">
              {terminal ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const m = /^fix\s*(\d{1,2})$/i.exec(command.trim())
                    if (m && g.walls[Number(m[1]) - 1] < 4) {
                      send({ type: 'priority', value: Number(m[1]) - 1 })
                      setCommand('')
                      setTerminal(false)
                    }
                  }}
                >
                  <input
                    autoFocus
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    placeholder="FIX 07"
                    aria-label="Gerrard’s terminal"
                  />
                  <button>Run</button>
                  <button type="button" onClick={() => setTerminal(false)}>
                    <Icon icon={faXmark} />
                  </button>
                </form>
              ) : (
                <button disabled={g.priority >= 0} onClick={() => setTerminal(true)}>
                  Gerrard · {Math.ceil(g.service)}s {g.priority >= 0 ? '→ #' + (g.priority + 1) : '>_'}
                </button>
              )}
            </div>
          )}
        </>
      )}
      {!(trip && expanded) && (
        <>
          <div
            className="gp-stick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              steer(e)
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e)
            }}
            onLostPointerCapture={() => moveStick(0, 0)}
          >
            <span ref={thumb} />
          </div>
          <div className="gp-actions">
            {actions
              .filter(([key]) => !trip || key === 'Tab' || key === 'KeyR')
              .map(([key, title, cooldown]) => (
                <button
                  key={key}
                  disabled={key === 'KeyR' && (!g.kits || target < 0)}
                  className={key === 'KeyR' ? 'gp-fix' : cooldown ? 'cool' : ''}
                  onPointerDown={(e) => pad.hold(key, e.currentTarget, e.pointerId)}
                >
                  <kbd>{key.replace('Key', '')}</kbd>
                  {title}
                </button>
              ))}
          </div>
        </>
      )}
    </div>
  )
}

function Calculators({ send, solo }: { send: (a: Action) => void; solo: boolean }) {
  const [more, setMore] = useState(false)
  const [windows, setWindows] = useState(() => [0, 1, 2, 3, 4])
  return (
    <>
      <small>Windows 98 · Trojan detected</small>
      <h2>Calculator.exe</h2>
      <p>{solo ? 'Paused.' : 'Your party is still playing.'} Dismiss the calculators to get back in.</p>
      <div className="gp-desktop">
        {windows.map((i) => (
          <div
            className="gp-calculator"
            key={i}
            style={{ left: [2, 54, 24, 3, 58, 17, 46, 11][i] + '%', top: [2, 7, 33, 63, 66, 17, 42, 50][i] + '%' }}
          >
            <div>
              Calc{' '}
              <button
                aria-label={'Close calculator ' + (i + 1)}
                onClick={() => {
                  if (windows.length === 1) send({ type: 'dismiss' })
                  else setWindows(windows.filter((n) => n !== i))
                }}
              >
                ×
              </button>
            </div>
            <span>5 × 4 = 20</span>
          </div>
        ))}
      </div>
      <strong>{windows.length} remaining</strong>
      {!more && (
        <button
          onClick={() => {
            setMore(true)
            setWindows([...windows, 5, 6, 7])
          }}
        >
          OK · Open more calculators?
        </button>
      )}
    </>
  )
}
