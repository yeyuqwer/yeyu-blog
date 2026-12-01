'use client'

import { Moon, Sun } from 'reicon-react'
import { useTheme } from 'next-themes'
import { useIsHydrated } from '@/hooks/common/use-is-hydrated'
import { Button } from '@/ui/shadcn/button'

export function ModeToggle() {
  const { setTheme, resolvedTheme } = useTheme()
  const mounted = useIsHydrated()
  const currentTheme = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

  return (
    <Button
      onClick={() => setTheme(currentTheme === 'light' ? 'dark' : 'light')}
      aria-label={currentTheme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
      size="sm"
      className="cursor-pointer"
    >
      {currentTheme === 'light' ? <Moon aria-hidden /> : <Sun aria-hidden />}
    </Button>
  )
}
