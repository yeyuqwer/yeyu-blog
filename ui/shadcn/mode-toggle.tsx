'use client'

import { Moon, Sun } from 'reicon-react'
import { useIsHydrated } from '@/hooks/common/use-is-hydrated'
import { useThemeToggle } from '@/hooks/common/use-theme-toggle'
import { Button } from '@/ui/shadcn/button'

export function ModeToggle() {
  const { resolvedTheme, toggleTheme } = useThemeToggle()
  const mounted = useIsHydrated()
  const currentTheme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

  return (
    <Button
      onClick={toggleTheme}
      aria-label={currentTheme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
      size="sm"
      className="cursor-pointer"
    >
      {currentTheme === 'light' ? <Moon aria-hidden /> : <Sun aria-hidden />}
    </Button>
  )
}
