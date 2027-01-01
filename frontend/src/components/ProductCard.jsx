import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import formatPrice from '../utils/formatPrice.js'
import ProductImage from './ProductImage.jsx'

const NEXT_PHOTO_MS = 1000 // while the mouse is over the card: a new photo every second
const SWIPE_PX = 40        // a finger must move this far to count as a swipe

/**
 * One product tile in the shop grid. Clicking it opens the product page.
 * Several photos:
 *  - computer: hold the mouse over the card -> its photos change one after another;
 *    mouse leaves -> back to the main photo
 *  - phone: swipe left / right on the photo to see the others
 *  - small dots show how many photos there are and which one is showing
 * The extra photos are only downloaded once the customer hovers or touches the card.
 */
export default function ProductCard({ product }) {
  const location = useLocation()
  // Remember which page the customer came from (e.g. /shop?category=abayas),
  // so "Add to bag" can take them back there
  const from = location.state?.from ?? location.pathname + location.search

  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const count = images.length
  const [index, setIndex] = useState(0)
  const [hovering, setHovering] = useState(false)
  const [loadAll, setLoadAll] = useState(false) // extra photos only after the first hover / touch
  const touchStartX = useRef(null)
  const swiped = useRef(false) // a swipe must not also open the product

  // Mouse over the card: next photo every second
  useEffect(() => {
    if (!hovering || count < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), NEXT_PHOTO_MS)
    return () => clearTimeout(timer)
  }, [hovering, index, count])

  const pointerEnter = (e) => {
    if (e.pointerType !== 'mouse' || count < 2) return // phones: no hover, they swipe
    setLoadAll(true)
    setHovering(true)
    setIndex((i) => (i === 0 ? 1 : i)) // change at once, so the customer sees it react
  }
  const pointerLeave = (e) => {
    if (e.pointerType !== 'mouse') return
    setHovering(false)
    setIndex(0) // back to the main photo
  }

  const touchStart = (e) => {
    if (count < 2) return
    setLoadAll(true)
    touchStartX.current = e.touches[0].clientX
    swiped.current = false
  }
  const touchEnd = (e) => {
    if (touchStartX.current === null) return
    const moved = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(moved) < SWIPE_PX) return // just a tap -> opens the product as usual
    swiped.current = true
    setIndex((i) => (i + (moved < 0 ? 1 : -1) + count) % count) // swipe left = next
  }
  const click = (e) => {
    if (swiped.current) { // that was a swipe, not a tap
      e.preventDefault()
      swiped.current = false
    }
  }

  return (
    <Link to={`/product/${product.slug}`} state={{ from }} className="group block" onClick={click}>
      <div className="relative aspect-[3/4] touch-pan-y overflow-hidden rounded-xl bg-gold-light/30"
        onPointerEnter={pointerEnter} onPointerLeave={pointerLeave} onTouchStart={touchStart} onTouchEnd={touchEnd}>
        {count === 0 ? (
          <ProductImage product={product} />
        ) : (
          // all photos on top of each other - only the current one is visible (quick fade)
          images.map((url, i) => (i === 0 || loadAll) && (
            <img key={i} src={url} alt={i === index ? product.name : ''} draggable={false}
              className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                i === index ? 'opacity-100' : 'opacity-0'
              }`} />
          ))
        )}

        {!product.inStock && (
          <span className="absolute left-3 top-3 rounded-full bg-mulberry px-3 py-1 text-xs uppercase tracking-wider text-cream">
            Sold out
          </span>
        )}

        {/* Design B: a "View product" bar slides up over the bottom of the photo on hover (computer only) */}
        <div aria-hidden
          className="card-b pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-white/85 py-3 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-mulberry backdrop-blur-sm transition-transform duration-500 group-hover:translate-y-0">
          {product.inStock ? 'View product' : 'Sold out'}
        </div>

        {/* Dots: how many photos, and which one is showing (design B: they move up above the bar on hover) */}
        {count > 1 && (
          <div className="card-dots pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5 transition-all duration-500" aria-hidden>
            {images.map((url, i) => (
              <span key={i} className={`h-1.5 rounded-full shadow transition-all ${
                i === index ? 'w-4 bg-cream' : 'w-1.5 bg-cream/60'
              }`} />
            ))}
          </div>
        )}
      </div>

      {/* Design A - like the big luxury stores: the category in small bold capitals (like a brand name),
          the product name in normal letters (1 line), then the price. Hover: the name gets darker. */}
      <div className="card-a mt-3.5 px-0.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em]">{product.categoryName}</p>
        <h3 className="mt-1 truncate text-sm text-mulberry/65 transition-colors duration-300 group-hover:text-mulberry">
          {product.name}
        </h3>
        <p className="mt-1.5 flex items-center gap-2 text-sm font-medium">
          <span className={product.inStock ? '' : 'text-mulberry/45'}>{formatPrice(product.price)}</span>
          {!product.inStock && <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-mulberry/45">Sold out</span>}
        </p>
      </div>

      {/* Design B - centred and elegant: category in small gold capitals, the name in the serif font,
          the price between two thin lines */}
      <div className="card-b mt-4 px-1 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-gold-deep">{product.categoryName}</p>
        <h3 className="mx-auto mt-1.5 line-clamp-2 max-w-[95%] font-display text-lg font-medium leading-snug transition-colors duration-300 group-hover:text-mulberry/70 sm:text-xl">
          {product.name}
        </h3>
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className="h-px w-6 bg-gold/60 transition-all duration-500 group-hover:w-10" aria-hidden />
          <p className={`text-[13px] tracking-[0.15em] ${product.inStock ? '' : 'text-mulberry/45 line-through'}`}>{formatPrice(product.price)}</p>
          <span className="h-px w-6 bg-gold/60 transition-all duration-500 group-hover:w-10" aria-hidden />
        </div>
      </div>
    </Link>
  )
}
