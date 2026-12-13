import '@/lib/core/markdown/styles/index.css'
import TranslationEditor from '@/ui/admin/blog/translation'

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <TranslationEditor key={slug} slug={slug} />
}
