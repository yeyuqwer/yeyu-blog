import 'server-only'

import type { NextRequest } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { serverEnv } from '@/config/env/server-env'
import { db } from '@/db/instance'
import { blogs, translationAttempts, translationJobs, translations } from '@/db/schema'
import { BadRequestError } from '@/lib/common/errors/request'
import { getAdminId, isTrustedRequestOrigin } from '@/lib/core/auth/guard'
import { processor } from '@/lib/core/markdown/processor'
import { prepareArticle } from './markdown'

export const rulesVersion = 2

export async function authorize(request: NextRequest) {
  if (request.method !== 'GET' && !isTrustedRequestOrigin(request)) {
    throw new BadRequestError('无翻译权限')
  }
  const owner = await getAdminId()
  if (owner == null) throw new BadRequestError('无翻译权限')
  return owner
}

export function currentVersion(blogId: number) {
  return and(eq(translations.blogId, blogId), eq(translations.language, 'en'))
}

export async function snapshot(slug: string, owner: string) {
  const [blog] = await db.select().from(blogs).where(eq(blogs.slug, slug))
  if (!blog) throw new BadRequestError('文章不存在')
  const { rows, code, batches, draftParagraphs, legacyParagraphs } = prepareArticle(
    blog.title,
    blog.content,
  )
  const [versions, [job], [usage]] = await Promise.all([
    db.select().from(translations).where(currentVersion(blog.id)),
    db.select().from(translationJobs).where(eq(translationJobs.blogId, blog.id)),
    db
      .select({
        calls: sql<number>`count(*)::int`,
        tokens: sql<number>`coalesce(sum(("usage"->>'input')::int + ("usage"->>'output')::int), 0)::int`,
      })
      .from(translationAttempts)
      .where(
        and(
          eq(translationAttempts.blogId, blog.id),
          eq(translationAttempts.sourceHash, blog.sourceHash),
        ),
      ),
  ])
  const draft = versions.find(v => v.stage === 'draft')
  const published = versions.find(v => v.stage === 'published')
  const previous =
    job?.version === 1 && job.sourceHash === blog.sourceHash ? legacyParagraphs(job.lines) : null
  return {
    sourceHash: blog.sourceHash,
    isPublished: blog.isPublished,
    model: serverEnv.TRANSLATION_MODEL,
    rows: rows.map(({ id, text, depth, parts }) => ({ id, text, depth, parts })),
    code,
    batchCount: batches.length,
    usage,
    draft: draft && {
      revision: draft.revision,
      stale: draft.sourceHash !== blog.sourceHash,
      lines: draft.sourceHash === blog.sourceHash ? draftParagraphs(draft.lines) : [],
      html: String(await processor.process(draft.content)),
    },
    published: published && {
      revision: published.revision,
      stale: published.sourceHash !== blog.sourceHash,
      matchesDraft:
        !!draft && draft.content === published.content && draft.title === published.title,
    },
    job:
      job && job.updatedAt.getTime() > Date.now() - 7 * 86400000
        ? {
            id: job.id,
            legacy: job.version !== rulesVersion && !previous,
            batch: previous ? batches.length : job.version === rulesVersion ? job.batch : 0,
            lines: previous ?? (job.version === rulesVersion ? job.lines : []),
            model: job.model,
            mine: job.owner === owner,
            compatible:
              job.model === serverEnv.TRANSLATION_MODEL &&
              job.version === rulesVersion &&
              job.sourceHash === blog.sourceHash,
          }
        : undefined,
  }
}

export type TranslationState = Awaited<ReturnType<typeof snapshot>>
