'use client'

import type { ComponentProps, FC } from 'react'
import { useEffect, useReducer, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CopyButton } from '@/ui/shadcn/copy-button'

type CopyTarget = {
  content: string
  element: HTMLElement
  id: string
}

type CopyTargetState = {
  signature: string
  targets: CopyTarget[]
}

type CopyTargetAction =
  { type: 'clear' } | { type: 'sync'; signature: string; targets: CopyTarget[] }

const initialCopyTargetState: CopyTargetState = {
  signature: '',
  targets: [],
}

function copyTargetReducer(state: CopyTargetState, action: CopyTargetAction): CopyTargetState {
  switch (action.type) {
    case 'clear':
      return initialCopyTargetState
    case 'sync':
      return action.signature === state.signature
        ? state
        : {
            signature: action.signature,
            targets: action.targets,
          }
  }
}

export const MarkdownCodeBlockEnhancer: FC<
  ComponentProps<'div'> & {
    rootSelector: string
  }
> = ({ rootSelector }) => {
  const [copyTargetState, dispatch] = useReducer(copyTargetReducer, initialCopyTargetState)
  const nextCopyRootIdRef = useRef(0)

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(rootSelector)
    if (root == null) {
      dispatch({ type: 'clear' })
      return
    }

    const scrollToHeading = (anchor: HTMLAnchorElement) => {
      const href = anchor.getAttribute('href') ?? ''
      if (!href.startsWith('#') || href.length <= 1) return

      const headingId = decodeURIComponent(href.slice(1))
      const heading = document.getElementById(headingId)
      if (heading == null) return

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      heading.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })

      window.history.pushState(null, '', `#${headingId}`)
    }

    const syncCopyTargets = () => {
      const nextTargets = Array.from(
        root.querySelectorAll<HTMLElement>('[data-code-copy-root="true"]'),
      ).map(element => {
        if (element.dataset.codeCopyRootId == null) {
          element.dataset.codeCopyRootId = String(nextCopyRootIdRef.current++)
        }

        const content =
          element.closest('.md-code-block')?.querySelector<HTMLElement>('pre code')?.textContent ??
          ''

        return {
          content,
          element,
          id: element.dataset.codeCopyRootId,
        }
      })

      const nextSignature = nextTargets
        .map(target => `${target.id}:${target.content}`)
        .join('\u0000')

      dispatch({ type: 'sync', signature: nextSignature, targets: nextTargets })
    }

    const handleRootClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return

      const headingAnchor = target.closest<HTMLAnchorElement>('a.md-heading-anchor[href^="#"]')
      if (
        headingAnchor != null &&
        root.contains(headingAnchor) &&
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault()
        scrollToHeading(headingAnchor)
      }
    }

    syncCopyTargets()

    const observer = new MutationObserver(() => {
      syncCopyTargets()
    })

    observer.observe(root, {
      childList: true,
      subtree: true,
    })

    root.addEventListener('click', handleRootClick)

    return () => {
      observer.disconnect()
      root.removeEventListener('click', handleRootClick)
      dispatch({ type: 'clear' })
    }
  }, [rootSelector])

  return (
    <>
      {copyTargetState.targets.map(target =>
        createPortal(
          <CopyButton
            content={target.content}
            variant="code"
            size="sm"
            delay={1800}
            disabled={target.content.length === 0}
            className="md-code-copy"
          />,
          target.element,
          target.id,
        ),
      )}
    </>
  )
}
