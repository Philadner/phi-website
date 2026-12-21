import { townLabels } from './boroughs'
import { useState, useEffect } from 'react'
import { offensive, bills, repairCost, type Game, type Action } from './engine'
import { Workshop } from './Workshop'
import { forecast, shotAt, type Story } from './story'
import { sectors, interests, issues, missing, happiness, republican, votes, wallsAt } from './town'
import type { Session } from './room'

export type Venue = 'office' | 'garage' | 'town'
type Props = {
  story: Story
  elapsed: number
  g: Game
  session: Session
  send: (a: Action) => void
  skip: () => void
  pick: (x: number, y: number) => number
  visit: (venue: Venue) => void
}
export function SceneOverlay({ g, session, story, elapsed, send, skip, pick, visit }: Props) {
  const p = g.players.find((v) => v.id === session.me.id)!
  const host = session.host
  const { beat } = shotAt(story, elapsed)
  const [venue, setVenue] = useState<Venue>('town')
  const [district, select] = useState(-1)
  const [tools, setTools] = useState(false)
  function go(place: Venue) {
    visit(place)
    setVenue(place)
    setTools(false)
  }
  const next = g.nextSector
  const work = g.phase === 'workshop'
  const map = work && !beat && venue === 'town'
  const canSkip = !!beat && (!g.cutaway || host)
  useEffect(() => {
    if (!canSkip) return
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLButtonElement) return
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        skip()
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [canSkip, skip])
  if (tools)
    return (
      <div className="gp-layer">
        <section className="gp-panel gp-hq">
          <button className="gp-back" onClick={() => setTools(false)}>
            ← Back to Gerrard
          </button>
          <Workshop g={g} p={p} send={send} host={host} />
        </section>
      </div>
    )
  const tally = votes(g)
  const heading =
    beat?.set === 'campaign'
      ? 'Party political broadcast'
      : beat?.set === 'studio'
        ? 'Oscar & Oscar  •  Day ' + g.night
        : map
          ? 'You ' + tally + '  •  Republicans ' + (sectors.length - tally)
          : work && !beat && venue === 'office'
            ? 'Government office'
            : story.heading
  const priority = (i: number) => happiness(g, i) - (republican(g, i) ? 110 : 0)
  const chosen =
    district >= 0 ? district : g.city.reduce((worst, _, i) => (priority(i) < priority(worst) ? i : worst), 0)
  const s = sectors[chosen]
  const local = happiness(g, chosen)
  const leaning = republican(g, chosen) ? 'Republican' : 'You'
  const cost = repairCost(g)
  const waiting = <strong>Waiting for the party…</strong>
  const timer = g.time > 0 && !g.cutaway ? ' · ' + Math.ceil(g.time) + 's' : ''
  return (
    <section className={'gp-film' + (map ? ' gp-town' : '')}>
      <div className="gp-location" hidden={beat?.set === 'campaign'}>
        {heading}
        {map && <small>Pick a sector · 11 red votes and you’re out</small>}
      </div>
      {map && (
        <button
          className="gp-visit"
          aria-label="Select a sector or the government office"
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              const change = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1
              select((district + change + sectors.length) % sectors.length)
            }
          }}
          onClick={(e) => {
            if (!e.detail) {
              go('office')
              return
            }
            const hit = pick(e.clientX / window.innerWidth, e.clientY / window.innerHeight)
            if (hit === -2) go('office')
            else select(hit)
          }}
        />
      )}
      {map && (
        <Names g={g} selected={district} choose={(i) => (i === sectors.length ? go('office') : select(i))} />
      )}
      <div className="gp-caption" aria-live="polite">
        {beat ? (
          <div className="gp-words">
            <b>{beat.who}</b>
            <p>{beat.line}</p>
            {canSkip && (
              <button className="gp-book" onClick={skip}>
                Skip ›
              </button>
            )}
          </div>
        ) : g.phase === 'mail' ? (
          p.mail ? (
            waiting
          ) : (
            <>
              <strong>Trust the message?{timer}</strong>
              <div className="gp-decisions">
                <button className="gold" onClick={() => send({ type: 'mail', value: 'report' })}>
                  Report scam<span>10s of rapid fire</span>
                </button>
                <button onClick={() => send({ type: 'mail', value: 'pay' })}>
                  {['Send £30', 'Pay the mafia', 'Plug it in'][g.letter]}
                  <span>+3 scrap · Trojan</span>
                </button>
              </div>
            </>
          )
        ) : g.phase === 'trial' ? (
          p.verdict ? (
            waiting
          ) : (
            <>
              <strong>What’s your verdict?{timer}</strong>
              <div className="gp-decisions">
                <button onClick={() => send({ type: 'trial', value: 'guilty' })}>
                  Guilty<span>Four protesters · −5% happiness</span>
                </button>
                <button onClick={() => send({ type: 'trial', value: 'innocent' })}>
                  Acquit
                  <span>
                    Crash · {g.players.some((v) => v.perk === 'server') ? 'walls backed up' : '−1 wall per house'}
                  </span>
                </button>
                {g.alibi && (
                  <button className="gold" onClick={() => send({ type: 'trial', value: 'alibi' })}>
                    Show the alibi<span>Prevent both</span>
                  </button>
                )}
              </div>
            </>
          )
        ) : g.phase === 'vote' ? (
          <>
            <strong>
              {p.vote
                ? 'Waiting for your party'
                : (g.renewal ? 'Funding ' : 'Law ') + (g.enacted.length + 1) + ' of ' + g.lawLimit}{' '}
              · {g.result}–{sectors.length - g.result}
              {timer}
              {g.enacted.length > 0
                ? ' · ' + (g.renewal ? 'Funded ' : 'Passed ') + bills[g.enacted[g.enacted.length - 1]][0]
                : ''}
            </strong>
            <div className="gp-decisions gp-ballot">
              {g.offers.map((b) => (
                <button
                  className="gp-policy"
                  key={b}
                  aria-pressed={p.vote === b}
                  onClick={() => send({ type: 'vote', value: b })}
                >
                  {bills[b][0]}
                  {g.players.length > 1 ? ' · ' + g.players.filter((v) => v.vote === b).length : ''}
                  {g.renewal ? (
                    <span>+1 wall kit</span>
                  ) : (
                    <span>
                      {offensive.includes(b) ? '⚡ ' : ''}
                      {bills[b][1]}
                    </span>
                  )}
                  <em>+3% happiness · {issues[interests[b]]}</em>
                </button>
              ))}
            </div>
          </>
        ) : g.phase === 'over' ? (
          <>
            <strong>
              Voted out · {g.result}–{sectors.length - g.result} · {g.night - 1} days survived · {g.total} KOs
            </strong>
            {host ? (
              <button className="gold" onClick={() => send({ type: 'replay' })}>
                Play again
              </button>
            ) : (
              waiting
            )}
          </>
        ) : map ? (
          <>
            <strong>
              {district < 0
                ? 'Next attack · ' + sectors[next].name + ' · ' + forecast(g)
                : s.name +
                  ' · ' +
                  local +
                  '% happy · ' +
                  leaning +
                  ' · ' +
                  (48 - missing(g, chosen)) +
                  '/48 walls'}
            </strong>
            <div className="gp-decisions">
              <button onClick={() => go('office')}>{district < 0 ? 'Government office' : 'Help ' + s.name}</button>
              <button onClick={() => go('garage')}>Garage</button>
              {host ? (
                <button className="gold" disabled={!!g.spin} onClick={() => send({ type: 'ready' })}>
                  Start day {g.night + 1}
                </button>
              ) : (
                waiting
              )}
            </div>
          </>
        ) : work && venue === 'office' ? (
          <>
            <strong>
              {s.name} · {local}% happy · {leaning} · {issues[s.interest]} · {g.scrap} scrap
            </strong>
            <div className="gp-decisions">
              <button
                onClick={() => {
                  select(-1)
                  go('town')
                }}
              >
                Town map<span>Pick a sector</span>
              </button>
              <button
                disabled={!host || g.outreach >= 0 || g.city[chosen].anger <= -20}
                onClick={() => {
                  select(chosen)
                  send({ type: 'outreach', value: chosen })
                }}
              >
                {g.outreach >= 0 ? 'Bovril served' : 'Bovril rally'}
                <span>{g.outreach >= 0 ? sectors[g.outreach].name : '+10% here · 3 bombs each tomorrow'}</span>
              </button>
              <button
                className="gold"
                disabled={
                  !host || g.scrap < cost || g.offline === 'Repairs' || wallsAt(g, chosen).every((w) => w >= 4)
                }
                onClick={() => {
                  select(chosen)
                  send({ type: 'rebuild', value: chosen })
                }}
              >
                Rebuild<span>{cost} scrap · weakest house</span>
              </button>
            </div>
          </>
        ) : work ? (
          <>
            <strong>
              {g.scrap} scrap · {g.kits} kits · {g.orders} jobs booked
            </strong>
            <div className="gp-decisions">
              <button onClick={() => go('town')}>Town map</button>
              <button onClick={() => setTools(true)}>Workshop & arcade</button>
              <button
                className="gold"
                disabled={g.scrap < cost || g.offline === 'Repairs'}
                onClick={() => send({ type: 'order' })}
              >
                Book a repair<span>{cost} scrap · next attack</span>
              </button>
            </div>
          </>
        ) : null}
      </div>
    </section>
  )
}

export function Names({ g, selected, choose }: { g: Game; selected: number; choose: (i: number) => void }) {
  const [labels, setLabels] = useState(() => townLabels(window.innerWidth, window.innerHeight))
  useEffect(() => {
    const resize = () => setLabels(townLabels(window.innerWidth, window.innerHeight))
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return (
    <nav aria-label="Town sectors">
      {labels.map(({ name, style }, i) => {
        const office = i === sectors.length
        const happy = office ? null : happiness(g, i)
        const red = !office && republican(g, i)
        const description = office
          ? 'Central government office'
          : `${name} · ${happy}% happy · ${red ? 'Republican' : 'Your party'}`
        return (
          <button
            key={name}
            style={style}
            className={
              'gp-place' +
              (office ? ' hall' : red ? ' red' : '') +
              (selected === i ||
              (g.phase === 'night' && (i === g.sector || (g.other && !g.other.resolved && g.other.sector === i)))
                ? ' chosen'
                : '')
            }
            aria-label={description}
            title={description}
            onClick={() => choose(i)}
          >
            {name}
            {happy !== null && (
              <span className="gp-local-happiness" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="8" fill="currentColor" />
                  <path d="M5.5 5v1m5-1v1" />
                  <path d={happy < 30 ? 'M5 11q3-4 6 0' : 'M5 9q3 4 6 0'} />
                </svg>
                {happy}%
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
