import { createHash } from 'node:crypto'

// PostgreSQL text excludes NUL. The migration uses the same byte separator.
export function articleHash(title: string, content: string) {
  return createHash('sha256').update(title).update('\0').update(content).digest('hex')
}
