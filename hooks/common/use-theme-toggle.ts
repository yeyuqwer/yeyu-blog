'use client'

import { useTheme } from 'next-themes'

const curtainId = 'theme-switch-curtain'

async function fadeThemeCurtain(nextTheme: 'light' | 'dark', applyTheme: () => void) {
  const curtain = document.createElement('div')
  curtain.id = curtainId
  curtain.popover = 'manual'
  curtain.inert = true
  curtain.className =
    'pointer-events-none fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 p-0'
  curtain.classList.add(nextTheme === 'dark' ? 'bg-zinc-900' : 'bg-zinc-50')
  document.body.append(curtain)

  try {
    curtain.showPopover()
    await curtain.animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-in' }).finished
    applyTheme()
    await curtain.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease-out' }).finished
  } finally {
    curtain.remove()
  }
}

export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  async function toggleTheme() {
    if (!resolvedTheme || document.getElementById(curtainId)) return

    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(nextTheme)
      return
    }

    return fadeThemeCurtain(nextTheme, () => setTheme(nextTheme))
  }

  return { resolvedTheme, toggleTheme }
}
