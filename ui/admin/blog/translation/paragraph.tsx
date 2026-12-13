import type { TranslationState } from '@/lib/core/translation/admin'
import { memo, useState } from 'react'
import { Edit2 } from 'reicon-react'
import { simpleProcessor } from '@/lib/core/markdown/simple-processor'
import { cn } from '@/lib/utils/common/shadcn'
import { ParagraphSkeleton } from './skeleton'

const InlineText = memo(function InlineText({ text, parts }: { text: string; parts: string[] }) {
  if (!parts.length) return <>{text}</>
  const markdown = text
    .replace(/[\\`*_{}[\]()<>#+.!|~&$-]/g, '\\$&')
    .replace(/⟦(\d+)⟧/g, (mark, n) => parts[Number(n) - 1] ?? mark)
  return (
    <div
      className="[&_code]:bg-muted [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded [&_code]:px-1 [&_code]:text-[0.88em] [&_img]:my-3 [&_img]:max-h-80 [&_img]:rounded-lg"
      dangerouslySetInnerHTML={{ __html: String(simpleProcessor.processSync(markdown)) }}
    />
  )
})

export function OriginalBlock({ block }: { block: TranslationState['code'][number] }) {
  if (block.inline)
    return (
      <div
        className="my-8 wrap-anywhere [&_a]:underline [&_img]:max-h-96 [&_img]:rounded-lg"
        dangerouslySetInnerHTML={{ __html: String(simpleProcessor.processSync(block.text)) }}
      />
    )
  return (
    <pre className="bg-muted my-8 overflow-x-auto rounded-lg p-5 text-sm leading-6">
      <code>{block.text}</code>
    </pre>
  )
}

export function Paragraph({
  paragraph,
  title,
  text,
  pending,
  editable,
  editAll,
  onEdit,
}: {
  paragraph: TranslationState['rows'][number]
  title: boolean
  text: string
  pending: boolean
  editable: boolean
  editAll: boolean
  onEdit: (text: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const heading = paragraph.depth != null
  const source = <InlineText text={paragraph.text} parts={paragraph.parts} />
  return (
    <section
      className={cn(
        'group relative min-w-0 wrap-anywhere',
        editable && !editAll && !editing && 'pr-8',
        title ? 'mb-12' : heading ? 'mt-12' : 'mt-8',
      )}
    >
      {title ? (
        <h1 className="text-3xl leading-snug font-semibold tracking-tight sm:text-4xl">
          {paragraph.text}
        </h1>
      ) : heading ? (
        <h2
          className={cn(
            'font-semibold tracking-tight',
            paragraph.depth === 2 ? 'text-2xl' : 'text-xl',
          )}
        >
          {source}
        </h2>
      ) : (
        <div className="text-[16px] leading-[1.95] text-zinc-900 sm:text-[17px] dark:text-zinc-100">
          {source}
        </div>
      )}
      {pending ? (
        <ParagraphSkeleton length={paragraph.text.length} />
      ) : (editing || editAll) && editable ? (
        <div className="mt-2">
          <textarea
            autoFocus={editing && !editAll}
            rows={1}
            lang="en"
            placeholder={title ? '输入英文标题' : '输入英文译文'}
            aria-label={title ? '编辑英文标题' : '编辑本段译文'}
            className={cn(
              'focus:ring-ring/40 block field-sizing-content min-h-10 w-full resize-y rounded-md border border-dashed bg-transparent px-3 py-2 leading-7 text-pink-600 underline decoration-current decoration-1 underline-offset-4 outline-none focus:border-solid focus:ring-2 dark:text-pink-400',
              title ? 'text-xl font-medium' : 'text-base',
            )}
            value={text}
            onChange={event => onEdit(event.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={event => {
              if (event.key === 'Escape') event.currentTarget.blur()
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
          />
          {paragraph.parts.length > 0 && (
            <p className="text-muted-foreground mt-2 text-xs">
              请保留原文中的格式标记 {paragraph.parts.map((_, i) => '⟦' + (i + 1) + '⟧').join(' ')}
            </p>
          )}
        </div>
      ) : (
        <>
          {text && (
            <div
              lang="en"
              className={cn(
                'mt-2 text-pink-600 underline decoration-current decoration-1 underline-offset-4 dark:text-pink-400',
                title
                  ? 'text-xl leading-snug tracking-tight sm:text-2xl'
                  : heading
                    ? 'text-lg leading-normal'
                    : 'text-base leading-[1.8] sm:text-[17px]',
                editable && 'cursor-text',
              )}
              onClick={event => {
                if (
                  editable &&
                  !(event.target as Element).closest('a') &&
                  !window.getSelection()?.toString()
                )
                  setEditing(true)
              }}
            >
              <InlineText text={text} parts={paragraph.parts} />
            </div>
          )}
          {editable && (
            <button
              type="button"
              aria-label="编辑本段译文"
              title="编辑本段译文"
              className="text-muted-foreground hover:text-foreground hover:bg-muted absolute top-0 right-0 flex size-6 items-center justify-center rounded-md opacity-50 transition-opacity focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
              onClick={() => setEditing(true)}
            >
              <Edit2 className="size-3.5" aria-hidden />
            </button>
          )}
        </>
      )}
    </section>
  )
}
