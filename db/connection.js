/** @param {string} connectionString */
export function normalizeConnectionString(connectionString) {
  const url = new URL(connectionString)
  const sslmode = url.searchParams.get('sslmode')?.toLowerCase()

  if (sslmode === 'prefer' || sslmode === 'require' || sslmode === 'verify-ca') {
    url.searchParams.set('sslmode', 'verify-full')
    return url.toString()
  }

  return connectionString
}
