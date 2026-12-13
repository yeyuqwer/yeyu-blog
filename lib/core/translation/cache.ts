import { revalidatePath } from 'next/cache'
import { languages } from '@/lib/i18n/config'

export function revalidateBlogPaths(...slugs: Array<string | undefined>) {
  revalidatePath('/admin/blog')

  const uniqueSlugs = new Set<string>()

  for (const slug of slugs) {
    const normalizedSlug = slug?.trim()
    if (normalizedSlug != null && normalizedSlug.length > 0) {
      uniqueSlugs.add(normalizedSlug)
    }
  }

  for (const language of languages) {
    revalidatePath(`/${language}/blog`)

    for (const slug of uniqueSlugs) {
      revalidatePath(`/${language}/blog/${encodeURIComponent(slug)}`)
    }
  }
}
