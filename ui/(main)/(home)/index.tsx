import AboutSection from './about-section'
import HomeFooter from './home-footer'
import ProfileSection from './profile-section'

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-[550px] flex-1 flex-col px-4 font-serif md:px-0">
      <section className="flex flex-1 flex-col justify-center gap-[clamp(1rem,3dvh,2rem)] py-4">
        <ProfileSection />
        <AboutSection />
      </section>

      <HomeFooter />
    </div>
  )
}
