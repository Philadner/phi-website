import { active, eventButtons, incidents } from './incidents'
import type { Action, Game } from './engine'

function update(g: Game) {
  const t = g.incident,
    key = active(g)
  if (!key) return t.result
  const title = incidents[key].hint
  const player = g.players.find((p) => p.id === t.actor)?.name
  if (t.used && t.timer > 0) return 'Active · ' + Math.ceil(t.timer) + 's'
  if (t.carrier)
    return (
      (g.players.find((p) => p.id === t.carrier)?.name ?? 'Courier') +
      ' · ' +
      (key === 'keepsake'
        ? 'Deliver without firing.'
        : key === 'express'
          ? 'Deliver for double pay · ' + Math.max(0, Math.ceil(12 - t.age)) + 's'
          : 'Take your passenger home.')
    )
  switch (key) {
    case 'lock':
    case 'expert':
    case 'print':
      return (
        'Match ' +
        t.code.map((i) => ['◇', '△', '○'][i]).join(' ') +
        ' · ' +
        t.stage +
        '/3' +
        (key === 'expert' ? ' or call Gerrard' : '')
      )
    case 'wallpaper':
      return 'Choose a warning for ' + (t.code[0] % 2 ? 'the suspicious USB.' : 'a fake bank email.')
    case 'caramel':
      if (t.stage) return 'Speed boost! Throw the wrapper to trap zombies.'
      break
    case 'inbox':
    case 'ark':
      return title + ' ' + t.stage + '/3'
    case 'prank':
      return t.stage ? 'Map restored. The next targets are marked.' : title
    case 'express':
      return 'Deliver the parcel · ' + Math.max(0, Math.ceil(12 - t.age)) + 's for double pay'
    case 'ai':
      if (t.stage) return t.code[0] % 2 ? 'Evidence contradicts the AI.' : 'The evidence checks out.'
      break
    case 'evidence':
      if (t.stage) return 'Proof collected. Report the forecast!'
      break
    case 'fire':
      return title + ' ' + Math.floor(t.progress) + '/4'
    case 'eye':
    case 'shake':
      return player + ' · ' + title
    case 'babel':
      return '⚒ + ⚒ → +3'
    case 'spin':
      return title + ' ' + t.stage + '/20'
    case 'crowd':
      return title + ' ×' + (t.stage + 1)
    case 'contract':
      return t.progress ? 'Three baskets for a kit · ' + t.stage + '/3' : title
    case 'edit':
      return (
        [t.stage & 1 ? '✓ Fix' : 'Fix', t.stage & 2 ? '✓ Throw' : 'Throw', t.stage & 4 ? '✓ 7m KO' : '7m KO'].join(
          ' · ',
        ) + ' → 150 tickets'
      )
    case 'modem':
      return (t.stage ? 'Missiles paused' : 'Repairs paused') + ' · Broadband costs 2 scrap'
    case 'library':
      return g.stored ? 'Boost ready for download.' : 'Upload active Rage Essence for later.'
    case 'giant':
    case 'trolls':
      return t.age >= 6 ? '500% rage! Defeat the giant.' : title
    case 'vines':
    case 'saga':
      return t.source ? 'Take down the grape guardian!' : title
  }
  return title
}
export function Bulletin({ g, send }: { g: Game; send: (a: Action) => void }) {
  const t = g.incident
  const key = active(g)
  if (!t.key || t.delay > 0 || (t.result && !t.timer)) return null
  return (
    <aside className="gp-incident">
      {t.age < 4 && <strong>{incidents[t.key].title}</strong>}
      <div>{update(g)}</div>
      {key === 'flip' && (
        <div className="gp-flip">
          <i style={{ left: 50 + Math.sin(t.age * 3) * 48 + '%' }} />
        </div>
      )}
      {key === 'short' && t.used && (
        <b className="gp-short">
          CAPCUT
          <br />½ VIEW
        </b>
      )}
      <div className="gp-choices">
        {eventButtons(g).map((label) => (
          <button key={label} onClick={() => send({ type: 'event', value: label })}>
            {label}
          </button>
        ))}
      </div>
    </aside>
  )
}
