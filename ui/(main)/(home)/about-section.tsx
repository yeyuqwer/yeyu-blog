'use client'

import { useTranslations } from '@/ui/components/provider/main/language-provider'
import { LanguageText } from '@/ui/components/shared/language-text'
import { HomeTextMotion } from './home-motion'

export default function AboutSection() {
  const translations = useTranslations()

  return (
    <div className="space-y-3 text-[16px] leading-8 sm:space-y-4">
      {translations.home.about.map((section, index) => (
        <HomeTextMotion key={section.id} delay={140 + index * 40}>
          {section.paragraphs.map((paragraph, paragraphIndex) => (
            <p key={paragraphIndex}>
              <LanguageText delay={index * 30 + paragraphIndex * 15}>{paragraph}</LanguageText>
            </p>
          ))}
        </HomeTextMotion>
      ))}
    </div>
  )
}
