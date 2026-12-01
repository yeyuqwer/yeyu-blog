'use client'

import type { ColumnDef } from '@tanstack/react-table'
import type { WithCountTagDTO } from '@/lib/api/tag/type'
import type { dataTableFeatures } from '@/ui/admin/components/table/data-table-features'
import { ArrowDown, ArrowUp, FileText, MoreH, Text } from 'reicon-react'
import TagItemBadge from '@/ui/components/shared/tag-item-badge'
import { Button } from '@/ui/shadcn/button'
import ActionButtons from './action-buttons'

// * 后序整一个分类排序
export const columns: ColumnDef<typeof dataTableFeatures, WithCountTagDTO>[] = [
  {
    accessorKey: 'tagName',
    header: () => {
      return (
        <span className="flex items-center gap-1">
          <Text aria-hidden className="size-4" />
          标签名
        </span>
      )
    },
    cell: ({ row }) => {
      return <TagItemBadge tag={row.original.tagName} />
    },
  },
  {
    accessorKey: 'count',
    header: ({ column }) => {
      const sorted = column.getIsSorted()

      return (
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          <FileText aria-hidden className="size-4" />
          关联文章数量
          {sorted === 'asc' ? (
            <ArrowUp aria-hidden />
          ) : sorted === 'desc' ? (
            <ArrowDown aria-hidden />
          ) : null}
        </Button>
      )
    },
    cell: ({ row }) => {
      const relatedArticleCount = row.original.count
      return (
        <div className="flex max-w-36 justify-center font-mono text-base">
          {relatedArticleCount}
        </div>
      )
    },
  },
  {
    accessorKey: 'actions',
    header: () => {
      return (
        <span className="flex items-center gap-1">
          <MoreH aria-hidden className="size-4" />
          操作
        </span>
      )
    },
    cell: ({ row }) => {
      const { id, tagName } = row.original

      return <ActionButtons id={id} tagName={tagName} />
    },
  },
]
