import { getServerSideSitemap } from 'next-sitemap'
import { serverEnv } from '@/config/env/server-env'
import { publishedPaths } from '@/lib/core/translation/public'

export async function GET() {
  const paths = await publishedPaths()
  return getServerSideSitemap(
    paths.flatMap(({ slug, hasEnglish }) =>
      (hasEnglish ? ['zh', 'en'] : ['zh']).map(language => ({
        loc: `${serverEnv.SITE_URL}/${language}/blog/${encodeURIComponent(slug)}`,
      })),
    ),
  )
}
