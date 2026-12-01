'use client'

import type { Dispatch, SetStateAction } from 'react'
import { useRef } from 'react'
import { Plus, RotateLeft, Search } from 'reicon-react'
import { useModalActions } from '@/store/use-modal-store'
import { Button } from '@/ui/shadcn/button'
import { Input } from '@/ui/shadcn/input'

function TagSearch({ setQuery }: { setQuery: Dispatch<SetStateAction<string>> }) {
  const { setModalOpen } = useModalActions()
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex w-full shrink-0 gap-2">
      <Input
        className="min-w-0 flex-1"
        placeholder="请输入标签名喵~"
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
        className="cursor-pointer"
        onClick={() => {
          const query = inputRef.current?.value
          if (query?.trim() != null) {
            setQuery(query)
          }
        }}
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
      <Button
        variant="secondary"
        onClick={() => {
          setModalOpen('createTagModal')
        }}
        className="cursor-pointer"
      >
        <Plus aria-hidden />
        新建标签
      </Button>
    </div>
  )
}

export default TagSearch
