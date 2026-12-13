import type { NextRequest } from 'next/server'
import { randomUUID } from 'node:crypto'
import { NoObjectGeneratedError, TypeValidationError } from 'ai'
import { and, count, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { serverEnv } from '@/config/env/server-env'
import { db } from '@/db/instance'
import { translationAttempts as attempts, blogs, translationJobs as jobs } from '@/db/schema'
import { BadRequestError } from '@/lib/common/errors/request'
import { authorize, rulesVersion } from '@/lib/core/translation/admin'
import { prepareArticle } from '@/lib/core/translation/markdown'
import { streamBatch } from '@/lib/core/translation/stream'
import { readJsonBody } from '@/lib/infra/http/read-json-body'

export const maxDuration = 60

async function claim(request: NextRequest, slug: string) {
  const owner = await authorize(request)
  const body = z
    .object({ id: z.uuid(), batch: z.number().int().nonnegative() })
    .safeParse(await readJsonBody(request))
  if (!body.success) throw new BadRequestError('批次无效')
  const { id, batch } = body.data
  return db.transaction(async tx => {
    const [blog] = await tx.select().from(blogs).where(eq(blogs.slug, slug)).for('update')
    const [job] = await tx
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, id), eq(jobs.owner, owner)))
      .for('update')
    if (
      !job ||
      !blog ||
      blog.id !== job.blogId ||
      blog.sourceHash !== job.sourceHash ||
      job.version !== rulesVersion ||
      job.model !== serverEnv.TRANSLATION_MODEL
    ) {
      throw new BadRequestError('任务或原文版本已变化，请重新加载')
    }
    const article = prepareArticle(blog.title, blog.content)
    if (
      job.batch !== batch ||
      !article.batches[batch] ||
      (job.expires && job.expires > new Date())
    ) {
      throw new BadRequestError('批次已提交或正在生成，请稍后重新读取进度')
    }
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${owner}))`)
    const [daily] = await tx
      .select({ total: count() })
      .from(attempts)
      .where(
        and(eq(attempts.owner, owner), gte(attempts.createdAt, sql`now() - interval '24 hours'`)),
      )
    const [articleCalls] = await tx
      .select({ total: count() })
      .from(attempts)
      .where(and(eq(attempts.blogId, blog.id), eq(attempts.sourceHash, blog.sourceHash)))
    if (daily.total >= 100 || articleCalls.total >= 24)
      throw new BadRequestError('已达到翻译调用上限')
    const attempt = randomUUID()
    await tx.insert(attempts).values({
      id: attempt,
      blogId: blog.id,
      jobId: id,
      model: job.model,
      batch,
      owner,
      sourceHash: job.sourceHash,
      status: 'running',
    })
    await tx
      .update(jobs)
      .set({
        attempt,
        expires: new Date(Date.now() + (maxDuration + 10) * 1000),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id))
    return { title: blog.title, article, job, attempt }
  })
}

function explain(error: unknown) {
  if (error instanceof BadRequestError) return error.message
  if (NoObjectGeneratedError.isInstance(error) || TypeValidationError.isInstance(error))
    return '模型输出的段落数量或格式有误，请重试本批'
  return '翻译请求失败，请检查模型配置、额度或网络后重试'
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const modelDeadline = Date.now() + (maxDuration - 10) * 1000
  const { slug } = await params
  const task = await claim(request, slug).catch(error =>
    Response.json({ message: explain(error) }, { status: 400 }),
  )
  if (task instanceof Response) return task
  const { article, job, title, attempt } = task
  const active = and(eq(jobs.id, job.id), eq(jobs.attempt, attempt), eq(jobs.batch, job.batch))
  const abort = new AbortController()
  const signal = AbortSignal.any([request.signal, abort.signal])
  const encoder = new TextEncoder()
  const started = Date.now()
  const stream = new ReadableStream({
    async start(controller) {
      let sequence = 0
      function send(event: Record<string, unknown>) {
        if (!signal.aborted)
          controller.enqueue(
            encoder.encode(
              JSON.stringify({
                ...event,
                job: job.id,
                batch: job.batch,
                attempt,
                sequence: ++sequence,
              }) + '\n',
            ),
          )
      }
      try {
        send({ type: 'progress' })
        let position = job.lines.length
        const remainingMs = modelDeadline - Date.now()
        if (remainingMs <= 0) throw new BadRequestError('翻译准备超时，请重试本批')
        const result = await streamBatch(
          title,
          article.batches[job.batch],
          signal,
          remainingMs,
          (id, text) => {
            article.validate(position++, text)
            send({ type: 'paragraph', id, text })
          },
        )
        await db
          .update(attempts)
          .set({
            requestId: result.requestId,
            usage: { ...result.usage, duration: Date.now() - started },
          })
          .where(eq(attempts.id, attempt))
        result.lines.forEach((line, i) => article.validate(job.lines.length + i, line))
        const lines = [...job.lines, ...result.lines]
        const batch = job.batch + 1
        if (batch === article.batches.length) await article.assemble(lines)
        signal.throwIfAborted()
        const [saved] = await db
          .update(jobs)
          .set({
            lines,
            batch,
            attempt: null,
            expires: null,
            updatedAt: new Date(),
          })
          .where(active)
          .returning({ id: jobs.id })
        if (!saved) throw new BadRequestError('任务已取消或原文已变化')
        await db.update(attempts).set({ status: 'completed' }).where(eq(attempts.id, attempt))
        send({ type: 'batchCommitted', lines: result.lines })
      } catch (error) {
        await db.update(jobs).set({ attempt: null, expires: null }).where(active)
        await db
          .update(attempts)
          .set({ status: signal.aborted ? 'aborted' : 'failed' })
          .where(eq(attempts.id, attempt))
        send({ type: 'error', message: explain(error) })
      } finally {
        if (!abort.signal.aborted) controller.close()
      }
    },
    cancel() {
      abort.abort()
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
