import { z } from 'zod'

export const getPublicBlogsQuerySchema = z.object({
  language: z.enum(['zh', 'en']).default('zh'),
  q: z.string().trim().optional(),
})
