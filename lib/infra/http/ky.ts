import type { Options } from 'ky'
import ky, { HTTPError, TimeoutError as KyTimeoutError } from 'ky'
import { ApiRequestError, HttpRequestError, TimeoutError } from '@/lib/common/errors/request'

export type HttpRequestParams = Options & {
  url?: string
}

async function httpRequest<T = unknown>(params: HttpRequestParams): Promise<T> {
  try {
    const { url, ...rest } = params
    const response = await ky(url ?? '', { retry: 0, timeout: 30_000, ...rest })
    return response.json()
  } catch (error) {
    if (error instanceof KyTimeoutError) {
      throw new TimeoutError(undefined, { cause: error })
    }
    let status: number | undefined
    let json: unknown
    if (error instanceof HTTPError) {
      status = error.response.status
      json = error.data
    }
    if (error instanceof Error) {
      throw new HttpRequestError(undefined, { data: { status, json }, cause: error })
    }
    throw error
  }
}

export async function apiRequest<T = unknown>(params: HttpRequestParams): Promise<T> {
  try {
    return await httpRequest<T>({ prefix: '/api', ...params })
  } catch (error) {
    if (error instanceof HttpRequestError) {
      const json = error.json
      if (
        error.status != null &&
        json != null &&
        typeof json === 'object' &&
        'name' in json &&
        typeof json.name === 'string' &&
        'message' in json &&
        typeof json.message === 'string' &&
        'data' in json
      ) {
        throw new ApiRequestError(json.message, {
          data: {
            status: error.status,
            responseErrorName: json.name,
            responseErrorData: json.data,
          },
          cause: error,
        })
      }
    }
    throw error
  }
}
