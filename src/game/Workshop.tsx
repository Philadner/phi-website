import { useState } from 'react'
import {
  bills,
  devices,
  ministries,
  districts,
  extraBill,
  tradeCost,
  repairCost,
  type Player,
  events,
  eventFor,
  fleet,
  inks,
  prizes,
  serviceTime,
  waveSize,
  type Game,
  type Action,
} from './engine'

export function Workshop({ g, p, send, host }: { p: Player; g: Game; send: (a: Action) => void; host: boolean }) {
  const [page, setPage] = useState('Repairs')
  const [text, setText] = useState('')
  const [labels, setLabels] = useState(false)
  const day = g.night + 1
  const event = eventFor(day)
  const extra = extraBill(g)
  const last = g.fired[g.fired.length - 1]
  return (
    <>
      <strong>
        {g.scrap} scrap · {g.tickets} tickets · {g.kits} {g.kits === 1 ? 'kit' : 'kits'} · {g.orders}{' '}
        {g.orders === 1 ? 'job' : 'jobs'}
      </strong>
      <div className="gp-perks">
        {['Repairs', 'Slots', 'Missiles', 'Colour', 'Council', 'Plan'].map((v) => (
          <button key={v} aria-pressed={page === v} onClick={() => setPage(v)}>
            {v}
          </button>
        ))}
      </div>
      {g.offline && <small>{g.offline} offline for patching</small>}
      {page === 'Repairs' && (
        <>
          <h3>Gerrard’s house calls</h3>
          {g.faxed && <strong>Perfect repairs! The council faxed a duplicate job.</strong>}
          <p>He rebuilds the weakest house every {serviceTime(g)}s during defence. Unused jobs carry over.</p>
          <button
            disabled={g.offline === 'Repairs' || g.scrap < repairCost(g)}
            onClick={() => send({ type: 'order' })}
          >
            Book a repair · {repairCost(g)} scrap
          </button>
          <div className="gp-row">
            <button disabled={g.scrap < 3} onClick={() => send({ type: 'kiln' })}>
              Kiln · 3 scrap
            </button>
            <button disabled={g.scrap < 6 || g.hammer} onClick={() => send({ type: 'hammer' })}>
              {g.hammer ? 'Iron tools equipped' : 'Iron tools · 6 scrap'}
            </button>
          </div>
          <p>
            Fire a kit for the following dawn ({g.kiln} queued). Iron tools make kits patch neighbouring homes too.
          </p>
          <p>Feeling lucky? Trade scrap for tickets at Slots. Press R or Fix beside a damaged house.</p>
        </>
      )}
      {page === 'Slots' && (
        <>
          <div className="gp-reel">
            <span>Jay’s slots · 50 tickets</span>
            <span className={g.spin ? 'gp-spinning' : ''}>
              {g.spin
                ? prizes[Math.floor(g.spin * 14) % prizes.length]
                : g.prize === -1
                  ? 'Win up to 4 wall kits'
                  : prizes[g.prize]}
            </span>
            <span>Party tickets only · No cash value</span>
          </div>
          <div className="gp-row">
            <button
              disabled={g.offline === 'Slots' || g.scrap < tradeCost(g)}
              onClick={() => send({ type: 'trade' })}
            >
              {tradeCost(g)} scrap → 50 tickets
            </button>
            <button
              disabled={g.offline === 'Slots' || !!g.spin || g.tickets < 50}
              onClick={() => send({ type: 'spin' })}
            >
              Spin · 50
            </button>
          </div>
          <p>Each kit rebuilds one house. Run to the roof and press R or tap Fix.</p>
        </>
      )}
      {page === 'Missiles' && (
        <>
          <p>
            {g.shotsLeft} guesses · {g.missiles} strikes ready. Every hit loads three automatic strikes. Sink the
            fleet for three kits.
          </p>
          <div className="gp-fleet">
            {Array.from(fleet, (v, i) => (
              <button
                key={i}
                aria-label={'Fire ' + (i % 10) + ' ' + Math.floor(i / 10)}
                disabled={g.offline === 'Missiles' || !g.shotsLeft || g.fired.includes(i)}
                className={g.fired.includes(i) && v === 'X' ? 'gold' : ''}
                onClick={() => send({ type: 'fire', value: i })}
              >
                {g.fired.includes(i) ? v : ''}
              </button>
            ))}
          </div>
          {last !== undefined && (
            <strong>{fleet[last] === 'X' ? 'Hit!' : 'Miss!'} · Grid carries over tomorrow</strong>
          )}
        </>
      )}
      {page === 'Colour' &&
        (g.rush ? (
          <h3>18s of Rage for everyone!</h3>
        ) : (
          <>
            <p>Type the ink colour three times in a row to start the night with Rage Essence. {g.streak}/3</p>
            <div className="gp-ink" style={{ color: inks[g.ink.ink] }}>
              {inks[g.ink.word]}
            </div>
            {labels && <strong>Ink · {inks[g.ink.ink]}</strong>}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                send({ type: 'ink', value: text })
                setText('')
              }}
            >
              <input
                aria-label="Ink colour"
                value={text}
                onChange={(e) => setText(e.target.value)}
                autoComplete="off"
              />
              <button>Enter</button>
            </form>
            <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
              Colourblind mode
            </button>
          </>
        ))}
      {page === 'Council' && (
        <>
          <h3>Elect a minister</h3>
          <div className="gp-perks">
            {ministries.map((m, i) => (
              <button key={m} aria-pressed={p.minister === i} onClick={() => send({ type: 'minister', value: i })}>
                {m} · {g.players.filter((v) => v.minister === i).length}
              </button>
            ))}
          </div>
          <p>
            The most votes sets tomorrow’s bonus. Works speeds up repairs, Defence adds bomb damage and Finance
            brings two scrap.
          </p>
          {extra && !g.decree && (
            <>
              <h3>Emergency powers</h3>
              <p>Enact {bills[extra][0]} too. Lose a donation and pay one more scrap until you keep a pledge.</p>
              <div className="gp-row">
                {(['skip', 'protest'] as const).map((v) => (
                  <button disabled={!host} key={v} onClick={() => send({ type: 'decree', value: v })}>
                    {v === 'skip' ? 'Skip next vote' : 'Face protesters'}
                  </button>
                ))}
              </div>
            </>
          )}
          <details>
            <summary>Passed laws · {g.policies.length}</summary>
            {g.policies.map((b) => (
              <p key={b}>
                <b>{bills[b][0]}</b> · {bills[b][1]}
              </p>
            ))}
          </details>
          {g.challenge ? (
            <strong>{g.mandate ? 'Funding secured!' : 'Timmy keeps the grant.'}</strong>
          ) : (
            <button disabled={!host || !!g.spin} onClick={() => send({ type: 'challenge' })}>
              Challenge Timmy for funding
            </button>
          )}
          {event !== 5 && (
            <button disabled={!host} aria-pressed={g.war} onClick={() => send({ type: 'war' })}>
              {g.war ? 'Cancel war' : 'Declare war on Grape Man'}
            </button>
          )}
          <p>Defeat Grape Man for two kits and four extra scrap.</p>
        </>
      )}
      {page === 'Plan' && (
        <>
          <h3>{events[event][0]}</h3>
          <p>
            {events[event][1]} {day % 7 === 0 ? 'Rest day · half wave and eight extra seconds.' : ''}
          </p>
          <h3>Bring your own device</h3>
          <div className="gp-perks">
            {devices.map((d, i) => (
              <button key={d} aria-pressed={p.device === i} onClick={() => send({ type: 'device', value: i })}>
                {d}
              </button>
            ))}
          </div>
          <p>
            {['Run 10% faster.', 'FIX commands save four seconds.', 'Timmy earns views twice as fast.'][p.device]}
          </p>
          <h3>Pin an assignment</h3>
          <p>Visit your pin and keep it standing for two scrap. Each row is a district.</p>
          <div className="gp-plan">
            {g.walls.map((w, i) => (
              <button key={i} aria-pressed={p.pin === i} onClick={() => send({ type: 'pin', value: i })}>
                #{i + 1} · {Math.ceil(w)}
                <span>
                  {g.players
                    .filter((v) => v.pin === i)
                    .map((v) => v.name[0])
                    .join(' ')}
                </span>
              </button>
            ))}
          </div>
          <h3>Campaign promise</h3>
          <p>
            Save all four homes in the chosen district to win back support and add a fourth bill to the ballot.
          </p>
          <div className="gp-perks">
            {districts.map((d, i) => (
              <button
                key={d}
                disabled={!host}
                aria-pressed={g.district === i}
                onClick={() => send({ type: 'pledge', value: i })}
              >
                {d}
              </button>
            ))}
          </div>
          <p>
            Each dawn earns two scrap. Earn up to ten more from KOs each day. Keep sectors at 30% happiness or
            higher with at least one wall to win their vote.
          </p>
        </>
      )}
      {page === 'Repairs' && (
        <small>
          {g.passed
            ? 'Law passed · ' + bills[g.passed][0]
            : g.policies.length === Object.keys(bills).length
              ? 'All laws passed · +1 kit'
              : 'Emergency decree · ballot skipped'}
        </small>
      )}
      {host ? (
        <button className="gold" disabled={!!g.spin} onClick={() => send({ type: 'ready' })}>
          Start day {day} · {waveSize(day, g.players.length)} incoming
        </button>
      ) : (
        <p>Waiting for the host to start day {day}…</p>
      )}
      <small>
        {events[event][0]}
        {g.war ? ' + Grape Man' : ''}
      </small>
    </>
  )
}
