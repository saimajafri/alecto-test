import {
  DEFAULT_CONFIG,
  type GameConfig,
  type Placement,
  type PlayerIndex,
} from '@battleships/shared/types'
import { applyEvent, createGame, isEliminated, shotsAt } from './game'
import type { GameState } from './types'

/**
 * A readable fleet: each ship on its own row, bow at column 0.
 *
 *   A: C C C C C . . . . .
 *   B: B B B B . . . . . .
 *   C: R R R . . . . . . .
 *   D: S S S . . . . . . .
 *   E: D D . . . . . . . .
 */
export const ROW_FLEET: Placement[] = [
  { ship: 'Carrier', row: 0, col: 0, orientation: 'horizontal' },
  { ship: 'Battleship', row: 1, col: 0, orientation: 'horizontal' },
  { ship: 'Cruiser', row: 2, col: 0, orientation: 'horizontal' },
  { ship: 'Submarine', row: 3, col: 0, orientation: 'horizontal' },
  { ship: 'Destroyer', row: 4, col: 0, orientation: 'horizontal' },
]

/** A lobby with `seats` links; nobody has joined yet. */
export function newGame(seats = 6, config?: Partial<GameConfig>): GameState {
  return createGame({
    id: 'g1',
    seriesId: 's1',
    gameNumber: 1,
    tokens: Array.from({ length: seats }, (_, i) => `tok-${i}`),
    now: 1000,
    config: { ...DEFAULT_CONFIG, ...config },
  })
}

const everyone = (n: number) => Array.from({ length: n }, (_, i) => i)

/** `players` join, the host starts, and everyone places ROW_FLEET; seat 0 to move. */
export function gameInPlay(
  players = 3,
  config?: Partial<GameConfig>,
): GameState {
  let state = newGame(6, config)
  for (let i = 0; i < players; i++) {
    state = applyEvent(state, { type: 'join', player: i }, 1001)
  }
  state = applyEvent(
    state,
    { type: 'start', player: 0, online: everyone(players) },
    1002,
  )
  for (let i = 0; i < players; i++) {
    state = applyEvent(
      state,
      { type: 'place', player: i, placements: ROW_FLEET },
      1003 + i,
    )
  }
  return state
}

export function fireAt(
  state: GameState,
  player: PlayerIndex,
  targetPlayer: PlayerIndex,
  row: number,
  col: number,
  now = 2000,
): GameState {
  return applyEvent(
    state,
    { type: 'fire', player, targetPlayer, target: { row, col } },
    now,
  )
}

/** Miss on purpose at the next player's empty bottom rows (ROW_FLEET never reaches them). */
export function passTurn(state: GameState, player: PlayerIndex): GameState {
  const target = state.players.findIndex(
    (_, i) => i !== player && !isEliminated(state, i),
  )
  const n = shotsAt(state, target).length
  return fireAt(state, player, target, 9 - Math.floor(n / 10), n % 10)
}

/** `shooter` sinks `victim`'s whole fleet; everyone else passes with misses. */
export function sinkFleet(
  state: GameState,
  shooter: PlayerIndex,
  victim: PlayerIndex,
): GameState {
  const cells = state.players[victim].fleet?.flatMap((s) => s.cells) ?? []
  for (const cell of cells) {
    while (state.turnPlayer !== shooter) {
      state = passTurn(state, state.turnPlayer)
    }
    state = fireAt(state, shooter, victim, cell.row, cell.col)
  }
  return state
}
