'use client'

import { usePathname, useRouter } from 'next/navigation'
import { createContext, use, useLayoutEffect, useState, useTransition } from 'react'
import { isLanguage, type Language, languageHtmlLang } from '@/lib/i18n/config'
import { messages } from '@/lib/i18n/messages'

const LanguageContext = createContext<
  | {
      language: Language
      isLanguageChanging: boolean
      toggleLanguage: () => void
      unavailable: boolean
      setOriginal: (path: string | null) => void
    }
  | undefined
>(undefined)

function getLocalizedPathname(pathname: string, language: Language) {
  const pathSegments = pathname.split('/')

  pathSegments[1] = language
  return pathSegments.join('/')
}

function requireLanguage(value: string) {
  if (!isLanguage(value)) {
    throw new Error(`Unsupported route language: ${value}`)
  }

  return value
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const language = requireLanguage(pathname.split('/')[1])
  const router = useRouter()
  const [isLanguageChanging, startTransition] = useTransition()
  const [original, setOriginal] = useState<string | null>(null)
  const unavailable = original === pathname

  useLayoutEffect(() => {
    document.documentElement.lang = languageHtmlLang[language]
  }, [language])

  const toggleLanguage = () => {
    if (isLanguageChanging || unavailable) return
    const path = getLocalizedPathname(pathname, language === 'zh' ? 'en' : 'zh')
    const hash = pathname.includes('/blog/') ? '' : window.location.hash
    startTransition(() => router.replace(path + window.location.search + hash, { scroll: false }))
  }
  const value = { language, isLanguageChanging, toggleLanguage, unavailable, setOriginal }

  return <LanguageContext value={value}>{children}</LanguageContext>
}

export function useLanguage() {
  const context = use(LanguageContext)

  if (context === undefined) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }

  return context
}

export function OriginalOnly({ slug }: { slug: string }) {
  const { setOriginal } = useLanguage()
  useLayoutEffect(() => {
    setOriginal('/zh/blog/' + slug)
    return () => setOriginal(null)
  }, [setOriginal, slug])
  return null
}

export function useTranslations() {
  const { language } = useLanguage()

  return messages[language]
}
