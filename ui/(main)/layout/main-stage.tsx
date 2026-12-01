'use client'

import dynamic from 'next/dynamic'
import { startTransition, useEffect, useState, useSyncExternalStore } from 'react'
import { useIsBackgroundOnly } from '@/store/use-sky-background-store'
import './background/background.css'

const Background = dynamic(() => import('./background').then(module => module.Background), {
  ssr: false,
})

const DraggableFloatingMenu = dynamic(
  () => import('./draggable-floating-menu').then(module => module.DraggableFloatingMenu),
  { ssr: false },
)

function subscribeToPageLoad(onLoad: () => void) {
  window.addEventListener('load', onLoad, { once: true })
  return () => window.removeEventListener('load', onLoad)
}

const isPageLoaded = () => document.readyState === 'complete'
const getServerPageLoaded = () => false

export function MainStage({ children }: { children: React.ReactNode }) {
  const isBackgroundOnly = useIsBackgroundOnly()
  const hasLoaded = useSyncExternalStore(subscribeToPageLoad, isPageLoaded, getServerPageLoaded)
  const [areEffectsReady, setAreEffectsReady] = useState(false)
  const [isBackgroundReady, setIsBackgroundReady] = useState(false)

  useEffect(() => {
    if (!hasLoaded) return

    // CSS entrance animations can paint before background code is downloaded.
    const timeoutId = window.setTimeout(() => {
      startTransition(() => setIsBackgroundReady(true))
    }, 1_000)
    return () => window.clearTimeout(timeoutId)
  }, [hasLoaded])

  useEffect(() => {
    // Let the page paint before downloading and mounting decorative effects.
    let frameId = requestAnimationFrame(() => {
      frameId = requestAnimationFrame(() => {
        startTransition(() => setAreEffectsReady(true))
      })
    })

    return () => cancelAnimationFrame(frameId)
  }, [])

  return (
    <div
      data-background-only={isBackgroundOnly ? '' : undefined}
      className="site-main-stage relative isolate flex h-dvh max-w-screen overflow-hidden p-3 text-black transition-colors duration-300 ease-out sm:p-5 dark:text-white"
    >
      {children}
      {isBackgroundReady && <Background />}
      {areEffectsReady && <DraggableFloatingMenu />}
    </div>
  )
}
