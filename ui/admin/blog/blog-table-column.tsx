'use client'

import type { ColumnDef } from '@tanstack/react-table'
import type { BlogListItem } from '@/lib/api/blog/type'
import type { dataTableFeatures } from '@/ui/admin/components/table/data-table-features'
import { ArrowDown, ArrowUp, CalendarDays, Eye, MoreH, Tag, Text } from 'reicon-react'
import { prettyDateTime } from '@/lib/utils/common/time'
import TagItemBadge from '@/ui/components/shared/tag-item-badge'
import { Button } from '@/ui/shadcn/button'
import ActionButtons from './action-buttons'
import PublishToggleSwitch from './publish-toggle-switch'

export const columns: ColumnDef<typeof dataTableFeatures, BlogListItem>[] = [
  {
    accessorKey: 'title',
    cell: ({ row }) => (
      <div>
        <div>{row.original.title}</div>
        <div className="text-muted-foreground mt-1 text-xs">{row.original.translationStatus}</div>
      </div>
    ),
    header: () => {
      return (
        <span className="flex items-center gap-1">
          <Text aria-hidden className="size-4" />
          标题
        </span>
      )
    },
  },
  {
    accessorKey: 'tags',
    header: () => {
      return (
        <span className="flex items-center gap-1">
          <Tag aria-hidden className="size-4" />
          标签
        </span>
      )
    },
    cell: ({ row }) => {
      const tags = row.original.tags

      return (
        <div className="flex max-w-[min(22rem,32vw)] flex-wrap gap-1 overflow-hidden">
          {tags.map(tag => (
            <span
              className="inline-block max-w-36 min-w-0 truncate align-bottom"
              title={tag.tagName}
              key={tag.id}
            >
              <TagItemBadge tag={tag.tagName} />
            </span>
          ))}
        </div>
      )
    },
  },
  {
    accessorKey: 'isPublished',
    header: () => {
      return (
        <span className="flex items-center gap-1">
          <Eye aria-hidden className="size-4" />
          是否发布
        </span>
      )
    },
    cell: ({ row }) => {
      const blog = row.original

      return <PublishToggleSwitch blogId={blog.id} isPublished={blog.isPublished} key={blog.id} />
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => {
      const sorted = column.getIsSorted()

      return (
        <Button
          variant="ghost"
          size="sm"
          className="cursor-pointer"
          onClick={() => {
            column.toggleSorting(column.getIsSorted() === 'asc')
          }}
        >
          <CalendarDays aria-hidden className="size-4" />
          创建时间
          {sorted === 'asc' ? (
            <ArrowUp aria-hidden />
          ) : sorted === 'desc' ? (
            <ArrowDown aria-hidden />
          ) : null}
        </Button>
      )
    },
    cell: ({ row }) => {
      const prettyTime = prettyDateTime(new Date(row.original.createdAt))
      return <time>{prettyTime}</time>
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
      const { id, slug, title } = row.original

      return <ActionButtons blogId={id} slug={slug} title={title} />
    },
  },
]
