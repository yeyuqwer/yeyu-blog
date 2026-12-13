import Link from 'next/link'
import { Edit2, Eye, Trash2 } from 'reicon-react'
import { cn } from '@/lib/utils/common/shadcn'
import { useModalActions } from '@/store/use-modal-store'
import { Button, buttonVariants } from '@/ui/shadcn/button'
import { TranslationLink } from './translation/navigation'

export default function ActionButtons({
  blogId,
  slug,
  title,
}: {
  blogId: number
  slug: string
  title: string
}) {
  const { setModalOpen } = useModalActions()

  return (
    <section className="flex items-center gap-1">
      <Link
        href={`/zh/blog/${slug}`}
        aria-label={`预览文章：${title}`}
        className={cn(buttonVariants({ variant: 'outline', className: 'size-8' }))}
        target="_blank"
      >
        <Eye aria-hidden className="size-4" />
      </Link>

      <Link
        href={`blog/edit/${slug}`}
        aria-label={`编辑文章：${title}`}
        className={cn(buttonVariants({ variant: 'outline', className: 'size-8' }))}
      >
        <Edit2 aria-hidden className="size-4" />
      </Link>

      <TranslationLink slug={slug} title={title} />

      <Button
        variant="outline"
        aria-label={`删除文章：${title}`}
        className="size-8 text-red-600"
        onClick={() =>
          setModalOpen('deleteArticleModal', {
            id: blogId,
            title,
          })
        }
      >
        <Trash2 aria-hidden className="size-4" />
      </Button>
    </section>
  )
}
