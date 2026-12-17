import type {
  GameConfig,
  Phase,
  PlacedShip,
  PlayerIndex,
  Shot,
} from '@battleships/shared/types'

export interface PlayerState {
  token: string
  /** True once the player has opened their link. */
  joined: boolean
  /** Null until the player has confirmed their placement. */
  fleet: PlacedShip[] | null
}

export interface GameState {
  version: 1
  id: string
  seriesId: string
  gameNumber: number
  config: GameConfig
  phase: Phase
  /** Seat 0 is the host. After the host starts the game, only joined players remain. */
  players: PlayerState[]
  /** Tokens of links that were never opened before the host started. */
  closedTokens: string[]
  /** Every shot in the game, in order. */
  shots: Shot[]
  turnPlayer: PlayerIndex
  /** Number of completed turns. */
  turn: number
  winner: PlayerIndex | null
  createdAt: number
  startedAt: number | null
  finishedAt: number | null
}
