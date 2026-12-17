import type { GameResponse, OpponentBoard } from '@battleships/shared/api'
import { coordKey, formatCoord, isSunk } from '@battleships/shared/board'
import type { Coord, PlacedShip, Shot } from '@battleships/shared/types'
import { Board, type CellView } from '../../components/board'
import { Banner, Panel } from '../../components/ui'
import { playerName, seat } from '../../lib/format'

interface Props {
  view: GameResponse
  busy: boolean
  onFire: (targetPlayer: number, target: Coord) => void
}

export function PlayScreen({ view, busy, onFire }: Props) {
  const { config, ownBoard, lastShot } = view
  const fleet = ownBoard.fleet ?? []
  const incoming = indexShots(ownBoard.incoming)
  const sunkOwn = fleet.filter((s) => isSunk(s, ownBoard.incoming))
  const out = view.status === 'eliminated'

  const ownCell = (coord: Coord): CellView => {
    const key = coordKey(coord)
    const shot = incoming.get(key)
    const last = isAt(lastShot, view.you, coord)
    if (shot?.result === 'hit') {
      return { kind: onAny(sunkOwn, key) ? 'sunk' : 'hit', last }
    }
    if (shot) return { kind: 'miss', last }
    return { kind: onAny(fleet, key) ? 'ship' : 'water', last }
  }

  return (
    <div className="flex flex-col gap-4">
      <Banner tone={view.yourTurn ? 'active' : 'neutral'}>
        {headline(view)}
      </Banner>
      {lastShot && (
        <p className="text-center text-lg text-sky-900">
          {describeShot(lastShot, view.you)}
        </p>
      )}

      {/* Targets come first: they are what you tap on your turn. */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div className={`grid gap-4 ${gridClass(view.opponents.length)}`}>
          {view.opponents.map((opponent) => (
            <OpponentPanel
              key={opponent.player}
              opponent={opponent}
              view={view}
              disabled={!view.yourTurn || busy || opponent.eliminated}
              onFire={onFire}
            />
          ))}
        </div>

        <div className="xl:sticky xl:top-4 xl:self-start">
          <Panel>
            <h2 className="mb-2 text-xl font-bold">Your fleet {out && '💀'}</h2>
            <Board size={config.boardSize} title="Your fleet" cell={ownCell} />
            <FleetStatus
              fleet={config.fleet}
              sunk={sunkOwn.map((s) => s.name)}
            />
          </Panel>
        </div>
      </div>
    </div>
  )
}

/** One big board for 1 opponent, two across for 2-3, three across for 4-5. */
function gridClass(opponents: number): string {
  if (opponents === 1) return 'mx-auto w-full max-w-xl'
  if (opponents <= 3) return 'sm:grid-cols-2'
  return 'sm:grid-cols-2 2xl:grid-cols-3'
}

function OpponentPanel({
  opponent,
  view,
  disabled,
  onFire,
}: {
  opponent: OpponentBoard
  view: GameResponse
  disabled: boolean
  onFire: Props['onFire']
}) {
  const shots = indexShots(opponent.shots)
  const isLast = view.lastShot?.target === opponent.player
  const cell = (coord: Coord): CellView => {
    const key = coordKey(coord)
    const shot = shots.get(key)
    const last = isLast && isAt(view.lastShot, opponent.player, coord)
    if (shot?.result === 'hit') {
      return { kind: onAny(opponent.sunk, key) ? 'sunk' : 'hit', last }
    }
    return { kind: shot ? 'miss' : 'water', last }
  }
  // Two separate signals: the aimer glows and bounces; orange means "tap me".
  const aiming = view.turnPlayer === opponent.player && !opponent.eliminated
  return (
    <div
      className={`rounded-3xl border-4 p-2 shadow-lg ${seat(opponent.player).soft} ${aiming ? 'aiming border-fuchsia-500' : disabled ? 'border-white' : 'border-orange-400'} ${opponent.eliminated ? 'opacity-50 grayscale' : ''}`}
    >
      <h2 className="mb-2 text-lg font-bold">
        {playerName(opponent.player)}
        {opponent.eliminated && ' 💀 out!'}
        {!disabled && ' 🎯 tap to shoot'}
        {aiming && (
          <span className="ml-2 inline-block animate-bounce rounded-full bg-fuchsia-500 px-3 py-1 text-base text-white">
            🎯 aiming…
          </span>
        )}
      </h2>
      <Board
        size={view.config.boardSize}
        title={playerName(opponent.player)}
        cell={cell}
        onCellClick={(coord) => {
          if (!shots.has(coordKey(coord))) onFire(opponent.player, coord)
        }}
        disabled={disabled}
      />
      <FleetStatus
        fleet={view.config.fleet}
        sunk={opponent.sunk.map((s) => s.name)}
      />
    </div>
  )
}

function headline(view: GameResponse): string {
  if (view.status === 'eliminated') {
    return `You're out! 💀 Watch ${playerName(view.turnPlayer)} play…`
  }
  return view.yourTurn
    ? "Your turn! Tap a square on a friend's board 🎯"
    : `${playerName(view.turnPlayer)} is aiming…`
}

function FleetStatus({
  fleet,
  sunk,
}: {
  fleet: GameResponse['config']['fleet']
  sunk: string[]
}) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-700">
      {fleet.map((spec) => (
        <li
          key={spec.name}
          className={
            sunk.includes(spec.name) ? 'text-slate-400 line-through' : ''
          }
        >
          {spec.name} ({spec.size})
        </li>
      ))}
    </ul>
  )
}

function describeShot(shot: Shot, you: number): string {
  const who = shot.by === you ? 'You' : playerName(shot.by)
  const whom = shot.target === you ? 'you' : playerName(shot.target)
  const where = formatCoord(shot)
  if (shot.sunk) return `💥 ${who} sank ${whom}'s ${shot.sunk} at ${where}!`
  return shot.result === 'hit'
    ? `🔥 ${who} hit ${whom} at ${where}!`
    : `💦 ${who} missed ${whom} at ${where}`
}

function indexShots(shots: Shot[]): Map<string, Shot> {
  return new Map(shots.map((s) => [coordKey(s), s]))
}

function onAny(ships: PlacedShip[], key: string): boolean {
  return ships.some((s) => s.cells.some((c) => coordKey(c) === key))
}

function isAt(shot: Shot | null, target: number, coord: Coord): boolean {
  return (
    shot !== null &&
    shot.target === target &&
    coordKey(shot) === coordKey(coord)
  )
}
