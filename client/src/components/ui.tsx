import type { ReactNode } from 'react'

interface ButtonProps {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  type?: 'button' | 'submit'
}

const VARIANTS = {
  primary:
    'bg-orange-500 text-white shadow-[0_4px_0_#c2410c] hover:bg-orange-400 active:translate-y-1 active:shadow-none disabled:bg-orange-200 disabled:shadow-none disabled:cursor-not-allowed',
  secondary:
    'bg-white text-sky-800 border-2 border-sky-300 hover:bg-sky-50 disabled:text-slate-400 disabled:cursor-not-allowed',
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  type = 'button',
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-6 py-3 text-lg font-bold transition ${VARIANTS[variant]}`}
    >
      {children}
    </button>
  )
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border-4 border-white bg-white/90 p-4 shadow-lg">
      {children}
    </div>
  )
}

export function Banner({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'active' | 'good' | 'bad'
}) {
  const tones = {
    neutral: 'bg-white text-sky-900',
    active: 'bg-yellow-300 text-yellow-950 animate-pulse',
    good: 'bg-emerald-400 text-emerald-950',
    bad: 'bg-rose-300 text-rose-950',
  }
  return (
    <output
      aria-live="polite"
      className={`block rounded-3xl px-4 py-4 text-center text-2xl font-extrabold shadow-md ${tones[tone]}`}
    >
      {children}
    </output>
  )
}
