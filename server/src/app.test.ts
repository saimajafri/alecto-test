import type { CreateGameResponse, GameResponse } from '@battleships/shared/api'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app'
import { ROW_FLEET } from './game/test-fixtures'
import { openStore } from './store'

let app: ReturnType<typeof createApp>
let clock = 1_000

beforeEach(() => {
  clock = 1_000
  app = createApp({ store: openStore(':memory:'), now: () => clock++ })
})

async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T
}

async function createGame() {
  const res = await app.request('/api/games', { method: 'POST' })
  expect(res.status).toBe(201)
  return json<CreateGameResponse>(res)
}

async function get(id: string, token: string) {
  const res = await app.request(`/api/games/${id}?p=${token}`)
  return { status: res.status, body: await json<GameResponse>(res) }
}

interface ErrorBody {
  error: { code: string; message: string }
}

async function post<T = ErrorBody>(
  id: string,
  token: string,
  action: string,
  body?: unknown,
) {
  const res = await app.request(`/api/games/${id}/${action}?p=${token}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, body: await json<T>(res) }
}

/** `count` players open their links, the host starts and everyone places. */
async function startedGame(count = 3) {
  const game = await createGame()
  const tokens = game.players.map((p) => p.token)
  for (const token of tokens.slice(0, count)) await get(game.id, token)
  const started = await post(game.id, tokens[0], 'start')
  expect(started.status).toBe(200)
  for (const token of tokens.slice(0, count)) {
    await post(game.id, token, 'place', { placements: ROW_FLEET })
  }
  return { id: game.id, tokens: tokens.slice(0, count), all: tokens }
}

describe('creating and joining', () => {
  it('creates six distinct links', async () => {
    const game = await createGame()
    expect(new Set(game.players.map((p) => p.token)).size).toBe(6)
    expect(game.players[0].path).toBe(
      `/g/${game.id}?p=${game.players[0].token}`,
    )
  })

  it('rejects unknown games and bad tokens', async () => {
    const game = await createGame()
    expect((await app.request('/api/games/nope?p=x')).status).toBe(404)
    expect((await app.request(`/api/games/${game.id}`)).status).toBe(401)
    expect((await app.request(`/api/games/${game.id}?p=wrong`)).status).toBe(
      401,
    )
  })

  it('gives only the host the invite links, and only before Start', async () => {
    const game = await createGame()
    const [host, guest] = game.players.map((p) => p.token)
    const first = await get(game.id, host)
    expect(first.body.status).toBe('waiting_for_players')
    expect(first.body.invites).toHaveLength(5)
    expect(first.body.canStart).toBe(false)

    const joined = await get(game.id, guest)
    expect(joined.body.invites).toEqual([])
    expect((await get(game.id, host)).body.canStart).toBe(true)
  })
})

describe('starting', () => {
  it('needs two joined players and the host', async () => {
    const game = await createGame()
    const [host, guest] = game.players.map((p) => p.token)
    await get(game.id, host)
    expect((await post(game.id, host, 'start')).body.error.code).toBe(
      'not_enough_players',
    )
    await get(game.id, guest)
    const notHost = await post(game.id, guest, 'start')
    expect(notHost.status).toBe(409)
    expect(notHost.body.error.code).toBe('not_host')
  })

  it('does not let the host start once the only other player has left', async () => {
    const game = await createGame()
    const [host, guest] = game.players.map((p) => p.token)
    await get(game.id, host)
    await get(game.id, guest)
    expect((await get(game.id, host)).body.canStart).toBe(true)

    // The guest closes their browser and stops polling; the host keeps going.
    clock += 60_000
    const view = (await get(game.id, host)).body
    expect(view.canStart).toBe(false)
    expect(view.players[1]).toMatchObject({ joined: true, online: false })
    const res = await post(game.id, host, 'start')
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('not_enough_players')

    // They come back and the host can start.
    await get(game.id, guest)
    expect((await get(game.id, host)).body.canStart).toBe(true)
  })

  it('takes a player offline the moment they leave, and back on return', async () => {
    const game = await createGame()
    const [host, guest] = game.players.map((p) => p.token)
    await get(game.id, host)
    await get(game.id, guest)
    expect((await get(game.id, host)).body.canStart).toBe(true)

    const left = await app.request(`/api/games/${game.id}/leave?p=${guest}`, {
      method: 'POST',
    })
    expect(left.status).toBe(204)
    const view = (await get(game.id, host)).body
    expect(view.canStart).toBe(false)
    expect(view.players[1].online).toBe(false)

    await get(game.id, guest)
    expect((await get(game.id, host)).body.canStart).toBe(true)
  })

  it('closes unopened links once the game has started', async () => {
    const { id, all } = await startedGame(2)
    const late = await app.request(`/api/games/${id}?p=${all[4]}`)
    expect(late.status).toBe(403)
    expect(((await late.json()) as ErrorBody).error.message).toMatch(
      /already started/,
    )
    const view = (await get(id, all[0])).body
    expect(view.players).toHaveLength(2)
    expect(view.phase).toBe('playing')
  })
})

describe('placing', () => {
  it('keeps every fleet when players confirm at the same moment', async () => {
    const game = await createGame()
    const tokens = game.players.map((p) => p.token).slice(0, 4)
    for (const token of tokens) await get(game.id, token)
    await post(game.id, tokens[0], 'start')

    const results = await Promise.all(
      tokens.map((token) =>
        post(game.id, token, 'place', { placements: ROW_FLEET }),
      ),
    )
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200])
    const view = (await get(game.id, tokens[0])).body
    expect(view.players.every((p) => p.ready)).toBe(true)
    expect(view.phase).toBe('playing')
  })

  it('returns 400 with the engine error for an illegal fleet', async () => {
    const game = await createGame()
    const [a, b] = game.players.map((p) => p.token)
    await get(game.id, a)
    await get(game.id, b)
    await post(game.id, a, 'start')
    const offBoard = ROW_FLEET.map((p) => ({ ...p, col: 8 }))
    const res = await post(game.id, a, 'place', { placements: offBoard })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('out_of_bounds')
  })

  it('rejects a malformed body', async () => {
    const game = await createGame()
    const res = await post(game.id, game.players[0].token, 'place', {
      placements: 'nope',
    })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('invalid_body')
  })
})

describe('firing', () => {
  it('refuses a shot out of turn', async () => {
    const { id, tokens } = await startedGame()
    const res = await post(id, tokens[1], 'fire', {
      targetPlayer: 0,
      row: 0,
      col: 0,
    })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('not_your_turn')
  })

  it('refuses firing at yourself', async () => {
    const { id, tokens } = await startedGame()
    const res = await post(id, tokens[0], 'fire', {
      targetPlayer: 0,
      row: 0,
      col: 0,
    })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('invalid_target')
  })

  it('shows every player the shot, and rotates the turn', async () => {
    const { id, tokens } = await startedGame()
    const res = await post<GameResponse>(id, tokens[0], 'fire', {
      targetPlayer: 2,
      row: 0,
      col: 0,
    })
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('their_turn')
    expect(res.body.lastShot).toMatchObject({ by: 0, target: 2, result: 'hit' })

    const bystander = (await get(id, tokens[1])).body
    expect(bystander.status).toBe('your_turn')
    const board = bystander.opponents.find((o) => o.player === 2)
    expect(board?.shots).toHaveLength(1)
  })

  it('never leaks other players fleets or tokens', async () => {
    const { id, tokens } = await startedGame()
    const view = (await get(id, tokens[1])).body
    const text = JSON.stringify(view)
    for (const other of [tokens[0], tokens[2]])
      expect(text).not.toContain(other)
    expect(view.opponents.every((o) => o.sunk.length === 0)).toBe(true)
    expect(view.opponents.every((o) => !('fleet' in o))).toBe(true)
  })
})

describe('players who leave mid-game', () => {
  it('skips their turn after a short wait, but not straight away', async () => {
    const { id, tokens } = await startedGame(3)
    await post(id, tokens[0], 'fire', { targetPlayer: 2, row: 9, col: 9 })
    // It is now player 1's turn, and player 1 closes their browser.
    await app.request(`/api/games/${id}/leave?p=${tokens[1]}`, {
      method: 'POST',
    })
    expect((await get(id, tokens[0])).body.turnPlayer).toBe(1)

    clock += 11_000
    const view = (await get(id, tokens[0])).body
    expect(view.turnPlayer).toBe(2)
    expect(view.status).toBe('their_turn')
    // Everyone is told, so each player's page can announce it.
    expect(view.skips).toEqual([{ player: 1, turn: 1 }])
    expect((await get(id, tokens[2])).body.skips).toEqual(view.skips)
  })

  it('lets them back in when they return', async () => {
    const { id, tokens } = await startedGame(3)
    await app.request(`/api/games/${id}/leave?p=${tokens[1]}`, {
      method: 'POST',
    })
    clock += 11_000
    await get(id, tokens[1])
    await post(id, tokens[0], 'fire', { targetPlayer: 2, row: 9, col: 9 })
    expect((await get(id, tokens[0])).body.turnPlayer).toBe(1)
  })
})
