import { BadRequestError } from '@/lib/common/errors/request'
import { publicList } from '@/lib/core/translation/public'
import { withResponse } from '@/lib/infra/http/with-response'
import { getPublicBlogsQuerySchema } from './schema'

export const GET = withResponse(async request => {
  const query = getPublicBlogsQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  )
  if (!query.success) throw new BadRequestError('Invalid query parameters.')
  return publicList(query.data.language, query.data.q)
})
