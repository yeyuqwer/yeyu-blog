import { Loader } from 'reicon-react'

export function TranslationPending() {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center"
    >
      <div className="bg-background text-foreground flex items-center gap-2 rounded-full border px-4 py-2 text-sm shadow-sm">
        <Loader aria-hidden className="size-4 text-pink-500 motion-safe:animate-spin" />
        准备翻译…
      </div>
    </div>
  )
}

export function ParagraphSkeleton({ length }: { length: number }) {
  return (
    <div aria-hidden className="mt-3 space-y-2.5 py-1 motion-safe:animate-pulse">
      {length > 36 && <div className="h-3 w-[96%] rounded bg-zinc-100 dark:bg-zinc-800" />}
      {length > 90 && <div className="h-3 w-[88%] rounded bg-zinc-100 dark:bg-zinc-800" />}
      <div
        className="h-3 rounded bg-zinc-100 dark:bg-zinc-800"
        style={{ width: 32 + (length % 37) + '%' }}
      />
    </div>
  )
}

export function TranslationSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="正在加载文章"
      className="h-[calc(100dvh-4rem)] w-full min-w-0 overflow-hidden"
    >
      <TranslationPending />
      <div className="flex h-14 items-center justify-between border-b border-dashed">
        <div className="h-4 w-24 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-8 w-24 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="mt-10 h-8 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <ParagraphSkeleton length={24} />
      {[98, 72, 119, 86].map(length => (
        <div className="mt-10" key={length}>
          <div className="space-y-3 motion-safe:animate-pulse">
            <div className="h-4 rounded bg-zinc-200/80 dark:bg-zinc-800" />
            <div className="h-4 w-11/12 rounded bg-zinc-200/80 dark:bg-zinc-800" />
            <div className="h-4 w-3/5 rounded bg-zinc-200/80 dark:bg-zinc-800" />
          </div>
          <ParagraphSkeleton length={length} />
        </div>
      ))}
    </section>
  )
}
