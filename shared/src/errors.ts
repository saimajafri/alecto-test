export type GameErrorCode =
  | 'not_your_turn'
  | 'wrong_phase'
  | 'already_shot'
  | 'out_of_bounds'
  | 'overlap'
  | 'fleet_mismatch'
  | 'already_placed'
  | 'invalid_target'
  | 'not_host'
  | 'not_enough_players'

export class GameError extends Error {
  constructor(
    readonly code: GameErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GameError'
  }
}
