import 'server-only'

import type { Language } from '@/lib/i18n/config'
import { and, desc, eq, ilike, sql } from 'drizzle-orm'
import { cache } from 'react'
import { db } from '@/db/instance'
import { blogs, blogTags, blogToBlogTag, translations } from '@/db/schema'

const currentEnglish = and(
  eq(translations.blogId, blogs.id),
  eq(translations.language, 'en'),
  eq(translations.stage, 'published'),
  eq(translations.sourceHash, blogs.sourceHash),
)
const fields = {
  id: blogs.id,
  slug: blogs.slug,
  isPublished: blogs.isPublished,
  createdAt: blogs.createdAt,
  updatedAt: blogs.updatedAt,
  hasEnglish: sql<boolean>`${translations.blogId} is not null`,
  tags: sql<{ id: number; tagName: string }[]>`array_to_json(array(
    select json_build_object('id', ${blogTags.id}, 'tagName', ${blogTags.tagName})
    from ${blogToBlogTag} join ${blogTags} on ${blogTags.id} = ${blogToBlogTag.tagId}
    where ${blogToBlogTag.blogId} = ${blogs.id}
  ))`,
}

export async function publicList(language: Language, q?: string) {
  const title =
    language === 'en'
      ? sql<string>`case when ${translations.blogId} is not null then ${translations.title} else ${blogs.title} end`
      : blogs.title
  const records = await db
    .select({ ...fields, title })
    .from(blogs)
    .leftJoin(translations, currentEnglish)
    .where(and(eq(blogs.isPublished, true), q ? ilike(title, '%' + q + '%') : undefined))
    .orderBy(desc(blogs.createdAt))
  return records.map(({ hasEnglish, ...blog }) => {
    const contentLanguage: Language = language === 'en' && hasEnglish ? 'en' : 'zh'
    return { ...blog, contentLanguage, href: '/' + contentLanguage + '/blog/' + blog.slug }
  })
}

export const publicArticle = cache(async (slug: string, language: Language) => {
  const source = language === 'en' ? translations : blogs
  const [record] = await db
    .select({ ...fields, title: source.title, content: source.content })
    .from(blogs)
    .leftJoin(translations, currentEnglish)
    .where(and(eq(blogs.slug, slug), eq(blogs.isPublished, true)))
  if (!record || record.title == null || record.content == null) return null
  return { ...record, title: record.title, content: record.content }
})

export function publishedPaths() {
  return db
    .select({ slug: blogs.slug, hasEnglish: fields.hasEnglish })
    .from(blogs)
    .leftJoin(translations, currentEnglish)
    .where(eq(blogs.isPublished, true))
}
