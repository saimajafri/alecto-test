export function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}

export function duration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`
}

/** Each seat is a sea creature, so kids can say "the turtle's turn". */
const SEATS = [
  { name: 'Red Crab', emoji: '🦀', bg: 'bg-rose-400', soft: 'bg-rose-100' },
  { name: 'Blue Whale', emoji: '🐳', bg: 'bg-sky-400', soft: 'bg-sky-100' },
  {
    name: 'Green Turtle',
    emoji: '🐢',
    bg: 'bg-emerald-400',
    soft: 'bg-emerald-100',
  },
  {
    name: 'Yellow Duck',
    emoji: '🦆',
    bg: 'bg-yellow-300',
    soft: 'bg-yellow-100',
  },
  {
    name: 'Purple Octopus',
    emoji: '🐙',
    bg: 'bg-purple-400',
    soft: 'bg-purple-100',
  },
  {
    name: 'Orange Fish',
    emoji: '🐠',
    bg: 'bg-orange-400',
    soft: 'bg-orange-100',
  },
] as const

export function seat(index: number) {
  return SEATS[index % SEATS.length]
}

export function playerName(index: number): string {
  return `${seat(index).emoji} ${seat(index).name}`
}
