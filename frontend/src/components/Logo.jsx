/**
 * The Velora logo (arch + V + "VELORA / MODEST · ELEGANCE"), drawn in the website's own colours - no gold.
 *   tone="dark"  -> the brand colour (mulberry), for light pages
 *   tone="light" -> for dark backgrounds (the home banner, the footer): the mark (arch + V) in blush rose,
 *                   the name in champagne
 * It uses the site's colour settings, so it also follows the colours chosen in the laptop colour box.
 */
export default function Logo({ tone = 'dark', className = '' }) {
  const light = tone === 'light'
  const main = light ? 'var(--color-blush)' : 'var(--color-mulberry)'   // the mark
  const word = light ? 'var(--color-champagne)' : 'var(--color-mulberry)' // VELORA
  const tag = light ? 'var(--color-blush)' : 'var(--color-mulberry)'   // MODEST · ELEGANCE
  return (
    <svg viewBox="0 0 560 170" role="img" aria-label="Velora" className={className}>
      {/* Mark: arch (modesty / grace) framing a draped V */}
      <g transform="translate(20,10)">
        <path d="M6,150 V62 A54,54 0 0 1 114,62 V150" fill="none" stroke={main} strokeWidth="3" opacity={light ? 0.9 : 0.55} />
        <path d="M16,150 V64 A44,44 0 0 1 104,64 V150" fill="none" stroke={main} strokeWidth="1" opacity={light ? 0.5 : 0.3} />
        <path d="M60,20 L63.5,30 L60,40 L56.5,30 Z" fill={main} opacity={light ? 0.9 : 0.55} />
        <path d="M34,60 L46,60 L62,116 L76,60 L83,60 L60,136 Z" fill={main} />
        <line x1="0" y1="150" x2="120" y2="150" stroke={main} strokeWidth="3" opacity={light ? 0.9 : 0.55} />
      </g>
      {/* Wordmark - in the site's own fonts */}
      <text x="170" y="100" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="68" fontWeight="500"
        letterSpacing="14" fill={word}>VELORA</text>
      <text x="174" y="136" fontFamily="'Jost', 'Segoe UI', Arial, sans-serif" fontSize="13" letterSpacing="7"
        fill={tag} opacity={light ? 0.85 : 0.65}>MODEST · ELEGANCE</text>
    </svg>
  )
}
