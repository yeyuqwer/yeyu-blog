import { useEffect, useRef, useState } from 'react'
import { subscribeScrollContainer } from '@/lib/utils/common/scroll-container-store'

const defaultHideDistance = 32
const defaultShowDistance = 12
const defaultTopShowOffset = 24

export const useScrollVisibility = (
  options: { hideDistance?: number; showDistance?: number; topShowOffset?: number } = {},
) => {
  const {
    hideDistance = defaultHideDistance,
    showDistance = defaultShowDistance,
    topShowOffset = defaultTopShowOffset,
  } = options
  const [isVisible, setIsVisible] = useState(true)
  const visibleRef = useRef(true)

  useEffect(() => {
    const scrollTarget = document.querySelector<HTMLElement>('[data-main-scroll-container]')

    if (scrollTarget === null) return

    let anchor = 0
    let layoutVersion = -1

    return subscribeScrollContainer(scrollTarget, snapshot => {
      const { clientHeight, scrollHeight, scrollTop } = snapshot
      const position = Math.min(scrollTop, scrollHeight - clientHeight)

      if (layoutVersion !== snapshot.layoutVersion) {
        layoutVersion = snapshot.layoutVersion
        anchor = position
      }

      if (position <= topShowOffset) {
        anchor = position
        if (visibleRef.current) return
      } else if (visibleRef.current) {
        anchor = Math.min(anchor, position)
        if (position - anchor < hideDistance) return
      } else {
        anchor = Math.max(anchor, position)
        if (anchor - position < showDistance) return
      }

      anchor = position
      visibleRef.current = !visibleRef.current
      setIsVisible(visibleRef.current)
    })
  }, [hideDistance, showDistance, topShowOffset])

  return isVisible
}
