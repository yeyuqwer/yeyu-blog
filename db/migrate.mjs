import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { normalizeConnectionString } from './connection.js'

async function migrate() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required for production migrations')

  const directory = new URL('../drizzle/', import.meta.url)
  const files = (await readdir(directory)).filter(name => name.endsWith('.sql')).sort()
  const migrations = await Promise.all(
    files.map(async name => {
      if (!/^\d{4}_[\w-]+\.sql$/.test(name)) throw new Error(`Invalid migration name: ${name}`)
      const query = await readFile(new URL(name, directory), 'utf8')
      const hash = createHash('sha256').update(query).digest('hex')
      return { name, query, hash }
    }),
  )

  const db = drizzle(normalizeConnectionString(connectionString))
  try {
    await db.transaction(async tx => {
      await tx.execute(sql`SET LOCAL lock_timeout = '30s'`)
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('yeyu-blog:migrations'))`)
      await tx.execute(sql`
        CREATE TABLE IF NOT EXISTS "BlogMigration" (
          name text PRIMARY KEY, hash text NOT NULL, "appliedAt" timestamptz NOT NULL DEFAULT now()
        )
      `)
      const { rows } = await tx.execute(sql`SELECT name, hash FROM "BlogMigration"`)
      const applied = new Map(rows.map(row => [row.name, row.hash]))
      for (const { name, query, hash } of migrations) {
        if (applied.has(name)) {
          if (applied.get(name) !== hash) throw new Error(`Applied migration changed: ${name}`)
          continue
        }
        process.stdout.write(`[db] Applying ${name}\n`)
        await tx.execute(sql.raw(query))
        await tx.execute(sql`INSERT INTO "BlogMigration" (name, hash) VALUES (${name}, ${hash})`)
      }
    })
    process.stdout.write('[db] Migrations complete\n')
  } finally {
    await db.$client.end()
  }
}

if (process.env.VERCEL_ENV === 'production') {
  await migrate()
} else {
  process.stdout.write('[db] Skipping migrations outside Vercel production\n')
}
