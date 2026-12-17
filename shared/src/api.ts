import type {
  GameConfig,
  GameStats,
  Phase,
  PlacedShip,
  PlayerIndex,
  Shot,
} from './types'

export interface CreateGameResponse {
  id: string
  /** One link per seat; seat 0 is the host. */
  players: { token: string; path: string }[]
}

export type ViewStatus =
  | 'waiting_for_players'
  | 'place_your_ships'
  | 'waiting_for_placement'
  | 'your_turn'
  | 'their_turn'
  | 'eliminated'
  | 'you_won'
  | 'you_lost'

/** What everyone may know about a seat. */
export interface PublicPlayer {
  index: PlayerIndex
  joined: boolean
  /** Joined and their page has been in touch recently; false once they close it. */
  online: boolean
  /** Has confirmed their fleet. */
  ready: boolean
  eliminated: boolean
}

/** Another player's board as seen from your seat: only revealed information. */
export interface OpponentBoard {
  player: PlayerIndex
  eliminated: boolean
  /** Every shot fired at them, by anyone. */
  shots: Shot[]
  /** Their ships that are fully sunk; every cell is already a visible hit. */
  sunk: PlacedShip[]
}

/**
 * Everything one player is allowed to know about the game. Other fleets are
 * only ever revealed through shots.
 */
export interface GameView {
  id: string
  seriesId: string
  gameNumber: number
  phase: Phase
  status: ViewStatus
  config: GameConfig
  you: PlayerIndex
  isHost: boolean
  yourTurn: boolean
  turnPlayer: PlayerIndex
  players: PublicPlayer[]
  ownBoard: {
    fleet: PlacedShip[] | null
    /** Shots fired at you, by anyone. */
    incoming: Shot[]
  }
  opponents: OpponentBoard[]
  lastShot: Shot | null
  /** Turns passed on because that player had left. */
  skips: { player: PlayerIndex; turn: number }[]
  turn: number
  winner: PlayerIndex | null
  startedAt: number | null
  finishedAt: number | null
  stats: GameStats
}

export interface Invite {
  player: PlayerIndex
  joined: boolean
  path: string
}

export interface GameResponse extends GameView {
  /** Links for the other seats; only the host gets these, only before Start. */
  invites: Invite[]
  canStart: boolean
}
