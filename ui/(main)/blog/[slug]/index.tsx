import type { Language } from '@/lib/i18n/config'
import { notFound } from 'next/navigation'
import { processor } from '@/lib/core/markdown/processor'
import { publicArticle } from '@/lib/core/translation/public'
import ArticleDisplayPage from '@/ui/(main)/blog/article-display-page'
import DeferredCommentCard from '@/ui/(main)/blog/comment-card/deferred-comment-card'
import { OriginalOnly } from '@/ui/components/provider/main/language-provider'
import HorizontalDividingLine from '@/ui/components/shared/horizontal-dividing-line'
import { MainScrollBlur } from '@/ui/components/shared/main-scroll-blur'

export async function BlogDetail({ slug, language }: { slug: string; language: Language }) {
  const record = await publicArticle(slug, language)

  if (record == null) notFound()

  const { content, createdAt, id } = record
  const sanitizedBlogHtml = await processor.process(content)

  return (
    <div className="flex flex-col gap-4">
      {!record.hasEnglish && <OriginalOnly />}
      <ArticleDisplayPage
        language={language}
        createdAt={createdAt}
        sanitizedContent={sanitizedBlogHtml.toString()}
      />
      <HorizontalDividingLine />
      <DeferredCommentCard articleId={id} />
      <MainScrollBlur />
    </div>
  )
}
