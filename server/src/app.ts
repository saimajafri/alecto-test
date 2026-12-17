import { randomBytes } from 'node:crypto'
import type { CreateGameResponse, GameResponse } from '@battleships/shared/api'
import { GameError, type GameErrorCode } from '@battleships/shared/errors'
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Placement,
  type PlayerIndex,
} from '@battleships/shared/types'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { applyEvent, createGame } from './game/game'
import type { GameState } from './game/types'
import { viewFor } from './game/view'
import type { Store } from './store'

/**
 * Backstop for crashes and sleeping phones, which cannot say goodbye.
 * A closing page tells us itself through /leave.
 */
const ONLINE_MS = 30_000

/** How long someone must be gone before their turn is skipped, so a refresh costs nothing. */
const SKIP_AFTER_MS = 10_000

export interface AppDeps {
  store: Store
  now?: () => number
  newId?: (bytes?: number) => string
}

const placeBody = z.object({
  placements: z.array(
    z.object({
      ship: z.string(),
      row: z.int(),
      col: z.int(),
      orientation: z.enum(['horizontal', 'vertical']),
    }),
  ),
})

const fireBody = z.object({
  targetPlayer: z.int(),
  row: z.int(),
  col: z.int(),
})

export function gamePath(id: string, token: string): string {
  return `/g/${id}?p=${token}`
}

export function randomId(bytes = 8): string {
  return randomBytes(bytes).toString('base64url')
}

export function createApp({
  store,
  now = Date.now,
  newId = randomId,
}: AppDeps) {
  const app = new Hono()

  // Presence is ephemeral, so it lives in memory: every request from a
  // player's page (it polls each second) refreshes their last-seen time.
  const lastSeen = new Map<string, number>()

  function onlinePlayers(state: GameState): PlayerIndex[] {
    const t = now()
    return state.players.flatMap((p, i) =>
      t - (lastSeen.get(p.token) ?? Number.NEGATIVE_INFINITY) <= ONLINE_MS
        ? [i]
        : [],
    )
  }

  /** True once a player we have seen before has been offline for SKIP_AFTER_MS. */
  function hasGoneAway(token: string): boolean {
    const seen = lastSeen.get(token)
    return seen !== undefined && now() - seen - ONLINE_MS >= SKIP_AFTER_MS
  }

  /** Pass the turn on from players who have gone away (at most one lap). */
  function skipAbsent(state: GameState): GameState {
    let next = state
    for (let i = 0; i < state.players.length; i++) {
      const mover = next.players[next.turnPlayer]
      if (next.phase !== 'playing' || !hasGoneAway(mover.token)) break
      next = applyEvent(next, { type: 'skip', player: next.turnPlayer }, now())
    }
    if (next !== state) store.saveGame(next, now())
    return next
  }

  /** Look up the game and work out which player the caller is. */
  function authenticate(id: string, token: string | undefined) {
    const state = store.getGame(id)
    if (!state) throw new HTTPException(404, { message: 'No such game' })
    if (token && state.closedTokens.includes(token)) {
      throw new HTTPException(403, {
        message: 'This game has already started',
      })
    }
    const player = state.players.findIndex((p) => p.token === token)
    if (player === -1) {
      throw new HTTPException(401, {
        message: 'Missing or invalid player token',
      })
    }
    lastSeen.set(state.players[player].token, now())
    return { state, player: player as PlayerIndex }
  }

  function respond(state: GameState, player: PlayerIndex): GameResponse {
    const isHost = player === 0
    const lobby = state.phase === 'waiting'
    const online = onlinePlayers(state)
    return {
      ...viewFor(state, player, now(), online),
      invites:
        isHost && lobby
          ? state.players.flatMap((p, i) =>
              i === 0
                ? []
                : [
                    {
                      player: i,
                      joined: p.joined && online.includes(i),
                      path: gamePath(state.id, p.token),
                    },
                  ],
            )
          : [],
      canStart:
        isHost &&
        lobby &&
        state.players.filter((p, i) => p.joined && online.includes(i)).length >=
          MIN_PLAYERS,
    }
  }

  app.post('/api/games', (c) => {
    const t = now()
    const seriesId = newId()
    // Every seat gets a link up front; the host starts once enough have joined.
    const tokens = Array.from({ length: MAX_PLAYERS }, () => newId(12))
    const state = createGame({
      id: newId(),
      seriesId,
      gameNumber: 1,
      tokens,
      now: t,
    })
    store.createSeries(seriesId, t)
    store.insertGame(state, t)
    const body: CreateGameResponse = {
      id: state.id,
      players: tokens.map((token) => ({
        token,
        path: gamePath(state.id, token),
      })),
    }
    return c.json(body, 201)
  })

  // Opening your link is how you join, so this GET records the join.
  app.get('/api/games/:id', (c) => {
    let { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    if (state.phase === 'waiting' && !state.players[player].joined) {
      state = applyEvent(state, { type: 'join', player }, now())
      store.saveGame(state, now())
    }
    state = skipAbsent(state)
    return c.json(respond(state, player))
  })

  // Sent by the browser as the page closes (sendBeacon), so the host sees
  // the player go at once. Their next request brings them back.
  app.post('/api/games/:id/leave', (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    // Offline from now on; after SKIP_AFTER_MS their turns are skipped too.
    lastSeen.set(state.players[player].token, now() - ONLINE_MS - 1)
    return c.body(null, 204)
  })

  app.post('/api/games/:id/start', (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    const next = applyEvent(
      state,
      { type: 'start', player, online: onlinePlayers(state) },
      now(),
    )
    store.saveGame(next, now())
    return c.json(respond(next, player))
  })

  app.post('/api/games/:id/place', async (c) => {
    // Read the body first: loading the game before an await would let a
    // concurrent request save in between and be overwritten.
    const raw = await c.req.json()
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    const body = placeBody.parse(raw)
    const placements = body.placements as Placement[]
    const next = applyEvent(state, { type: 'place', player, placements }, now())
    store.saveGame(next, now())
    return c.json(respond(next, player))
  })

  app.post('/api/games/:id/fire', async (c) => {
    const raw = await c.req.json()
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    const { targetPlayer, row, col } = fireBody.parse(raw)
    const next = applyEvent(
      state,
      { type: 'fire', player, targetPlayer, target: { row, col } },
      now(),
    )
    store.saveGame(next, now())
    return c.json(respond(next, player))
  })

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json(
        { error: { code: 'http', message: err.message } },
        err.status,
      )
    }
    if (err instanceof GameError) {
      return c.json(
        { error: { code: err.code, message: err.message } },
        statusFor(err.code),
      )
    }
    if (err instanceof z.ZodError) {
      return c.json(
        { error: { code: 'invalid_body', message: err.message } },
        400,
      )
    }
    console.error(err)
    return c.json(
      { error: { code: 'internal', message: 'Something broke' } },
      500,
    )
  })

  return app
}

/** Bad input is a 400; a legal request the game cannot accept right now is a 409. */
function statusFor(code: GameErrorCode): 400 | 409 {
  switch (code) {
    case 'out_of_bounds':
    case 'invalid_target':
    case 'not_enough_players':
    case 'overlap':
    case 'fleet_mismatch':
      return 400
    case 'not_host':
    case 'not_your_turn':
    case 'wrong_phase':
    case 'already_shot':
    case 'already_placed':
      return 409
  }
}
