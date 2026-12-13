'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

const subscribePortal = (onStoreChange: () => void) => {
  const frame = requestAnimationFrame(onStoreChange)
  return () => cancelAnimationFrame(frame)
}

const getPortalSnapshot = () => document.querySelector<HTMLElement>('[data-main-scroll-overlay]')
const getServerPortalSnapshot = () => null

export function MainScrollBlur() {
  const [hasContentBelow, setHasContentBelow] = useState(false)
  const portal = useSyncExternalStore(subscribePortal, getPortalSnapshot, getServerPortalSnapshot)

  useEffect(() => {
    const scrollContainer = document.querySelector<HTMLElement>('[data-main-scroll-container]')
    const scrollEnd = scrollContainer?.querySelector('[data-main-scroll-end]')

    if (scrollContainer == null || scrollEnd == null) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry != null) setHasContentBelow(!entry.isIntersecting)
      },
      { root: scrollContainer },
    )
    observer.observe(scrollEnd)

    return () => observer.disconnect()
  }, [])

  if (portal == null) return null

  return createPortal(
    <div
      data-main-scroll-blur={hasContentBelow}
      className="absolute inset-x-0 bottom-0 z-20 h-(--scroll-blur-height)"
    >
      <div className="h-full backdrop-blur-[0.5px]" />
      <div className="h-[86%] backdrop-blur-[0.8px]" />
      <div className="h-[72%] backdrop-blur-[1.1px]" />
      <div className="h-[58%] backdrop-blur-[1.4px]" />
      <div className="h-[44%] backdrop-blur-[1.7px]" />
    </div>,
    portal,
  )
}
