'use client'

import dynamic from 'next/dynamic'
import { ThemeProvider, useTheme } from 'next-themes'
import { Toaster } from 'sileo'
import { useIsHydrated } from '@/hooks/common/use-is-hydrated'
import { DividerFlower } from '@/ui/components/shared/horizontal-dividing-line'

const Analytics = dynamic(() => import('@vercel/analytics/react').then(m => m.Analytics), {
  ssr: false,
})

const SpeedInsights = dynamic(
  () => import('@vercel/speed-insights/next').then(m => m.SpeedInsights),
  {
    ssr: false,
  },
)

function ThemeAwareToaster() {
  const { resolvedTheme } = useTheme()
  const mounted = useIsHydrated()

  if (!mounted || (resolvedTheme !== 'light' && resolvedTheme !== 'dark')) return null

  return <Toaster position="top-left" theme={resolvedTheme} />
}

export default function GlobalProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
        {children}
        <ThemeAwareToaster />
        <div
          id="theme-switch-flower"
          popover="manual"
          aria-hidden="true"
          className="from-background/40 pointer-events-none fixed inset-0 m-auto size-28 border-0 bg-transparent bg-radial from-20% to-transparent to-70% p-0 sm:size-32"
        >
          <DividerFlower className="absolute inset-0 m-auto size-16 text-black sm:size-20 dark:text-white" />
        </div>
      </ThemeProvider>
      <Analytics mode="production" />
      <SpeedInsights />
    </>
  )
}
