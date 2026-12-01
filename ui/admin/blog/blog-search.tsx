'use client'

import type { Dispatch, SetStateAction } from 'react'
import Link from 'next/link'
import { useRef } from 'react'
import { Plus, RotateLeft, Search } from 'reicon-react'
import { cn } from '@/lib/utils/common/shadcn'
import { Button, buttonVariants } from '@/ui/shadcn/button'
import { Input } from '@/ui/shadcn/input'

function BlogSearch({ setQuery }: { setQuery: Dispatch<SetStateAction<string>> }) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <section className="flex w-full shrink-0 gap-2">
      <Input
        placeholder="请输入标题喵~"
        className="min-w-0 flex-1"
        ref={inputRef}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            const query = inputRef.current?.value
            if (query?.trim() != null) {
              setQuery(query)
            } else {
              setQuery('')
            }
          }
        }}
      />

      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          const query = inputRef.current?.value
          if (query?.trim() != null) {
            setQuery(query)
          }
        }}
        className="cursor-pointer"
      >
        <Search aria-hidden />
        搜索
      </Button>

      <Button
        variant="secondary"
        className="cursor-pointer"
        onClick={() => {
          if (inputRef.current != null) {
            inputRef.current.value = ''
          }

          setQuery('')
        }}
      >
        <RotateLeft aria-hidden />
        重置
      </Button>

      <Link
        className={cn(buttonVariants({ variant: 'secondary' }), 'cursor-pointer')}
        href="blog/edit"
      >
        <Plus aria-hidden />
        创建博客
      </Link>
    </section>
  )
}

export default BlogSearch
