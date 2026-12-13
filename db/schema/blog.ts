import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { dateTime } from '../columns'

export const blogs = pgTable(
  'Blog',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    title: varchar('title', { length: 50 }).notNull(),
    content: text('content').notNull(),
    sourceHash: text('sourceHash').notNull(),
    isPublished: boolean('isPublished').default(true).notNull(),
    createdAt: dateTime('createdAt').defaultNow().notNull(),
    updatedAt: dateTime('updatedAt').notNull(),
  },
  table => [uniqueIndex('Blog_slug_key').on(table.slug)],
)

const blogReference = () =>
  integer('blogId')
    .notNull()
    .references(() => blogs.id, { onDelete: 'cascade' })

export const translations = pgTable(
  'BlogTranslation',
  {
    blogId: blogReference(),
    language: text('language').notNull(),
    stage: text('stage').$type<'draft' | 'published'>().notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    lines: jsonb('lines').$type<string[]>().notNull(),
    sourceHash: text('sourceHash').notNull(),
    revision: uuid('revision').notNull(),
    editor: text('editor').notNull(),
    updatedAt: dateTime('updatedAt').notNull(),
  },
  table => [primaryKey({ columns: [table.blogId, table.language, table.stage] })],
)

export const translationJobs = pgTable(
  'BlogTranslationJob',
  {
    id: uuid('id').primaryKey(),
    blogId: blogReference(),
    owner: text('owner').notNull(),
    model: text('model').notNull(),
    version: integer('version').notNull(),
    sourceHash: text('sourceHash').notNull(),
    lines: jsonb('lines').$type<string[]>().notNull(),
    batch: integer('batch').notNull(),
    attempt: uuid('attempt'),
    expires: dateTime('expires'),
    updatedAt: dateTime('updatedAt').notNull(),
  },
  table => [uniqueIndex('translation_job_blog').on(table.blogId)],
)

export const translationAttempts = pgTable(
  'BlogTranslationAttempt',
  {
    id: uuid('id').primaryKey(),
    blogId: blogReference(),
    sourceHash: text('sourceHash').notNull(),
    jobId: uuid('jobId').notNull(),
    owner: text('owner').notNull(),
    model: text('model').notNull(),
    batch: integer('batch').notNull(),
    createdAt: dateTime('createdAt').defaultNow().notNull(),
    status: text('status').notNull(),
    requestId: text('requestId'),
    usage: jsonb('usage').$type<{
      input?: number
      output?: number
      cached?: number
      duration: number
    }>(),
  },
  table => [
    index('translation_owner_date').on(table.owner, table.createdAt),
    index('translation_blog_hash').on(table.blogId, table.sourceHash),
  ],
)

export const blogTags = pgTable(
  'BlogTag',
  {
    id: serial('id').primaryKey(),
    tagName: varchar('tagName', { length: 20 }).notNull(),
  },
  table => [uniqueIndex('BlogTag_tagName_key').on(table.tagName)],
)

export const blogToBlogTag = pgTable(
  '_BlogToBlogTag',
  {
    blogId: integer('A')
      .notNull()
      .references(() => blogs.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    tagId: integer('B')
      .notNull()
      .references(() => blogTags.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  },
  table => [
    primaryKey({ columns: [table.blogId, table.tagId], name: '_BlogToBlogTag_AB_pkey' }),
    index('_BlogToBlogTag_B_index').on(table.tagId),
  ],
)
