import { Edit2, Trash2 } from 'reicon-react'
import { useModalActions } from '@/store/use-modal-store'
import { Button } from '@/ui/shadcn/button'

export default function ActionButtons({ id, tagName }: { id: number; tagName: string }) {
  const { setModalOpen } = useModalActions()

  return (
    <section className="flex items-center gap-1">
      <Button
        variant="outline"
        aria-label={`编辑标签：${tagName}`}
        className="size-8 cursor-pointer"
        onClick={() =>
          setModalOpen('editTagModal', {
            id,
            tagName,
          })
        }
      >
        <Edit2 aria-hidden className="size-4" />
      </Button>

      <Button
        variant="outline"
        aria-label={`删除标签：${tagName}`}
        className="size-8 text-red-600"
        onClick={() => {
          setModalOpen('deleteTagModal', {
            id,
            tagName,
          })
        }}
      >
        <Trash2 aria-hidden />
      </Button>
    </section>
  )
}
