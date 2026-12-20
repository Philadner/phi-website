import { sectors } from './town'
import { createClient } from '@supabase/supabase-js'
import {
  act,
  bonuses,
  game,
  homes,
  idle,
  person,
  tick,
  type Game,
  type Input,
  type Action,
  type Player,
} from './engine'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const online = !!(url && key)
export const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('')
export type Session = { me: Player; code: string; host: boolean; listed?: boolean }
const realtime = () =>
  createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

// Only hosts publish lobby metadata. The private room channel carries all gameplay.
export type Listing = {
  code: string
  party: string
  host: string
  difficulty: Game['difficulty']
  players: number
}
type ListRooms = (list: Listing[] | null) => void
const lobbyTopic = 'bovrilocracy-lobbies-v1'
function validListing(r: Listing) {
  return (
    r &&
    typeof r.code === 'string' &&
    /^[A-Z2-9]{6}$/.test(r.code) &&
    typeof r.host === 'string' &&
    r.host.length <= 14 &&
    typeof r.party === 'string' &&
    r.party.length <= 28 &&
    (r.difficulty === 'classic' || r.difficulty === 'relaxed') &&
    Number.isInteger(r.players) &&
    r.players > 0 &&
    r.players < 4
  )
}

function directory(list?: ListRooms) {
  let closed = false
  let current: Listing | undefined
  const publish = (items: Listing[]) => {
    if (closed || !list) return
    const rooms = new Map(items.filter(validListing).map((r) => [r.code, r]))
    list(Array.from(rooms.values()).sort((a, b) => a.party.localeCompare(b.party) || a.code.localeCompare(b.code)))
  }
  if (!online) {
    const local = new BroadcastChannel(lobbyTopic)
    const found = new Map<string, { room: Listing; seen: number }>()
    const announce = () => {
      if (current) local.postMessage({ room: current })
    }
    local.onmessage = ({ data }) => {
      if (data?.query) announce()
      if (!list) return
      if (validListing(data?.room)) found.set(data.room.code, { room: data.room, seen: Date.now() })
      else if (typeof data?.removed === 'string') found.delete(data.removed)
      else return
      publish(Array.from(found.values(), (v) => v.room))
    }
    if (list) local.postMessage({ query: true })
    const timer = window.setInterval(() => {
      if (!list) return announce()
      for (const [id, v] of found) if (Date.now() - v.seen > 10000) found.delete(id)
      publish(Array.from(found.values(), (v) => v.room))
    }, 2500)
    function update(next?: Listing) {
      if (!next && current) local.postMessage({ removed: current.code })
      current = next
      announce()
    }
    return {
      update,
      close() {
        closed = true
        clearInterval(timer)
        update()
        local.close()
      },
    }
  }
  const client = realtime()
  const lobby = client.channel(lobbyTopic)
  let ready = false
  let changes = Promise.resolve()
  function update(next?: Listing) {
    current = next
    if (!ready || closed) return
    changes = changes
      .then(async () => {
        if (!ready || closed) return
        if (next) await lobby.track(next)
        else await lobby.untrack()
      })
      .catch(() => {
        if (!closed) list?.(null)
      })
  }
  lobby
    .on('presence', { event: 'sync' }, () => {
      publish(Object.values(lobby.presenceState<Listing>()).flat())
    })
    .subscribe((status) => {
      if (closed) return
      ready = status === 'SUBSCRIBED'
      if (!ready) list?.(null)
      else if (current) update(current)
    })
  return {
    update,
    close() {
      closed = true
      void client.removeChannel(lobby)
    },
  }
}

export function browseRooms(list: ListRooms) {
  return directory(list).close
}

type Message =
  | { kind: 'state'; id: string; state: Game }
  | { kind: 'input'; id: string; input: Input }
  | { kind: 'join'; id: string; name: string; bonus: Player['bonus'] }
  | { kind: 'action'; id: string; action: Action }
  | { kind: 'leave' | 'closed'; id: string }

const validPoint = (v: Input | Input['aim']) => v && Number.isFinite(v.x) && Number.isFinite(v.z)
function validFrame(g: Game) {
  return (
    g &&
    Array.isArray(g.players) &&
    g.players.length <= 4 &&
    g.players.every((p) => validPoint(p) && typeof p.name === 'string') &&
    Number.isInteger(g.sector) &&
    !!sectors[g.sector] &&
    Array.isArray(g.city) &&
    g.city.length === sectors.length &&
    g.city.every((s) => Array.isArray(s?.walls) && s.walls.length === homes.length) &&
    Array.isArray(g.flips) &&
    Array.isArray(g.walls) &&
    g.walls.length === homes.length &&
    Array.isArray(g.enemies) &&
    g.enemies.length < 320 &&
    Array.isArray(g.shots) &&
    g.shots.length < 2048 &&
    Array.isArray(g.attacked) &&
    Array.isArray(g.loot) &&
    (!g.other ||
      (!!sectors[g.other.sector] &&
        Array.isArray(g.other.walls) &&
        g.other.walls.length === homes.length &&
        Array.isArray(g.other.enemies) &&
        g.other.enemies.length < 320 &&
        Array.isArray(g.other.shots) &&
        g.other.shots.length < 2048 &&
        Array.isArray(g.other.incident?.pins))) &&
    Array.isArray(g.stops) &&
    g.stops.length <= 2 &&
    g.stops.every(
      (s) =>
        s &&
        Number.isInteger(s.sector) &&
        !!sectors[s.sector] &&
        Array.isArray(s.pickups) &&
        Array.isArray(s.bags) &&
        Array.isArray(s.assignments) &&
        s.assignments.every((a) => a && !!sectors[s.sector].homes[a.house]) &&
        (s.bell === -1 || !!sectors[s.sector].homes[s.bell]) &&
        Array.isArray(s.incident?.pins) &&
        Array.isArray(s.incident?.code),
    ) &&
    Array.isArray(g.pickups) &&
    Array.isArray(g.bags) &&
    Array.isArray(g.offers) &&
    Array.isArray(g.fired) &&
    Array.isArray(g.board) &&
    Array.isArray(g.policies) &&
    Array.isArray(g.incident?.pins) &&
    Array.isArray(g.incident?.code)
  )
}

// Ephemeral friend rooms. Only the host simulates the world. Guests send controls, never results.
export function connect(
  { me, code, host, listed }: Session,
  read: () => Input,
  render: (g: Game) => void,
  fail: (reason: string) => void,
  paused: () => boolean,
) {
  let state = game([me])
  const inputs = new Map<string, Input>()
  const last = new Map<string, number>()
  const topic = 'phi-village-v3-' + code
  const local = code && !online ? new BroadcastChannel(topic) : null
  const client = code && online ? realtime() : null
  const advert = code && host && listed ? directory() : null
  let lastListing = ''
  function advertise() {
    if (!advert) return
    const listing: Listing | undefined =
      state.phase === 'lobby' && state.players.length < 4
        ? { code, party: state.party, host: me.name, difficulty: state.difficulty, players: state.players.length }
        : undefined
    const signature = listing ? JSON.stringify(listing) : ''
    if (signature !== lastListing) {
      advert.update(listing)
      lastListing = signature
    }
  }
  const channel = client?.channel(topic)
  let started = !channel
  let closed = false
  let server = ''
  let seen = performance.now()
  let sent = 0
  let lastInput = ''
  let previous = seen
  function send(message: Message) {
    if (closed || !started) return
    local?.postMessage(message)
    if (channel) void channel.send({ type: 'broadcast', event: 'play', payload: message })
  }
  function error(message: string) {
    if (!closed) fail(message)
    close()
  }
  function drop(id: string) {
    if (!last.delete(id)) return
    inputs.delete(id)
    if (state.mayor === id) state.mayor = me.id
    if (state.incident.carrier === id) state.incident.carrier = me.id
    for (const stop of state.stops) if (stop.incident.carrier === id) stop.incident.carrier = me.id
    state.players = state.players.filter((p) => p.id !== id)
    sent = 0
  }
  function receive(m: Message) {
    if (closed || !m || typeof m.id !== 'string' || m.id === me.id || !/^[A-Z2-9]{12}$/.test(m.id)) return
    const now = performance.now()
    if (!host) {
      if (server && m.id !== server) return
      if (m.kind === 'closed' && m.id === server) return error('The host closed this room.')
      if (m.kind === 'state' && validFrame(m.state) && m.state.players[0]?.id === m.id) {
        if (!m.state.players.some((p) => p.id === me.id)) {
          if (m.state.phase !== 'lobby' || m.state.players.length >= 4)
            return error('This room is full or already playing.')
          return
        }
        server = m.id
        seen = now
        state = m.state
        render(state)
      }
      return
    }
    if (m.kind === 'join' && !last.has(m.id)) {
      if (state.phase === 'lobby' && state.players.length < 4 && typeof m.name === 'string') {
        const guest = person(m.id, m.name.trim().slice(0, 14) || 'Villager')
        if (Object.prototype.hasOwnProperty.call(bonuses, m.bonus)) guest.bonus = m.bonus
        state.players.push(guest)
        last.set(m.id, now)
      }
      sent = 0
      return
    }
    if (!last.has(m.id)) return
    last.set(m.id, now)
    if (m.kind === 'leave') drop(m.id)
    if (m.kind === 'input' && validPoint(m.input) && (!m.input.aim || validPoint(m.input.aim)))
      inputs.set(m.id, m.input)
    if (m.kind === 'action') {
      act(state, m.id, m.action)
      sent = 0
    }
  }
  if (local) local.onmessage = (e) => receive(e.data)
  channel
    ?.on('broadcast', { event: 'play' }, (e) => receive(e.payload))
    .subscribe((status) => {
      if (closed) return
      if (status === 'SUBSCRIBED') started = true
      else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR' || status === 'CLOSED')
        error('Realtime disconnected. Reopen the room to try again.')
    })
  const interval = window.setInterval(() => {
    if (closed) return
    const now = performance.now()
    const elapsed = Math.min((now - previous) / 1000, 1)
    previous = now
    if ((!host || !started) && now - seen > 10000)
      return error(server ? 'Lost the host connection.' : 'Room unavailable. Check the code and try again.')
    if (!started || paused()) return
    if (host) {
      for (const [id, time] of last) {
        if (now - time > 10000) drop(id)
        else if (now - time > 900) inputs.delete(id)
      }
      if (state.phase === 'night') inputs.set(me.id, read())
      // Keep movement and collision steps small even when a frame stalls.
      const steps = Math.max(1, Math.ceil(elapsed * 40))
      for (let i = 0; i < steps; i++) tick(state, inputs, elapsed / steps)
      advertise()
      render(state)
      if (code && now - sent >= (state.phase === 'night' ? 95 : 300)) {
        send({ kind: 'state', id: me.id, state })
        sent = now
      }
    } else if (!server) {
      if (!sent || now - sent > 750) {
        send({ kind: 'join', id: me.id, name: me.name, bonus: me.bonus })
        sent = now
      }
    } else if (now - sent > 65) {
      const input = state.phase === 'night' ? read() : idle()
      const next = JSON.stringify(input)
      if (next !== lastInput || now - sent > 450) {
        send({ kind: 'input', id: me.id, input })
        lastInput = next
        sent = now
      }
    }
  }, 1000 / 40)
  function close() {
    if (closed) return
    clearInterval(interval)
    window.removeEventListener('pagehide', close)
    send({ kind: host ? 'closed' : 'leave', id: me.id })
    closed = true
    advert?.close()
    local?.close()
    if (client && channel) void client.removeChannel(channel)
  }
  window.addEventListener('pagehide', close)
  return {
    close,
    action(a: Action) {
      if (host) {
        act(state, me.id, a)
        sent = 0
      } else send({ kind: 'action', id: me.id, action: a })
    },
  }
}
