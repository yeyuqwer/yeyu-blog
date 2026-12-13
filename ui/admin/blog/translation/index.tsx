'use client'

import type { TranslationState } from '@/lib/core/translation/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Edit2, MoreH } from 'reicon-react'
import { sileo } from 'sileo'
import { customMarkdownTheme } from '@/lib/core/markdown/markdown-style'
import { apiRequest } from '@/lib/infra/http/ky'
import { Button } from '@/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/shadcn/dropdown-menu'
import { translationQuery } from './navigation'
import { OriginalBlock, Paragraph } from './paragraph'
import { TranslationPending, TranslationSkeleton } from './skeleton'
import { readStep } from './step'

export default function TranslationEditor({ slug }: { slug: string }) {
  const url = 'admin/blog/' + slug + '/translation'
  const client = useQueryClient()
  const [preparing, setPreparing] = useState(
    () => client.getQueryData(['translation-start', slug]) === true,
  )
  const options = translationQuery(slug)
  const { queryKey } = options
  const query = useQuery({
    ...options,
    refetchOnMount: !preparing,
  })
  const state = query.data
  const [edits, setEdits] = useState<string[] | null>(null)
  const [live, setLive] = useState<Record<string, string>>({})
  const [pausing, setPausing] = useState(false)
  const pause = useRef(false)
  const controller = useRef<AbortController | null>(null)
  const [view, setView] = useState<'candidate' | 'draft' | 'preview' | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => () => controller.current?.abort(), [])

  async function command(payload: Record<string, unknown>) {
    const next = await apiRequest<TranslationState>({
      url,
      method: 'POST',
      json: { sourceHash: state!.sourceHash, command: payload },
    })
    client.setQueryData(queryKey, next)
    return next
  }

  const generation = useMutation({
    retry: false,
    mutationFn: async () => {
      const control = new AbortController()
      controller.current = control
      setPreparing(true)
      pause.current = false
      setPausing(false)
      setEditing(false)
      setView('candidate')
      let progress = state!
      if (progress.job?.legacy) {
        progress = await command({ action: 'discard', id: progress.job.id })
      }
      if (!progress.job) {
        progress = await command({
          action: 'generate',
          model: progress.model,
          id: crypto.randomUUID(),
        })
      }
      const task = progress.job
      if (!task?.mine || !task.compatible) throw new Error('任务被占用或模型已更改')
      let lines = task.lines
      for (let batch = task.batch; batch < progress.batchCount && !pause.current; batch++) {
        control.signal.throwIfAborted()
        const result = await readStep(url, task.id, batch, control.signal, (id, text) => {
          setPreparing(false)
          setLive(prev => ({ ...prev, [id]: text }))
        })
        control.signal.throwIfAborted()
        lines = [...lines, ...result]
        progress = { ...progress, job: { ...task, lines, batch: batch + 1 } }
        client.setQueryData(queryKey, progress)
        setLive({})
      }
    },
    onSettled: async () => {
      setPreparing(false)
      setLive({})
      const cancelled = controller.current?.signal.aborted
      controller.current = null
      if (!cancelled) await query.refetch()
    },
  })
  const change = useMutation({
    mutationFn: command,
    onSuccess: (_, input) => {
      setEdits(null)
      setEditing(false)
      setView(input.action === 'save' ? 'preview' : 'draft')
      sileo.success({ title: '译文状态已更新' })
      client.invalidateQueries({ queryKey: ['blog-list'] })
      client.invalidateQueries({ queryKey: ['public-blog-list'] })
    },
  })

  const start = generation.mutate
  useEffect(() => {
    // The navigation request may already have completed before this page mounted.
    if (query.isFetching || query.isPending) return
    const key = ['translation-start', slug]
    if (!client.getQueryData(key)) return
    client.removeQueries({ queryKey: key, exact: true })
    const job = state?.job
    if (
      query.isError ||
      !state?.model ||
      edits ||
      editing ||
      controller.current ||
      (state.draft && !state.draft.stale) ||
      (state.published && !state.published.stale) ||
      (job && (!job.mine || !job.compatible || job.batch === state.batchCount))
    ) {
      setPreparing(false)
      return
    }
    start()
  }, [client, slug, query.isPending, query.isFetching, query.isError, state, edits, editing, start])

  if (!state) {
    if (query.error)
      return (
        <div className="mt-12 w-full min-w-0 space-y-4">
          <p role="alert" className="text-destructive text-sm">
            {query.error.message}
          </p>
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            重新加载
          </Button>
        </div>
      )
    return <TranslationSkeleton />
  }
  const { rows, draft, published, job, model, batchCount, usage } = state
  const running = generation.isPending
  const busy = preparing || running || change.isPending || query.isFetching
  const locked = busy || edits != null
  const candidate =
    !!job && !job.legacy && (view === 'candidate' || (view === null && (!draft || draft.stale)))
  const preview = view === 'preview' && !!draft
  const lines = edits ?? (running && !candidate ? [] : candidate ? job.lines : (draft?.lines ?? []))
  const complete = job?.batch === batchCount
  const editable = !busy && (!candidate || (complete && job.mine))
  const canSave = editable && (candidate || !!edits) && rows.every((_, i) => lines[i]?.trim())
  const error = change.error ?? generation.error ?? query.error
  const count = (job?.lines.length ?? 0) + Object.keys(live).length
  const progress = Math.min(100, Math.floor((count * 100) / rows.length))
  const publishedCurrent = published?.matchesDraft && !published.stale

  function statusLabel() {
    if (running) return progress + '%'
    if (edits) return '未保存'
    if (candidate && complete) return '候选译文'
    if (!state?.isPublished) return '原文未发布'
    if (draft && !draft.stale && published && !publishedCurrent) return '修改待发布'
    if (published?.stale || draft?.stale) return '待更新'
    if (published) return '已发布'
    return draft ? '草稿' : '未发布'
  }

  function discard() {
    if (!job) return
    controller.current?.abort()
    setPreparing(false)
    generation.reset()
    change.mutate({ action: 'discard', id: job.id })
  }

  return (
    <section className="flex h-[calc(100dvh-4rem)] w-full min-w-0 flex-col">
      {preparing && <TranslationPending />}
      <header className="relative flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-dashed py-2">
        <div className="flex items-center gap-3 text-sm">
          <Link
            href={'/admin/blog/edit/' + slug}
            className="hover:text-foreground inline-flex items-center gap-1.5 text-zinc-500"
          >
            <ArrowLeft aria-hidden className="size-4" />
            原文
          </Link>
          <span aria-hidden className="text-zinc-300 dark:text-zinc-700">
            /
          </span>
          <span className="font-medium">英文版</span>
          <span aria-live="polite" className="text-muted-foreground text-xs tabular-nums">
            {statusLabel()}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {running ? (
            <Button
              size="sm"
              variant="outline"
              disabled={pausing}
              onClick={() => {
                pause.current = true
                setPausing(true)
              }}
            >
              {pausing ? '暂停中' : '暂停'}
            </Button>
          ) : preview ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={locked}
                onClick={() => {
                  setView('draft')
                  setEditing(true)
                }}
              >
                <Edit2 aria-hidden />
                继续编辑
              </Button>
              <Button
                size="sm"
                disabled={locked || draft.stale || !state.isPublished || publishedCurrent}
                onClick={() =>
                  change.mutate({
                    action: 'publish',
                    revision: draft.revision,
                    published: published?.revision ?? null,
                  })
                }
              >
                {publishedCurrent ? '已发布' : published ? '更新英文版' : '发布英文版'}
              </Button>
            </>
          ) : (
            <>
              {edits && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setEdits(null)
                    setEditing(false)
                  }}
                >
                  放弃修改
                </Button>
              )}
              {editable && (candidate || draft || edits || !model || editing) && (
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={editing}
                  onClick={() => setEditing(!editing)}
                >
                  <Edit2 aria-hidden />
                  {editing ? '中英对照' : '编辑译文'}
                </Button>
              )}
              {draft && !edits && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={locked}
                  onClick={() => {
                    setEditing(false)
                    setView('preview')
                  }}
                >
                  {draft.stale ? '查看旧版' : '预览草稿'}
                </Button>
              )}
              {(edits || (candidate && complete)) && (
                <Button
                  size="sm"
                  disabled={!canSave}
                  onClick={() =>
                    change.mutate({
                      action: 'save',
                      lines,
                      revision: draft?.revision ?? null,
                    })
                  }
                >
                  {candidate && draft ? '替换草稿' : '保存草稿'}
                </Button>
              )}
              {job?.mine && job.compatible && !complete && !editing && (
                <Button size="sm" disabled={locked} onClick={() => start()}>
                  继续翻译
                </Button>
              )}
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="更多操作"
              className="hover:bg-muted flex size-8 items-center justify-center rounded-md"
            >
              <MoreH className="size-4" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <div className="text-muted-foreground px-2 py-1.5 text-xs">
                <p className="text-foreground">{model ?? '手动翻译'}</p>
                <p className="mt-1 tabular-nums">
                  {usage.calls} 次调用 · {usage.tokens} tokens
                </p>
              </div>
              <DropdownMenuSeparator />
              {!running && model && (!job || (job.mine && job.legacy)) && (
                <DropdownMenuItem
                  disabled={locked}
                  onClick={() => {
                    change.reset()
                    start()
                  }}
                >
                  {draft || job ? '重新翻译' : '开始翻译'}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={locked}
                onClick={() => {
                  setView('draft')
                  setEditing(true)
                }}
              >
                编辑草稿
              </DropdownMenuItem>
              {job && !job.legacy && (
                <DropdownMenuItem
                  disabled={locked}
                  onClick={() => {
                    setEditing(false)
                    setView('candidate')
                  }}
                >
                  查看候选
                </DropdownMenuItem>
              )}
              {job?.mine && (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={!!edits || change.isPending}
                  onClick={discard}
                >
                  {complete ? '清除候选译文' : '取消本次翻译'}
                </DropdownMenuItem>
              )}
              {published && (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={locked}
                  onClick={() =>
                    change.mutate({ action: 'withdraw', published: published.revision })
                  }
                >
                  撤下英文版
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {running && (
          <div className="absolute inset-x-0 -bottom-px h-px bg-zinc-200 dark:bg-zinc-800">
            <div
              className="bg-foreground h-full transition-[width] duration-300"
              style={{ width: progress + '%' }}
            />
          </div>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pb-32">
        {error && (
          <p role="alert" className="text-destructive mt-4 text-sm">
            {error.message}
          </p>
        )}
        {!model && <p className="text-muted-foreground mt-4 text-sm">未配置模型，可手动翻译。</p>}
        {job && !job.mine && (
          <p className="text-muted-foreground mt-4 text-sm">其他管理员正在处理此任务。</p>
        )}
        {job?.mine && job.legacy && (
          <p className="text-muted-foreground mt-4 text-sm">
            旧版任务无法续译，请在更多操作中选择「重新翻译」。
          </p>
        )}
        {job && !job.legacy && !job.compatible && !complete && (
          <p className="text-muted-foreground mt-4 text-sm">模型已更改，请取消旧任务后重新翻译。</p>
        )}
        {draft?.stale && (
          <p className="text-muted-foreground mt-4 text-sm">原文已修改，请重新校对英文草稿。</p>
        )}
        {preview ? (
          <article
            lang="en"
            className={'mt-8 w-full' + customMarkdownTheme}
            dangerouslySetInnerHTML={{ __html: draft.html }}
          />
        ) : (
          <article className="w-full pt-8" aria-busy={preparing || running}>
            {rows.map((paragraph, i) => {
              const text = live[paragraph.id] ?? lines[i] ?? ''
              return (
                <div key={paragraph.id}>
                  {state.code
                    .filter(block => block.before === i)
                    .map((block, n) => (
                      <OriginalBlock key={n} block={block} />
                    ))}
                  <Paragraph
                    key={candidate ? 'candidate' : 'draft'}
                    paragraph={paragraph}
                    editAll={editing}
                    title={i === 0}
                    text={text}
                    pending={(preparing || running) && !text}
                    editable={editable}
                    onEdit={value => {
                      const next = rows.map((_, j) => lines[j] ?? '')
                      next[i] = value
                      setEdits(next)
                    }}
                  />
                </div>
              )
            })}
            {state.code
              .filter(block => block.before === rows.length)
              .map((block, n) => (
                <OriginalBlock key={n} block={block} />
              ))}
          </article>
        )}
      </div>
    </section>
  )
}
