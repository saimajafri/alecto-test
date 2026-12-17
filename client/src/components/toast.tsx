export interface ToastMessage {
  id: number
  text: string
}

export function Toasts({ toasts }: { toasts: ToastMessage[] }) {
  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <output
          key={t.id}
          className="rounded-full bg-sky-900 px-5 py-3 text-lg font-bold text-white shadow-lg"
        >
          {t.text}
        </output>
      ))}
    </div>
  )
}
