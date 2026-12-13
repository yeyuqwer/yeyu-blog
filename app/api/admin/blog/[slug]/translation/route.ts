import { randomUUID } from 'node:crypto'
import { and, eq, lt } from 'drizzle-orm'
import { z } from 'zod'
import { serverEnv } from '@/config/env/server-env'
import { db } from '@/db/instance'
import { blogs, translationJobs, translations } from '@/db/schema'
import { BadRequestError } from '@/lib/common/errors/request'
import { authorize, currentVersion, rulesVersion, snapshot } from '@/lib/core/translation/admin'
import { revalidateBlogPaths } from '@/lib/core/translation/cache'
import { prepareArticle } from '@/lib/core/translation/markdown'
import { readJsonBody } from '@/lib/infra/http/read-json-body'
import { withResponse } from '@/lib/infra/http/with-response'

const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('generate'), model: z.string(), id: z.uuid() }),
  z.object({ action: z.literal('discard'), id: z.uuid() }),
  z.object({
    action: z.literal('save'),
    revision: z.uuid().nullable(),
    lines: z.array(z.string().trim().min(1).max(6000)),
  }),
  z.object({ action: z.literal('publish'), revision: z.uuid(), published: z.uuid().nullable() }),
  z.object({ action: z.literal('withdraw'), published: z.uuid() }),
])

export const GET = withResponse(
  async (request, { params }: { params: Promise<{ slug: string }> }) => {
    const owner = await authorize(request)
    return snapshot((await params).slug, owner)
  },
)

export const POST = withResponse(
  async (request, { params }: { params: Promise<{ slug: string }> }) => {
    const owner = await authorize(request)
    const { slug } = await params
    const input = z
      .object({ sourceHash: z.string(), command })
      .safeParse(await readJsonBody(request))
    if (!input.success) throw new BadRequestError('请检查翻译操作和译文是否完整')
    const action = input.data.command
    await db.transaction(async tx => {
      const [blog] = await tx.select().from(blogs).where(eq(blogs.slug, slug)).for('update')
      if (!blog || blog.sourceHash !== input.data.sourceHash)
        throw new BadRequestError('原文已变化，请刷新')
      const blogId = blog.id
      if (action.action === 'discard') {
        await tx
          .delete(translationJobs)
          .where(
            and(
              eq(translationJobs.blogId, blogId),
              eq(translationJobs.owner, owner),
              eq(translationJobs.id, action.id),
            ),
          )
        return
      }
      if (action.action === 'generate') {
        if (action.model !== serverEnv.TRANSLATION_MODEL)
          throw new BadRequestError('模型配置已改变')
        if (prepareArticle(blog.title, blog.content).batches.length > 20)
          throw new BadRequestError('文章超过 20 批')
        await tx
          .delete(translationJobs)
          .where(lt(translationJobs.updatedAt, new Date(Date.now() - 7 * 86400000)))
        await tx
          .insert(translationJobs)
          .values({
            id: action.id,
            blogId,
            owner,
            model: action.model,
            version: rulesVersion,
            sourceHash: blog.sourceHash,
            lines: [],
            batch: 0,
            updatedAt: new Date(),
          })
          .onConflictDoNothing()
        return
      }

      const versions = await tx.select().from(translations).where(currentVersion(blogId))
      const draft = versions.find(v => v.stage === 'draft')
      const published = versions.find(v => v.stage === 'published')
      if (
        ('revision' in action && action.revision !== (draft?.revision ?? null)) ||
        ('published' in action && action.published !== (published?.revision ?? null))
      ) {
        throw new BadRequestError('其他窗口已修改译文，请先保留本地内容并刷新')
      }
      if (action.action === 'withdraw') {
        await tx
          .delete(translations)
          .where(and(currentVersion(blogId), eq(translations.stage, 'published')))
        return
      }
      const stage = action.action === 'publish' ? 'published' : 'draft'
      if (
        action.action === 'publish' &&
        (!blog.isPublished || draft?.sourceHash !== blog.sourceHash)
      ) {
        throw new BadRequestError('请先发布原文并保存对应版本的英文草稿')
      }
      const prepared = prepareArticle(blog.title, blog.content)
      const lines = action.action === 'save' ? action.lines : prepared.draftParagraphs(draft!.lines)
      const article = await prepared.assemble(lines)
      const values = {
        ...article,
        lines,
        revision: randomUUID(),
        sourceHash: blog.sourceHash,
        editor: owner,
        updatedAt: new Date(),
      }
      await tx
        .insert(translations)
        .values({ ...values, blogId, language: 'en', stage })
        .onConflictDoUpdate({
          target: [translations.blogId, translations.language, translations.stage],
          set: values,
        })
    })
    if (action.action === 'publish' || action.action === 'withdraw') revalidateBlogPaths(slug)
    return snapshot(slug, owner)
  },
)
