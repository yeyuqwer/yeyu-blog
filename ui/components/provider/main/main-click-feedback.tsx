'use client'

import { useEffect } from 'react'
import { playTick } from '@/lib/core/sound/bencho-sounds'

const clickFeedbackSelector = [
  'button',
  'a[href]',
  'input[type="button"]',
  'input[type="submit"]',
  'input[type="reset"]',
  '[role="button"]',
  '[role="link"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
].join(',')

export function MainClickFeedback() {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return

      const control = event.target.closest(clickFeedbackSelector)
      if (
        control == null ||
        control.matches(':disabled, [disabled], [data-disabled], [data-click-sound="manual"]') ||
        control.closest('[inert], [aria-disabled="true"], [data-sileo-viewport]') != null
      ) {
        return
      }

      playTick()
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [])

  return null
}
