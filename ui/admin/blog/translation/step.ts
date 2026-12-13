export async function readStep(
  url: string,
  id: string,
  batch: number,
  signal: AbortSignal,
  update: (id: string, text: string) => void,
): Promise<string[]> {
  const response = await fetch('/api/' + url + '/step', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, batch }),
  })
  if (!response.ok) throw new Error((await response.json()).message)
  if (!response.body) throw new Error('翻译流不可用')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let tail = ''
  let sequence = 0
  while (!signal.aborted) {
    const chunk = await reader.read()
    if (chunk.done) break
    const events = (tail + chunk.value).split('\n')
    tail = events.pop()!
    for (const line of events) {
      const event = JSON.parse(line)
      if (event.job !== id || event.batch !== batch || event.sequence <= sequence) continue
      sequence = event.sequence
      if (event.type === 'paragraph') update(event.id, event.text)
      if (event.type === 'batchCommitted') return event.lines
      if (event.type === 'error') throw new Error(event.message)
    }
  }
  throw new Error('翻译中断，请确认进度后继续')
}
