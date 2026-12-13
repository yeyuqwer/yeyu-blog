import 'server-only'

import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { BadRequestError } from '@/lib/common/errors/request'
import { processor } from '@/lib/core/markdown/processor'
import { extractHeadings } from '@/ui/(main)/blog/article-display-page/utils/extract-headings'

const parser = unified().use(remarkParse).use(remarkGfm)
type Node = {
  type: string
  value?: string
  depth?: number
  url?: string
  identifier?: string
  alt?: string | null
  children?: Node[]
  position?: { start: { offset?: number; line: number }; end: { offset?: number } }
}

function bounds(node: Node) {
  const start = node.position?.start.offset
  const end = node.position?.end.offset
  if (start == null || end == null) throw new BadRequestError('无法定位 Markdown 内容')
  return { start, end }
}

function signature(node: Node): unknown {
  const isLink = node.type === 'link' || node.type === 'linkReference'
  const hasLabel =
    isLink && node.children?.some(child => child.type !== 'text' || child.value?.trim())
  return [
    node.type,
    node.depth,
    node.url,
    node.identifier,
    node.value,
    hasLabel,
    node.children?.filter(child => child.type !== 'text').map(signature),
  ]
}

function escapeText(value: string) {
  return value.replace(/[\\`*_{}[\]()<>#+.!|~&$-]/g, '\\$&')
}

export function prepareArticle(title: string, content: string) {
  const root = parser.parse(content)
  const first = root.children[0]
  // Older posts can store their title exclusively in Blog.title.
  const hasTitle = first?.type === 'heading' && first.depth === 1
  const body = hasTitle ? root.children.slice(1) : root.children

  const rows: {
    id: string
    text: string
    line: number
    start: number
    end: number
    depth?: number
    parts: string[]
  }[] = []
  const code: { before: number; text: string; inline?: boolean }[] = []
  function add(
    text: string,
    start: number,
    end: number,
    line: number,
    parts: string[],
    depth?: number,
  ) {
    if (!text.trim()) return
    rows.push({ id: 'r' + rows.length, text, start, end, line, parts, depth })
  }
  if (hasTitle) {
    const { start, end } = bounds(first)
    const heading = content.slice(start, end).split(/\r?\n/, 1)[0]
    if (heading.replace(/^#\s+/, '').trim() !== title.trim()) {
      throw new BadRequestError('请将正文开头的一级标题与文章标题保持一致')
    }
    add(title, start, end, 1, [])
  } else {
    add(title, 0, 0, 1, [])
  }
  function visit(node: Node) {
    const { start, end } = bounds(node)
    const line = node.position!.start.line
    if (node.type === 'code' && node.value != null) {
      code.push({ before: rows.length, text: node.value })
      return
    }
    if (!['paragraph', 'tableCell', 'heading'].includes(node.type)) {
      node.children?.forEach(visit)
      return
    }
    // Keep syntax, destinations and code in the original document. Expose only text spans.
    const spans: { start: number; end: number; text: string }[] = []
    function collect(child: Node) {
      const range = bounds(child)
      const raw = content.slice(range.start, range.end)
      if (child.type === 'text' && child.value?.trim()) {
        spans.push({ ...range, text: child.value })
      } else if (child.type === 'image' || child.type === 'imageReference') {
        const match = /^!\[((?:\\.|[^\]\\])+)\]/.exec(raw)
        if (match && child.alt && !child.identifier) {
          spans.push({
            start: range.start + 2,
            end: range.start + 2 + match[1].length,
            text: child.alt,
          })
        }
      } else if (
        !(child.type === 'link' && !raw.startsWith('[')) &&
        !(child.type === 'linkReference' && !raw.includes(']['))
      ) {
        child.children?.forEach(collect)
      }
    }
    collect(node)
    if (!spans.length) {
      if (
        node.type === 'paragraph' &&
        node.children?.some(
          child => child.type === 'inlineCode' || child.type === 'image' || child.type === 'link',
        )
      ) {
        code.push({ before: rows.length, text: content.slice(start, end), inline: true })
      }
      return
    }
    // Keep leading and trailing protected inlines visible in the paired row too.
    if (node.type === 'paragraph' && spans[0].start > start) {
      spans.unshift({ start, end: start, text: '' })
    }
    if (node.type === 'paragraph' && spans[spans.length - 1].end < end) {
      spans.push({ start: end, end, text: '' })
    }
    const parts: string[] = []
    const text = spans
      .map((span, i) => {
        if (!i) return span.text
        parts.push(content.slice(spans[i - 1].end, span.start))
        return '⟦' + i + '⟧' + span.text
      })
      .join('')
    add(text, spans[0].start, spans[spans.length - 1].end, line, parts, node.depth)
  }
  body.forEach(visit)

  const batches: (typeof rows)[] = []
  let size = 0
  for (const row of rows) {
    if (row.text.length > 3000)
      throw new BadRequestError('第 ' + row.line + ' 行过长，请先拆分段落')
    if (
      !batches.length ||
      size + row.text.length > 1200 ||
      batches[batches.length - 1].length >= 40
    ) {
      batches.push([])
      size = 0
    }
    batches[batches.length - 1].push(row)
    size += row.text.length
  }

  function validate(index: number, text: string) {
    const row = rows[index]
    const marks = Array.from(text.matchAll(/⟦(\d+)⟧/g))
    if (
      !text.trim() ||
      /[\r\n\0]/.test(text) ||
      marks.length !== row.parts.length ||
      marks.some((match, i) => match[1] !== String(i + 1)) ||
      !text.replace(/⟦\d+⟧/g, '').trim() ||
      /[⟦⟧]/.test(text.replace(/⟦\d+⟧/g, ''))
    ) {
      throw new BadRequestError('请检查第 ' + (index + 1) + ' 段译文和格式标记')
    }
  }

  async function assemble(lines: string[]) {
    if (lines.length !== rows.length) throw new BadRequestError('译文段落数不匹配')
    let document = content
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      validate(i, lines[i])
      let value = escapeText(lines[i].trim()).replace(
        /⟦(\d+)⟧/g,
        (_, n) => row.parts[Number(n) - 1],
      )
      if (i === 0) value = '# ' + value + (hasTitle ? '' : '\n\n')
      document = document.slice(0, row.start) + value + document.slice(row.end)
    }
    const translated = parser.parse(document)
    const translatedBody = translated.children.slice(1)
    for (const [index, original] of body.entries()) {
      const target = translatedBody[index]
      if (!target || JSON.stringify(signature(original)) !== JSON.stringify(signature(target))) {
        throw new BadRequestError(
          `原文第 ${original.position!.start.line} 行所在段落的 Markdown 结构已改变，请检查行内格式和链接`,
        )
      }
    }
    if (translatedBody.length > body.length) {
      throw new BadRequestError('译文中出现了额外的 Markdown 内容块，请检查段落格式')
    }
    const headings = async (markdown: string) =>
      extractHeadings(String(await processor.process(markdown)))
    const [source, target] = await Promise.all([headings(content), headings(document)])
    const headingOffset = hasTitle ? 0 : 1
    const anchors = new Map(source.map((h, i) => [h.id, target[i + headingOffset]?.id]))
    const edits: { start: number; end: number; value: string }[] = []
    function fix(node: Node) {
      if (
        (node.type === 'link' || node.type === 'definition') &&
        node.url?.startsWith('#') &&
        node.url.length > 1
      ) {
        const id = anchors.get(decodeURIComponent(node.url.slice(1)))
        if (!id) throw new BadRequestError('无法匹配文内链接 ' + node.url)
        const { start, end } = bounds(node)
        const offset = document.slice(start, end).lastIndexOf(node.url)
        if (offset < 0) throw new BadRequestError('无法定位文内链接')
        edits.push({
          start: start + offset,
          end: start + offset + node.url.length,
          value: '#' + id,
        })
      }
      node.children?.forEach(fix)
    }
    fix(translated)
    for (const edit of edits.sort((a, b) => b.start - a.start)) {
      document = document.slice(0, edit.start) + edit.value + document.slice(edit.end)
    }
    return { title: lines[0].trim(), content: document }
  }

  // Only pre-paragraph drafts used one entry per sentence. Never mix their indices with new jobs.
  function draftParagraphs(lines: string[]) {
    if (lines.length === rows.length) return lines
    const grouped = legacyParagraphs(lines)
    if (!grouped) throw new BadRequestError('旧译文与原文段落不匹配')
    return grouped
  }

  function legacyParagraphs(lines: string[]) {
    const legacy = new Intl.Segmenter('zh', { granularity: 'sentence' })
    let cursor = 0
    const paragraphs = rows.map((row, index) => {
      const raw = content.slice(row.start, row.end)
      const count =
        index && !row.parts.length && raw === row.text && !raw.includes('\n')
          ? Array.from(legacy.segment(raw)).filter(item => item.segment.trim()).length
          : 1
      const start = cursor
      cursor += count
      return lines.slice(start, cursor).join(' ')
    })
    return cursor === lines.length ? paragraphs : null
  }

  return { rows, code, batches, validate, assemble, draftParagraphs, legacyParagraphs }
}
