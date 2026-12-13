import { BadRequestError } from '@/lib/common/errors/request'
import { processor } from '@/lib/core/markdown/processor'
import { publicArticle } from '@/lib/core/translation/public'
import { withResponse } from '@/lib/infra/http/with-response'
import { getPublicBlogsQuerySchema } from '../schema'

export const GET = withResponse(
  async (request, { params }: { params: Promise<{ slug: string }> }) => {
    const { slug } = await params
    const query = getPublicBlogsQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    )
    if (!slug.trim() || !query.success) throw new BadRequestError('Invalid article request.')
    const record = await publicArticle(slug, query.data.language)
    if (!record?.content) return null
    return { ...record, content: String(await processor.process(record.content)) }
  },
)
