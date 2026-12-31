'use client'

import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { subscribeScrollContainer } from '@/lib/utils/common/scroll-container-store'

const subscribePortal = (onStoreChange: () => void) => {
  const frame = requestAnimationFrame(onStoreChange)
  return () => cancelAnimationFrame(frame)
}

const getPortalSnapshot = () => document.querySelector<HTMLElement>('[data-main-scroll-overlay]')
const getServerPortalSnapshot = () => null

function trackScrollBlur(blur: HTMLDivElement | null) {
  if (blur == null) return

  const container = document.querySelector<HTMLElement>('[data-main-scroll-container]')
  if (container == null) return

  const fadeDistance = blur.offsetHeight
  if (fadeDistance === 0) return

  let opacity: number | undefined
  return subscribeScrollContainer(container, ({ clientHeight, scrollHeight, scrollTop }) => {
    const remaining = Math.max(0, scrollHeight - clientHeight - scrollTop)
    const nextOpacity = Math.min(1, remaining / fadeDistance)
    if (nextOpacity === opacity) return

    opacity = nextOpacity
    blur.style.opacity = String(opacity)
  })
}

export function MainScrollBlur() {
  const portal = useSyncExternalStore(subscribePortal, getPortalSnapshot, getServerPortalSnapshot)

  if (portal == null) return null

  return createPortal(
    <div
      ref={trackScrollBlur}
      data-main-scroll-blur
      className="absolute inset-x-0 bottom-0 z-20 h-14 opacity-0 transition-opacity duration-150 ease-out motion-reduce:transition-none"
    />,
    portal,
  )
}
