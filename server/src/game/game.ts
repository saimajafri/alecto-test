import {
  buildFleet,
  coordKey,
  formatCoord,
  inBounds,
  isSunk,
  shipAt,
} from '@battleships/shared/board'
import { GameError } from '@battleships/shared/errors'
import {
  type Coord,
  DEFAULT_CONFIG,
  type GameConfig,
  MIN_PLAYERS,
  type Placement,
  type PlayerIndex,
  type Shot,
} from '@battleships/shared/types'
import type { GameState } from './types'

export interface CreateGameParams {
  id: string
  seriesId: string
  gameNumber: number
  /** One token per seat; seat 0 is the host. */
  tokens: string[]
  now: number
  config?: Partial<GameConfig>
}

export function createGame(params: CreateGameParams): GameState {
  return {
    version: 1,
    id: params.id,
    seriesId: params.seriesId,
    gameNumber: params.gameNumber,
    config: { ...DEFAULT_CONFIG, ...params.config },
    phase: 'waiting',
    players: params.tokens.map((token) => ({
      token,
      joined: false,
      fleet: null,
    })),
    closedTokens: [],
    skips: [],
    shots: [],
    turnPlayer: 0,
    turn: 0,
    winner: null,
    createdAt: params.now,
    startedAt: null,
    finishedAt: null,
  }
}

export type GameEvent =
  | { type: 'join'; player: PlayerIndex }
  | { type: 'start'; player: PlayerIndex; online: readonly PlayerIndex[] }
  | { type: 'skip'; player: PlayerIndex }
  | { type: 'place'; player: PlayerIndex; placements: Placement[] }
  | {
      type: 'fire'
      player: PlayerIndex
      targetPlayer: PlayerIndex
      target: Coord
    }

/** Every shot fired at this player's board, by anyone. */
export function shotsAt(state: GameState, player: PlayerIndex): Shot[] {
  return state.shots.filter((s) => s.target === player)
}

export function isEliminated(state: GameState, player: PlayerIndex): boolean {
  const fleet = state.players[player].fleet
  if (!fleet) return false
  const incoming = shotsAt(state, player)
  return fleet.every((ship) => isSunk(ship, incoming))
}

function alivePlayers(state: GameState): PlayerIndex[] {
  return state.players.map((_, i) => i).filter((i) => !isEliminated(state, i))
}

/** The next player after `from` who is still in the game. */
function nextAlive(state: GameState, from: PlayerIndex): PlayerIndex {
  const count = state.players.length
  for (let step = 1; step <= count; step++) {
    const candidate = (from + step) % count
    if (!isEliminated(state, candidate)) return candidate
  }
  return from
}

/**
 * The game's one state machine. Every phase change happens here.
 * Returns a new state and never mutates the one passed in; throws a
 * GameError when the event is not legal in the current state.
 */
export function applyEvent(
  state: GameState,
  event: GameEvent,
  now: number,
): GameState {
  const next = structuredClone(state)
  switch (event.type) {
    case 'join':
      return join(next, event.player)
    case 'start':
      return start(next, event.player, event.online)
    case 'skip':
      return skip(next, event.player)
    case 'place':
      return place(next, event.player, event.placements, now)
    case 'fire':
      return fire(next, event.player, event.targetPlayer, event.target, now)
  }
}

function join(state: GameState, player: PlayerIndex): GameState {
  if (state.phase !== 'waiting') {
    throw new GameError('wrong_phase', 'This game has already started')
  }
  state.players[player].joined = true
  return state
}

/** The host closes the lobby: unopened links and players who left are dropped for good. */
function start(
  state: GameState,
  player: PlayerIndex,
  online: readonly PlayerIndex[],
): GameState {
  if (player !== 0) {
    throw new GameError('not_host', 'Only the host can start the game')
  }
  if (state.phase !== 'waiting') {
    throw new GameError('wrong_phase', 'This game has already started')
  }
  const joined = state.players.filter((p, i) => p.joined && online.includes(i))
  if (!joined.includes(state.players[0])) {
    throw new GameError('not_host', 'The host must be in the lobby to start')
  }
  if (joined.length < MIN_PLAYERS) {
    throw new GameError(
      'not_enough_players',
      `Wait for at least ${MIN_PLAYERS} players to join`,
    )
  }
  state.closedTokens = state.players
    .filter((p) => !joined.includes(p))
    .map((p) => p.token)
  state.players = joined
  state.phase = 'placing'
  return state
}

/** Pass the turn of a player who has gone away, so the others can carry on. */
function skip(state: GameState, player: PlayerIndex): GameState {
  if (state.phase !== 'playing' || state.turnPlayer !== player) {
    throw new GameError('wrong_phase', 'That player is not the one to move')
  }
  state.skips = [...(state.skips ?? []), { player, turn: state.turn }]
  state.turnPlayer = nextAlive(state, player)
  state.turn += 1
  return state
}

function place(
  state: GameState,
  player: PlayerIndex,
  placements: Placement[],
  now: number,
): GameState {
  if (state.phase !== 'placing') {
    throw new GameError(
      'wrong_phase',
      'Ships can only be placed in the placing phase',
    )
  }
  if (state.players[player].fleet) {
    throw new GameError('already_placed', 'You have already placed your ships')
  }
  state.players[player].fleet = buildFleet(placements, state.config)
  if (state.players.every((p) => p.fleet)) {
    state.phase = 'playing'
    state.turnPlayer = 0
    state.startedAt = now
  }
  return state
}

function fire(
  state: GameState,
  player: PlayerIndex,
  targetPlayer: PlayerIndex,
  target: Coord,
  now: number,
): GameState {
  if (state.phase !== 'playing') {
    throw new GameError('wrong_phase', 'The game is not in play')
  }
  if (state.turnPlayer !== player) {
    throw new GameError('not_your_turn', 'It is not your turn')
  }
  const victim = state.players[targetPlayer]
  if (!victim || targetPlayer === player || isEliminated(state, targetPlayer)) {
    throw new GameError(
      'invalid_target',
      'Pick a player who is still in the game',
    )
  }
  if (!inBounds(target, state.config.boardSize)) {
    throw new GameError('out_of_bounds', 'That square is off the board')
  }
  const before = shotsAt(state, targetPlayer)
  if (before.some((s) => coordKey(s) === coordKey(target))) {
    throw new GameError(
      'already_shot',
      `${formatCoord(target)} has already been shot on that board`,
    )
  }

  const ship = shipAt(victim.fleet ?? [], target)
  const shot: Shot = {
    row: target.row,
    col: target.col,
    result: ship ? 'hit' : 'miss',
    sunk: null,
    by: player,
    target: targetPlayer,
    seq: state.shots.length,
    at: now,
  }
  state.shots.push(shot)
  if (ship && isSunk(ship, shotsAt(state, targetPlayer))) {
    shot.sunk = ship.name
  }

  const alive = alivePlayers(state)
  if (alive.length === 1) {
    state.phase = 'finished'
    state.winner = alive[0]
    state.finishedAt = now
    state.turn += 1
    return state
  }

  const keepTurn = state.config.turnRule === 'shoot_again_on_hit' && ship
  if (!keepTurn) {
    state.turnPlayer = nextAlive(state, player)
    state.turn += 1
  }
  return state
}
