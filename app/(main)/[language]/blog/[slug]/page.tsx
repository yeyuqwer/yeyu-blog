import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { seoMetadata } from '@/config/seo'
import { publicArticle, publishedPaths } from '@/lib/core/translation/public'
import { getRouteLanguage } from '@/lib/i18n/get-route-language'
import { BlogDetail } from '@/ui/(main)/blog/[slug]'

export async function generateStaticParams({ params }: { params: { language: string } }) {
  const paths = await publishedPaths()
  return paths
    .filter(path => params.language === 'zh' || path.hasEnglish)
    .map(({ slug }) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ language: string; slug: string }>
}): Promise<Metadata> {
  const { language: languageParam, slug } = await params
  const language = getRouteLanguage(languageParam)
  const blog = await publicArticle(slug, language)

  if (blog == null) {
    notFound()
  }

  return {
    title: blog.title,
    description: seoMetadata[language].articleDescription(blog.title),
    alternates: {
      canonical: `/${language}/blog/${slug}`,
      languages: {
        zh: `/zh/blog/${slug}`,
        ...(blog.hasEnglish ? { en: `/en/blog/${slug}` } : {}),
      },
    },
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ language: string; slug: string }>
}) {
  const { slug, language } = await params

  return <BlogDetail slug={slug} language={getRouteLanguage(language)} />
}
