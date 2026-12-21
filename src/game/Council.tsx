import { useState } from 'react'
import { bonuses, colours, bills, perks, raceText, type Action, type Game } from './engine'
import { online, type Session } from './room'

type Props = { g: Game; session: Session; send: (a: Action) => void }
export function Council({ g, session, send }: Props) {
  const {
    host,
    code,
    me: { id },
  } = session
  const p = g.players.find((p) => p.id === id)!

  const [copy, setCopy] = useState(false)
  const [party, setParty] = useState(g.party)
  const waiting = (v: string) => <p className="gp-wait">{v}</p>
  if (g.phase === 'lobby') {
    return (
      <>
        <small>
          {code
            ? host
              ? session.listed
                ? 'Public room'
                : 'Private room'
              : online
                ? 'Co-op · Room code'
                : 'Local tabs · Room code'
            : 'Singleplayer'}
        </small>
        {code ? (
          <button
            className="gp-code"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + code)
                setCopy(true)
              } catch {
                setCopy(false)
              }
            }}
          >
            {code} <span>{copy ? 'Link copied' : 'Copy link'}</span>
          </button>
        ) : (
          <h2>Run for office</h2>
        )}
        {!!code && (
          <div className="gp-roster">
            {g.players.map((v, j) => (
              <span key={v.id}>
                <b style={{ color: colours[j] }}>● </b>
                {v.name} · {j === 0 ? 'Mayor' : perks[v.perk][0]}
              </span>
            ))}
          </div>
        )}

        {host ? (
          <input
            aria-label="Party name"
            value={party}
            maxLength={28}
            placeholder="Party name"
            onChange={(e) => setParty(e.target.value)}
            onBlur={() => send({ type: 'party', value: party })}
          />
        ) : (
          <h3>{g.party}</h3>
        )}
        <p>Run to the red van for Bovril. Blast four zombies at once to win local support.</p>
        <p>No walls or under 30% happiness? That sector votes Republican. Lose 11 of 20 and you’re out.</p>
        <h3>Pick a perk</h3>
        <div className="gp-perks">
          {(Object.keys(perks) as (keyof typeof perks)[]).map((k) => (
            <button key={k} aria-pressed={p.perk === k} onClick={() => send({ type: 'perk', value: k })}>
              {perks[k][0]}
            </button>
          ))}
        </div>
        <p>{perks[p.perk][1]}</p>
        {p.bonus !== 'none' && <strong>{bonuses[p.bonus]}</strong>}
        {host ? (
          <div className="gp-row" role="group" aria-label="Difficulty">
            {(['relaxed', 'classic'] as const).map((mode) => (
              <button
                key={mode}
                aria-pressed={g.difficulty === mode}
                onClick={() => send({ type: 'difficulty', value: mode })}
              >
                {mode === 'relaxed' ? 'Relaxed' : 'Classic'}
              </button>
            ))}
          </div>
        ) : (
          <strong>Host difficulty · {g.difficulty}</strong>
        )}
        <p>
          {g.difficulty === 'relaxed'
            ? 'Slower hordes, tougher walls and longer throws.'
            : 'Faster zombies, shorter throws and harder bites.'}
        </p>
        {host ? (
          <button
            className="gold"
            disabled={!!code && g.players.length < 2}
            onClick={() => {
              send({ type: 'party', value: party })
              send({ type: 'start' })
            }}
          >
            {code && g.players.length < 2 ? 'Waiting for a friend…' : 'Start game'}
          </button>
        ) : (
          waiting('Waiting for the host to start…')
        )}
      </>
    )
  }

  if (g.phase === 'grid')
    return (
      <>
        <small>
          {g.mandateTie ? 'Cabinet deadlock' : 'Emergency funding'} · {g.draws}/10 draws
        </small>
        <h2>{g.turn ? 'Timmy’s turn' : 'Your party’s turn'}</h2>
        <p>
          {g.mandateTie
            ? 'Beat Timmy to pass ' + bills[g.mandateTie][0] + ' as well.'
            : 'Beat Little Timmy for three scrap and a wall kit.'}{' '}
          Anyone in the party can play X.
        </p>
        <div className="gp-grid">
          {g.board.map((n, i) => (
            <button
              key={i}
              disabled={!!n || !!g.turn}
              aria-label={'Cell ' + (i + 1)}
              onClick={() => send({ type: 'cell', value: i })}
            >
              {['', 'X', 'O'][n]}
            </button>
          ))}
        </div>
      </>
    )
  if (g.phase === 'decide')
    return (
      <>
        <small>10 draws</small>
        <h2>Settle it</h2>
        <button onClick={() => send({ type: 'decide', value: 'race' })}>TypeRacer</button>
        <button onClick={() => send({ type: 'decide', value: 'irl' })}>IRL fight to the death</button>
      </>
    )
  if (g.phase === 'irl')
    return (
      <>
        <h2>IRL fight to the death</h2>
        <p>Rock, paper, scissors. Pick someone nearby to stand in for Timmy. Best of three.</p>
        <button onClick={() => send({ type: 'irl', value: 'win' })}>Our party won</button>
        <button onClick={() => send({ type: 'irl', value: 'lose' })}>Timmy won</button>
        <button onClick={() => send({ type: 'irl', value: 'race' })}>Switch to TypeRacer</button>
      </>
    )
  if (g.phase === 'race') return <Race g={g} send={send} />
  return null
}

function Race({ g, send }: { g: Game; send: Props['send'] }) {
  const [typed, setTyped] = useState('')
  return (
    <>
      <small>Grape Man presents</small>
      <h2>TypeRacer</h2>
      <blockquote>{raceText}</blockquote>

      <input
        autoFocus
        aria-label="Race text"
        value={typed}
        autoComplete="off"
        onPaste={(e) => e.preventDefault()}
        onChange={(e) => {
          const value = e.target.value
          if (raceText.startsWith(value) && value.length <= typed.length + 1) {
            setTyped(value)
            send({ type: 'type', value })
          }
        }}
      />

      <label>
        {g.party} <progress max={raceText.length} value={Math.max(...g.players.map((v) => v.typed.length))} />
      </label>
      <label>
        Little Timmy <progress max={raceText.length} value={Math.floor((45 - g.time) * 2)} />
      </label>
    </>
  )
}
