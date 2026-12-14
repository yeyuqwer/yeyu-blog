'use client'

import { useTheme } from 'next-themes'
import { flushSync } from 'react-dom'

export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  async function toggleTheme() {
    const root = document.documentElement
    if (!resolvedTheme || root.hasAttribute('data-theme-switching')) return

    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(nextTheme)
      return
    }

    const flower = document.getElementById('theme-switch-flower')
    if (
      !flower ||
      typeof flower.showPopover !== 'function' ||
      typeof flower.hidePopover !== 'function' ||
      typeof flower.getAnimations !== 'function' ||
      typeof document.startViewTransition !== 'function'
    ) {
      setTheme(nextTheme)
      return
    }

    root.setAttribute('data-theme-switching', '')
    try {
      flower.showPopover()
      const drawing = flower.getAnimations({ subtree: true })
      await Promise.all(drawing.map(animation => animation.finished))

      const transition = document.startViewTransition(() => {
        flower.hidePopover()
        flushSync(() => setTheme(nextTheme))
      })
      await transition.finished
    } finally {
      if (flower.matches(':popover-open')) flower.hidePopover()
      root.removeAttribute('data-theme-switching')
    }
  }

  return { resolvedTheme, toggleTheme }
}
