import { Link } from 'react-router-dom'
import { getHeroBackground, getHome, getSlides } from '../api/catalog.js'
import ProductCard from '../components/ProductCard.jsx'
import BannerCarousel from '../components/BannerCarousel.jsx'
import defaultBackground from '../assets/hero-background.svg'
import { STORE } from '../config/store.js'
import useLoad from '../hooks/useLoad.js'

export default function Home() {
  const { data, error } = useLoad(getHome)
  const banner = useLoad(getSlides)
  const background = useLoad(getHeroBackground) // the big photo behind the banner (Admin → Home banner)
  // The banner arch shows YOUR banner photos (Admin → Home banner).
  // None added yet? Then the featured products that have a photo. None of those? The "V".
  const ownSlides = (banner.data ?? []).map((s, i) => ({ ...s, key: `slide-${i}` }))
  const productSlides = (data?.featured ?? []).filter((p) => p.imageUrl)
    .map((p) => ({ key: `product-${p.id}`, imageUrl: p.imageUrl, caption: p.name, link: `/product/${p.slug}` }))
  const slides = ownSlides.length ? ownSlides : productSlides

  return (
    <>
      {/* your own background photo (Admin → Home banner), or the Velora design background */}
      <Hero background={background.data?.imageUrl || defaultBackground} isPhoto={Boolean(background.data?.imageUrl)} />

      {/* The banner photos: full width, the current photo in the middle, the ones before and after on the sides */}
      {slides.length > 0 && (
        <section className="pt-20" aria-label="The collection">
          <div className="mx-auto max-w-6xl px-4">
            <SectionTitle eyebrow="The collection" title="Discover Velora" link={{ to: '/shop', label: 'Shop all' }} />
          </div>
          <BannerCarousel slides={slides} />
        </section>
      )}

      {error && <p className="mt-10 text-center text-red-700">{error}</p>}

      {data && data.featured.length > 0 && (
        <Section eyebrow="Our favourites" title="Featured pieces" link={{ to: '/shop', label: 'Shop all' }}>
          <ProductGrid products={data.featured} />
        </Section>
      )}

      <Promises />

      {data && data.newArrivals.length > 0 && (
        <Section eyebrow="Just in" title="New arrivals" link={{ to: '/shop', label: 'See everything' }}>
          <ProductGrid products={data.newArrivals} />
        </Section>
      )}
    </>
  )
}

/** The big welcome banner at the top. */
function Hero({ background, isPhoto = true }) {
  const dark = Boolean(background) // a background photo -> darkened photo + light writing
  return (
    <section className={`hero-under-menu relative overflow-hidden ${dark ? 'bg-mulberry-dark' : 'hero-banner'}`}>
      {/* Your brand photo behind everything, sharp, with a dark veil (a bit darker on the left where the
          writing is) so the white text is easy to read */}
      {dark && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <img src={background} alt="" className="h-full w-full object-cover" />
          {/* a real photo needs more darkening than the (already dark) Velora design */}
          <div className={`absolute inset-0 ${isPhoto ? 'bg-mulberry-dark/55' : 'bg-mulberry-dark/10'}`} />
          <div className="absolute inset-0 bg-gradient-to-b from-mulberry-dark/50 to-transparent md:bg-gradient-to-r md:from-mulberry-dark/60 md:via-mulberry-dark/20 md:to-transparent" />
        </div>
      )}
      <div className="relative mx-auto max-w-6xl px-4 py-20 md:py-32">
        <div className="max-w-2xl text-center md:text-left">
          <p className={`text-xs uppercase tracking-[0.35em] ${dark ? 'text-blush' : 'text-gold-deep'}`}>{STORE.heroEyebrow}</p>
          <h1 className={`mt-4 font-display text-5xl font-semibold leading-[1.05] md:text-7xl ${dark ? 'text-champagne' : ''}`}>{STORE.heroTitle}</h1>
          <p className={`mx-auto mt-6 max-w-md md:mx-0 ${dark ? 'text-champagne/80' : 'text-mulberry/75'}`}>{STORE.heroText}</p>
          {STORE.heroNote && (
            <p className={`mt-3 text-xs uppercase tracking-[0.25em] ${dark ? 'text-blush' : 'text-gold-deep'}`}>✦ {STORE.heroNote}</p>
          )}
          <div className="mt-10 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link to="/shop" className={`rounded-full px-10 py-3.5 text-sm uppercase tracking-[0.2em] transition ${
              dark ? 'bg-blush text-mulberry-dark hover:bg-rose' : 'bg-mulberry text-cream hover:bg-mulberry-dark'}`}>
              Shop now
            </Link>
            <a href="#new-arrivals" className={`rounded-full border px-8 py-3.5 text-sm uppercase tracking-[0.2em] transition ${
              dark ? 'border-champagne/50 text-champagne hover:border-rose hover:bg-rose hover:text-mulberry-dark' : 'border-mulberry/30 hover:border-mulberry hover:bg-mulberry hover:text-cream'}`}>
              New arrivals
            </a>
          </div>
        </div>

      </div>
    </section>
  )
}

/** A titled block of the page. */
function Section({ eyebrow, title, link, children }) {
  const id = title === 'New arrivals' ? 'new-arrivals' : undefined
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-6 px-4 pt-20">
      <SectionTitle eyebrow={eyebrow} title={title} link={link} />
      {children}
    </section>
  )
}

/** The title of a block: small label with a thin dash, big elegant title, a hairline across the page,
    and the link on the right (line slides in under it on hover) */
function SectionTitle({ eyebrow, title, link }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-mulberry/10 pb-5">
      <div>
        <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-gold-deep">
          <span className="h-px w-8 bg-gold" aria-hidden />{eyebrow}
        </p>
        <h2 className="mt-3 font-display text-4xl font-medium tracking-tight md:text-5xl">{title}</h2>
      </div>
      {link && (
        <Link to={link.to} className="group flex items-center gap-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.25em]">
          <span className="nav-link">{link.label}</span>
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
        </Link>
      )}
    </div>
  )
}

function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}

/** The three short promises (text is in config/store.js). */
function Promises() {
  return (
    <section className="mt-20 border-y border-gold-light/70 bg-cream/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-center md:grid-cols-3">
        {STORE.promises.map((p) => (
          <div key={p.title}>
            <div className="mx-auto h-10 w-8 rounded-t-full border-2 border-gold" aria-hidden />
            <h3 className="mt-4 font-display text-2xl">{p.title}</h3>
            <p className="mx-auto mt-2 max-w-xs text-sm text-mulberry/70">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
