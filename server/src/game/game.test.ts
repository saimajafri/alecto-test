import { GameError } from '@battleships/shared/errors'
import { describe, expect, it } from 'vitest'
import { applyEvent, isEliminated } from './game'
import {
  fireAt,
  gameInPlay,
  newGame,
  passTurn,
  ROW_FLEET,
  sinkFleet,
} from './test-fixtures'

describe('lobby and starting', () => {
  it('stays in waiting until the host starts', () => {
    let state = newGame()
    state = applyEvent(state, { type: 'join', player: 0 }, 1)
    state = applyEvent(state, { type: 'join', player: 1 }, 2)
    expect(state.phase).toBe('waiting')
  })

  it('needs the host and at least two joined players to start', () => {
    let state = newGame()
    state = applyEvent(state, { type: 'join', player: 0 }, 1)
    expect(() =>
      applyEvent(state, { type: 'start', player: 0, online: [0] }, 2),
    ).toThrow(/at least 2/)
    state = applyEvent(state, { type: 'join', player: 3 }, 3)
    expect(() =>
      applyEvent(state, { type: 'start', player: 3, online: [0, 3] }, 4),
    ).toThrow(/Only the host/)
  })

  it('will not start unless the host is in the lobby', () => {
    let state = newGame()
    for (const p of [1, 2]) {
      state = applyEvent(state, { type: 'join', player: p }, 1)
    }
    expect(() =>
      applyEvent(state, { type: 'start', player: 0, online: [0, 1, 2] }, 2),
    ).toThrow(/host must be/)
  })

  it('does not count a joined player who has left', () => {
    let state = newGame()
    for (const p of [0, 1, 2]) {
      state = applyEvent(state, { type: 'join', player: p }, 1)
    }
    // Player 1 closed their browser: only the host is still here.
    expect(() =>
      applyEvent(state, { type: 'start', player: 0, online: [0] }, 2),
    ).toThrow(/at least 2/)
    // With player 2 present, player 1 is dropped.
    state = applyEvent(state, { type: 'start', player: 0, online: [0, 2] }, 3)
    expect(state.players.map((p) => p.token)).toEqual(['tok-0', 'tok-2'])
    expect(state.closedTokens).toContain('tok-1')
  })

  it('drops unopened links and closes their tokens on start', () => {
    let state = newGame()
    for (const p of [0, 2, 5]) {
      state = applyEvent(state, { type: 'join', player: p }, 1)
    }
    state = applyEvent(
      state,
      { type: 'start', player: 0, online: [0, 2, 5] },
      2,
    )
    expect(state.phase).toBe('placing')
    expect(state.players.map((p) => p.token)).toEqual([
      'tok-0',
      'tok-2',
      'tok-5',
    ])
    expect(state.closedTokens).toEqual(['tok-1', 'tok-3', 'tok-4'])
  })

  it('does not allow starting or joining twice', () => {
    const state = gameInPlay(2)
    expect(() =>
      applyEvent(state, { type: 'start', player: 0, online: [0, 1] }, 5),
    ).toThrow(GameError)
    expect(() => applyEvent(state, { type: 'join', player: 1 }, 5)).toThrow(
      /already started/,
    )
  })

  it('begins play once every remaining player has placed', () => {
    const state = gameInPlay(3)
    expect(state.phase).toBe('playing')
    expect(state.turnPlayer).toBe(0)
    expect(state.startedAt).toBe(1005)
  })

  it('rejects placing twice', () => {
    const state = gameInPlay()
    expect(() =>
      applyEvent(state, { type: 'place', player: 0, placements: ROW_FLEET }, 5),
    ).toThrow(GameError)
  })

  it('does not mutate the state it is given', () => {
    const before = newGame()
    const snapshot = structuredClone(before)
    applyEvent(before, { type: 'join', player: 0 }, 1)
    expect(before).toEqual(snapshot)
  })
})

describe('firing', () => {
  it('records who fired at whom and passes the turn around the table', () => {
    let state = fireAt(gameInPlay(3), 0, 2, 9, 9)
    expect(state.shots[0]).toMatchObject({
      by: 0,
      target: 2,
      result: 'miss',
      seq: 0,
    })
    expect(state.turnPlayer).toBe(1)
    state = fireAt(state, 1, 0, 9, 9)
    expect(state.turnPlayer).toBe(2)
    state = fireAt(state, 2, 0, 9, 8)
    expect(state.turnPlayer).toBe(0)
    expect(state.turn).toBe(3)
  })

  it('works for two players too', () => {
    const state = fireAt(gameInPlay(2), 0, 1, 0, 0)
    expect(state.shots[0].result).toBe('hit')
    expect(state.turnPlayer).toBe(1)
  })

  it('refuses bad shots', () => {
    const state = gameInPlay(3)
    expect(() => fireAt(state, 1, 0, 9, 9)).toThrow(/not your turn/)
    expect(() => fireAt(state, 0, 0, 9, 9)).toThrow(/still in the game/)
    expect(() => fireAt(state, 0, 7, 9, 9)).toThrow(/still in the game/)
    expect(() => fireAt(state, 0, 1, 10, 0)).toThrow(/off the board/)
  })

  it('shares damage: any attacker can finish a ship another began', () => {
    let state = fireAt(gameInPlay(3), 0, 2, 4, 0)
    expect(state.shots.at(-1)?.sunk).toBeNull()
    state = fireAt(state, 1, 2, 4, 1)
    expect(state.shots.at(-1)).toMatchObject({ by: 1, sunk: 'Destroyer' })
  })

  it('refuses a square already shot on that board, even by someone else', () => {
    const state = fireAt(gameInPlay(3), 0, 2, 9, 9)
    expect(() => fireAt(state, 1, 2, 9, 9)).toThrow(/already been shot/)
    // The same square on a different board is fine.
    expect(fireAt(state, 1, 0, 9, 9).shots).toHaveLength(2)
  })
})

describe('elimination', () => {
  it('eliminates a sunk fleet and skips that player afterwards', () => {
    let state = sinkFleet(gameInPlay(3), 0, 1)
    expect(isEliminated(state, 1)).toBe(true)
    expect(state.phase).toBe('playing')
    // Shooter 0 just fired, so 1 would be next but is skipped.
    expect(state.turnPlayer).toBe(2)
    state = passTurn(state, 2)
    expect(state.turnPlayer).toBe(0)
    expect(() => fireAt(state, 0, 1, 9, 9)).toThrow(/still in the game/)
  })

  it('declares the last fleet standing the winner', () => {
    let state = sinkFleet(gameInPlay(3), 0, 1)
    state = sinkFleet(state, 0, 2)
    expect(state.phase).toBe('finished')
    expect(state.winner).toBe(0)
    expect(state.finishedAt).not.toBeNull()
    expect(() => fireAt(state, 0, 2, 9, 9)).toThrow(/not in play/)
  })

  it('ends a two-player game when one fleet is sunk', () => {
    const state = sinkFleet(gameInPlay(2), 1, 0)
    expect(state.phase).toBe('finished')
    expect(state.winner).toBe(1)
  })

  it('lets a hit keep the turn under shoot_again_on_hit', () => {
    let state = gameInPlay(3, { turnRule: 'shoot_again_on_hit' })
    state = fireAt(state, 0, 1, 0, 0)
    expect(state.turnPlayer).toBe(0)
    state = fireAt(state, 0, 1, 9, 9)
    expect(state.turnPlayer).toBe(1)
  })
})

describe('skipping an absent player', () => {
  it('passes the turn of the player to move, and nobody else', () => {
    let state = gameInPlay(3)
    expect(() => applyEvent(state, { type: 'skip', player: 1 }, 5)).toThrow(
      GameError,
    )
    state = applyEvent(state, { type: 'skip', player: 0 }, 5)
    expect(state.turnPlayer).toBe(1)
    expect(state.shots).toHaveLength(0)
  })

  it('skips over eliminated players too', () => {
    let state = sinkFleet(gameInPlay(3), 0, 1)
    state = passTurn(state, 2)
    expect(state.turnPlayer).toBe(0)
    state = applyEvent(state, { type: 'skip', player: 0 }, 9)
    expect(state.turnPlayer).toBe(2)
  })
})
