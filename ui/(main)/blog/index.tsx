import type { Language } from '@/lib/i18n/config'
import { publicList } from '@/lib/core/translation/public'
import { ArticleList } from './article-list'

export default async function BlogListPage({ language }: { language: Language }) {
  return <ArticleList items={await publicList(language)} />
}
