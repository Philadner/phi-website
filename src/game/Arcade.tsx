import { useEffect, useState } from 'react'
import { bonuses, fleet, inks, type Bonus } from './engine'

type Award = (bonus: Bonus) => void
type CabinetProps = { award: Award }
const randomIndex = (size: number) => Math.floor(Math.random() * size)

const rewards = [
  ['500 tickets', 500],
  ['Nothing', 0],
  ['Jay’s kiss', 3],
  ['100 tickets', 100],
  ['50 tickets', 50],
  ['Sneaky Xander', -167],
  ['Phil’s bed', -269],
  ['MUSTAAAAARD', 0],
] as const
function Slots({ award }: CabinetProps) {
  const [bank, setBank] = useState(5000)
  const [kisses, setKisses] = useState(0)
  const [spin, setSpin] = useState(0)
  const [index, setIndex] = useState(2)
  const [message, setMessage] = useState('Win 100 or 500 tickets, or land on Jay’s kiss.')
  useEffect(() => {
    if (!spin) return
    const timer = setTimeout(() => {
      const next = (index + 1) % rewards.length
      setIndex(next)
      setSpin(spin - 1)
      if (spin > 1) return
      const amount = rewards[next][1]
      setBank((b) => (next === 7 ? 0 : Math.max(0, b + amount)))
      if (next === 2) setKisses((k) => k + 1)
      if (next === 2 || amount >= 100) award('luck')
      setMessage(
        [
          '500-ticket jackpot!',
          'Nothing. Unlucky like Jay.',
          'Jay owes you a kiss. And 3 tickets.',
          '100 tickets!',
          '50 tickets. Broke even.',
          'Xander stole 167 tickets.',
          'Jay was in Phil’s bed. You dropped 269 tickets.',
          'MUSTAAAAARD. Your run is over.',
        ][next],
      )
    }, 85)
    return () => clearTimeout(timer)
  }, [spin, index, award])
  return (
    <>
      <h2>Jay’s slots</h2>
      <strong>
        {bank} tickets · {kisses} kisses owed
      </strong>
      <div className="gp-reel">
        {[-1, 0, 1].map((n) => (
          <span key={n}>{rewards[(index + n + rewards.length) % rewards.length][0]}</span>
        ))}
      </div>
      <p>{spin ? 'Spinning…' : message}</p>
      {bank < 50 && !spin ? (
        <button
          onClick={() => {
            setBank(5000)
            setKisses(0)
            setMessage('New run.')
          }}
        >
          New run
        </button>
      ) : (
        <button
          className="gold"
          disabled={!!spin}
          onClick={() => {
            setBank(bank - 50)
            setSpin(10 + randomIndex(21))
          }}
        >
          Spin · 50 tickets
        </button>
      )}
      <small>Arcade tickets only · No cash value</small>
    </>
  )
}

const hits = fleet.split('X').length - 1
function Missiles({ award }: CabinetProps) {
  const [fired, setFired] = useState<number[]>([])
  const left = hits - fired.filter((i) => fleet[i] === 'X').length
  const last = fired[fired.length - 1]
  return (
    <>
      <h2>Target missile</h2>
      <p>
        {left === 0
          ? 'All targets neutralised.'
          : last === undefined
            ? 'Pick a square. Ships hide in horizontal and vertical lines.'
            : (fleet[last] === 'X' ? 'Hit!' : 'Miss!') +
              ' x[' +
              (last % 10) +
              '] y[' +
              Math.floor(last / 10) +
              ']'}
      </p>
      <div className="gp-fleet">
        {Array.from(fleet, (c, i) => (
          <button
            key={i}
            aria-label={'Fire ' + (i % 10) + ' ' + Math.floor(i / 10)}
            disabled={!left || fired.includes(i)}
            className={fired.includes(i) && c === 'X' ? 'gold' : ''}
            onClick={() => {
              setFired([...fired, i])
              if (left === 1 && c === 'X') award('missiles')
            }}
          >
            {fired.includes(i) ? c : ''}
          </button>
        ))}
      </div>
      <strong>
        {left} hits remaining · {fired.length} missiles fired
      </strong>
      <button onClick={() => setFired([])}>Reset grid</button>
    </>
  )
}

function prompt() {
  const ink = randomIndex(inks.length)
  return { ink: inks[ink], word: inks[(ink + 1 + randomIndex(inks.length - 1)) % inks.length] }
}
function ColourGame({ award }: CabinetProps) {
  const [question, next] = useState(prompt)
  const [labels, setLabels] = useState(false)
  const [time, setTime] = useState(30)
  const [score, setScore] = useState(0)
  const [running, setRunning] = useState(false)
  const [text, setText] = useState('')
  useEffect(() => {
    if (!running || !time) return
    const timeout = setTimeout(() => setTime((t) => t - 1), 1000)
    return () => clearTimeout(timeout)
  }, [running, time])
  return (
    <>
      <h2>Colour Game</h2>
      <p>Type the ink colour. Press Enter after each guess. Score 5 to earn a bonus.</p>
      <strong>
        {time.toLocaleString('en-GB')}s · Score {score}
      </strong>
      <div className="gp-ink" style={{ color: question.ink }}>
        {running && time ? question.word : 'Ready?'}
      </div>
      {labels && running && !!time && <strong>Ink · {question.ink}</strong>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!running || !time) {
            setRunning(true)
            setScore(0)
            setTime((t) => t || 30)
          } else if (text.trim().toLowerCase() === question.ink.toLowerCase()) {
            setScore(score + 1)
            if (score === 4) award('rush')
          }
          setText('')
          next(prompt())
        }}
      >
        <input
          aria-label="Ink colour"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type here"
        />
        <button className="gold">{!time ? 'Retry' : running ? 'Enter' : 'Start'}</button>
      </form>
      <div className="gp-row">
        <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
          Colourblind mode
        </button>
        <button onClick={() => setTime((t) => t + 100000000)}>I need more time</button>
      </div>
    </>
  )
}

const cabinets = {
  'Jay’s slots': Slots,
  'Target missile': Missiles,
  'Colour Game': ColourGame,
}
export function Arcade({ bonus, award }: { bonus: Bonus; award: (b: Bonus) => void }) {
  const [selected, setSelected] = useState<keyof typeof cabinets>()
  const Cabinet = selected ? cabinets[selected] : null
  return (
    <>
      <small>Village arcade</small>
      {Cabinet ? (
        <>
          <Cabinet award={award} />
          <button onClick={() => setSelected(undefined)}>Cabinets</button>
        </>
      ) : (
        <>
          <h2>Pick a cabinet</h2>
          <p>Take one prize into your next match. Each win replaces your last prize.</p>
          {(Object.keys(cabinets) as (keyof typeof cabinets)[]).map((k) => (
            <button key={k} onClick={() => setSelected(k)}>
              {k}
            </button>
          ))}
        </>
      )}
      {bonus !== 'none' && <strong>Equipped · {bonuses[bonus]}</strong>}
    </>
  )
}
