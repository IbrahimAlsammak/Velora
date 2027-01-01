import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const NEXT_AFTER_MS = 4000 // a new photo every 4 seconds
const GAP_PX = 20          // space between the photos

/**
 * The home page banner: a full-width row of your banner photos (Admin → Home banner).
 * The current photo is big in the middle; the photos before and after it peek in on the left and right,
 * a little smaller and softer. It goes round and round without an end.
 * - moves on by itself every 4 s (pauses while the mouse is over it)
 * - ‹ › arrows, dots, swipe on phones, or click a side photo to bring it to the middle
 * - the photos keep the 3:4 shape (upright phone photos fit perfectly)
 */
export default function BannerCarousel({ slides }) {
  const count = slides.length
  // 3 copies in a row (before · the real one · after), so there are always photos on both sides.
  // We start in the middle copy and quietly jump back to it when we reach the edge of a copy.
  const track = count > 1 ? [...slides, ...slides, ...slides] : slides
  const [index, setIndex] = useState(count > 1 ? count : 0)
  const [animate, setAnimate] = useState(true)
  const [paused, setPaused] = useState(false)
  const [size, setSize] = useState({ box: 0, slide: 0 })
  const boxRef = useRef(null)
  const slideRef = useRef(null)
  const touchStartX = useRef(null)

  // Measure the width of the row and of one photo (again when the window changes size)
  useLayoutEffect(() => {
    const measure = () => setSize({
      box: boxRef.current?.offsetWidth ?? 0,
      slide: slideRef.current?.offsetWidth ?? 0,
    })
    measure()
    const observer = new ResizeObserver(measure)
    if (boxRef.current) observer.observe(boxRef.current)
    return () => observer.disconnect()
  }, [count])

  // Move on by itself
  useEffect(() => {
    if (count < 2 || paused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => go(1), NEXT_AFTER_MS)
    return () => clearTimeout(timer)
  })

  // After a quiet jump (no animation), switch the animation back on
  useEffect(() => {
    if (animate) return
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)))
    return () => cancelAnimationFrame(frame)
  }, [animate])

  if (count === 0) return null

  function go(step) {
    setAnimate(true)
    setIndex((i) => i + step)
  }
  function goTo(i) {
    setAnimate(true)
    setIndex(i)
  }
  // Left the middle copy? -> jump to the same photo in the middle copy, without animation
  function onMoveEnd() {
    if (count < 2) return
    if (index < count || index >= count * 2) {
      setAnimate(false)
      setIndex(((index % count) + count) % count + count)
    }
  }

  const real = ((index % count) + count) % count // which of YOUR photos is in the middle (0, 1, 2...)
  const offset = size.box / 2 - (index * (size.slide + GAP_PX) + size.slide / 2)

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div ref={boxRef} className="overflow-hidden py-6"
        onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return
          const moved = e.changedTouches[0].clientX - touchStartX.current
          if (Math.abs(moved) > 40) go(moved < 0 ? 1 : -1) // swipe left = next
          touchStartX.current = null
        }}>
        <div className={`flex ${animate ? 'transition-transform duration-700 ease-out' : ''}`}
          style={{ gap: GAP_PX, transform: `translateX(${offset}px)` }}
          onTransitionEnd={(e) => e.target === e.currentTarget && onMoveEnd()}>
          {track.map((slide, i) => {
            const isCurrent = i === index
            const photo = (
              <>
                <img src={slide.imageUrl} alt={isCurrent ? slide.caption ?? '' : ''} draggable={false}
                  className="h-full w-full object-cover" />
                {slide.caption && (
                  <span className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-mulberry/75 to-transparent px-4 pb-6 pt-14 text-center font-display text-2xl text-cream transition-opacity duration-500 ${
                    isCurrent ? 'opacity-100' : 'opacity-0'}`}>
                    {slide.caption}
                  </span>
                )}
              </>
            )
            const className = `relative block aspect-3/4 w-[68vw] shrink-0 overflow-hidden rounded-2xl transition duration-700 ease-out sm:w-[40vw] md:w-[30vw] lg:w-[24vw] ${
              isCurrent ? 'scale-100 opacity-100 shadow-2xl shadow-mulberry/25' : 'scale-[0.88] opacity-55 hover:opacity-80'}`
            return (
              <div key={`${slide.key}-${i}`} ref={i === 0 ? slideRef : undefined} className="shrink-0">
                {isCurrent && slide.link ? (
                  <Link to={slide.link} className={className}>{photo}</Link>
                ) : (
                  // a side photo: click it to bring it to the middle
                  <button type="button" aria-label={isCurrent ? slide.caption ?? 'Banner photo' : 'Show this photo'}
                    tabIndex={isCurrent ? 0 : -1} onClick={() => !isCurrent && goTo(i)} className={className}>
                    {photo}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {count > 1 && (
        <>
          {/* arrows, just outside the big photo in the middle */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto flex w-[68vw] -translate-y-1/2 justify-between sm:w-[40vw] md:w-[30vw] lg:w-[24vw]">
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)}
              className="pointer-events-auto -ml-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-xl text-mulberry shadow-lg transition hover:bg-mulberry hover:text-cream sm:-ml-6">
              ‹
            </button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)}
              className="pointer-events-auto -mr-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-xl text-mulberry shadow-lg transition hover:bg-mulberry hover:text-cream sm:-mr-6">
              ›
            </button>
          </div>

          {/* dots: one per photo */}
          <div className="mt-2 flex justify-center gap-2">
            {slides.map((slide, i) => (
              <button key={slide.key} type="button" aria-label={`Show photo ${i + 1}`} onClick={() => goTo(count + i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === real ? 'w-8 bg-mulberry' : 'w-1.5 bg-mulberry/25 hover:bg-mulberry/50'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
