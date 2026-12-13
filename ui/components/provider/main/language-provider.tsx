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
      setOriginal: (article: { pathname: string; language: Language } | null) => void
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
  const routeLanguage = requireLanguage(pathname.split('/')[1])
  const router = useRouter()
  const [isLanguageChanging, startTransition] = useTransition()
  const [original, setOriginal] = useState<{ pathname: string; language: Language } | null>(null)
  const language = original?.pathname === pathname ? original.language : routeLanguage

  useLayoutEffect(() => {
    document.documentElement.lang = languageHtmlLang[language]
  }, [language])

  const toggleLanguage = () => {
    if (isLanguageChanging) return
    const nextLanguage = language === 'zh' ? 'en' : 'zh'
    if (original?.pathname === pathname) {
      const url = new URL(window.location.href)
      if (nextLanguage === 'en') url.searchParams.set('ui', 'en')
      else url.searchParams.delete('ui')
      window.history.replaceState(null, '', url)
      setOriginal({ pathname, language: nextLanguage })
      return
    }
    const path = getLocalizedPathname(pathname, nextLanguage)
    const hash = pathname.includes('/blog/') ? '' : window.location.hash
    startTransition(() => router.replace(path + window.location.search + hash, { scroll: false }))
  }
  const value = { language, isLanguageChanging, toggleLanguage, setOriginal }

  return <LanguageContext value={value}>{children}</LanguageContext>
}

export function useLanguage() {
  const context = use(LanguageContext)

  if (context === undefined) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }

  return context
}

export function OriginalOnly() {
  const pathname = usePathname()
  const { setOriginal } = useLanguage()
  useLayoutEffect(() => {
    const syncLanguage = () => {
      const english = new URLSearchParams(window.location.search).get('ui') === 'en'
      setOriginal({ pathname, language: english ? 'en' : 'zh' })
    }
    syncLanguage()
    window.addEventListener('popstate', syncLanguage)
    return () => {
      window.removeEventListener('popstate', syncLanguage)
      setOriginal(null)
    }
  }, [setOriginal, pathname])
  return null
}

export function useTranslations() {
  const { language } = useLanguage()

  return messages[language]
}
