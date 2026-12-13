import 'server-only'

import { drizzle } from 'drizzle-orm/node-postgres'
import { serverEnv } from '@/config/env/server-env'
import { normalizeConnectionString } from './connection.js'
import {
  accountRelations,
  blogsRelations,
  blogTagsRelations,
  blogToBlogTagRelations,
  sessionRelations,
  siteCommentsRelations,
  translationRelations,
  userRelations,
  walletAddressRelations,
} from './relations'
import * as schema from './schema'

export const db = drizzle(normalizeConnectionString(serverEnv.DATABASE_URL), {
  schema: {
    ...schema,
    accountRelations,
    blogsRelations,
    blogTagsRelations,
    blogToBlogTagRelations,
    sessionRelations,
    siteCommentsRelations,
    translationRelations,
    userRelations,
    walletAddressRelations,
  },
})
