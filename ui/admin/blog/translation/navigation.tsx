'use client'

import type { TranslationState } from '@/lib/core/translation/admin'
import { queryOptions, useQueryClient } from '@tanstack/react-query'
import Link, { useLinkStatus } from 'next/link'
import { createPortal } from 'react-dom'
import { apiRequest } from '@/lib/infra/http/ky'
import { buttonVariants } from '@/ui/shadcn/button'
import { TranslationPending } from './skeleton'

export function translationQuery(slug: string) {
  return queryOptions({
    queryKey: ['translation', slug],
    queryFn: () => apiRequest<TranslationState>({ url: 'admin/blog/' + slug + '/translation' }),
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

function NavigationPending() {
  const { pending } = useLinkStatus()
  return pending ? createPortal(<TranslationPending />, document.body) : null
}

export function TranslationLink({ slug, title }: { slug: string; title?: string }) {
  const client = useQueryClient()
  return (
    <Link
      href={`/admin/blog/translate/${slug}`}
      onNavigate={() => {
        client.setQueryData(['translation-start', slug], true)
        void client.prefetchQuery(translationQuery(slug))
      }}
      aria-label={title ? `翻译文章：${title}` : '英文翻译与校对'}
      className={buttonVariants({ variant: 'outline', size: title ? 'sm' : 'default' })}
    >
      {title ? '英译' : '英文翻译与校对'}
      <NavigationPending />
    </Link>
  )
}
