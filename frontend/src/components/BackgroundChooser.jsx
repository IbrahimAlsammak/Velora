import { useEffect, useState } from 'react'

/**
 * LAPTOP ONLY (never on the real site): a small box at the bottom-left to try
 * different brand colours and page backgrounds. It changes the colour settings live,
 * so every page can be compared. Remove it once the colours are chosen.
 */

// Each palette replaces the site's main colour (mulberry) and its accent (gold) everywhere.
const PALETTES = [
  {
    name: 'Old · mulberry + gold',
    colors: {
      mulberry: '#5b3a4a', 'mulberry-dark': '#2e1a25',
      gold: '#b08a5e', 'gold-deep': '#80613d', 'gold-soft': '#c4a074', 'gold-light': '#d8b98f', cream: '#f7f1ea',
    },
  },
  {
    name: 'Lighter · soft mauve, no gold',
    colors: {
      mulberry: '#7a5166', 'mulberry-dark': '#5b3a4a',
      gold: '#c9a9b6', 'gold-deep': '#8a5a70', 'gold-soft': '#d4b8c3', 'gold-light': '#e8d6dd', cream: '#faf5f7',
    },
  },
  {
    name: 'Darker · deep plum, no gold (live site)',
    colors: {
      mulberry: '#3a2230', 'mulberry-dark': '#1f1119',
      gold: '#9c8a91', 'gold-deep': '#6b5560', 'gold-soft': '#b3a2a9', 'gold-light': '#d9cdd2', cream: '#f4eff1',
    },
  },
]

const BACKGROUNDS = [
  { name: 'White', hex: '#ffffff' },
  // very light, just a hint of colour - go well with the "Lighter" and "Darker" brand colours
  { name: 'Pale mauve', hex: '#fbf7f9' },
  { name: 'Pale rose', hex: '#fdf8f7' },
  { name: 'Pale grey (chosen)', hex: '#f9f8f8' },
  { name: 'Ivory', hex: '#fcfaf7' },
  { name: 'Cream (live site now)', hex: '#f7f1ea' },
  { name: 'Soft blush', hex: '#f9f2f0' },
  { name: 'Warm sand', hex: '#f3ece3' },
]

// How dark the top menu bar is (a mix of the accent colour into the background)
const BANNERS = [
  { name: 'Light', mix: '40%' },
  { name: 'Medium', mix: '70%' },
  { name: 'Dark', mix: '100%' },
]

const CARD_KEY = 'velora-try-card'
const BANNER_KEY = 'velora-try-menu-bar'
const BG_KEY = 'velora-try-background-3'
const PALETTE_KEY = 'velora-try-palette'

export default function BackgroundChooser() {
  const [hex, setHex] = useState(() => localStorage.getItem(BG_KEY) ?? '#f9f8f8')
  const [palette, setPalette] = useState(() => Number(localStorage.getItem(PALETTE_KEY) ?? 2))
  const [banner, setBanner] = useState(() => Number(localStorage.getItem(BANNER_KEY) ?? 0))
  const [card, setCard] = useState(() => localStorage.getItem(CARD_KEY) ?? 'b')
  const [open, setOpen] = useState(true)

  useEffect(() => {
    document.documentElement.dataset.card = card
    localStorage.setItem(CARD_KEY, card)
  }, [card])

  useEffect(() => {
    const b = BANNERS[banner] ?? BANNERS[1]
    document.documentElement.style.setProperty('--header-mix', b.mix)
    localStorage.setItem(BANNER_KEY, String(banner))
  }, [banner])

  useEffect(() => {
    document.documentElement.style.setProperty('--color-page', hex)
    localStorage.setItem(BG_KEY, hex)
  }, [hex])

  useEffect(() => {
    const chosen = PALETTES[palette] ?? PALETTES[0]
    Object.entries(chosen.colors).forEach(([name, value]) =>
      document.documentElement.style.setProperty(`--color-${name}`, value))
    localStorage.setItem(PALETTE_KEY, String(palette))
  }, [palette])

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 z-50 rounded-full bg-mulberry px-4 py-2 text-xs text-cream shadow-lg">
        🎨 Colours
      </button>
    )
  }
  return (
    <div className="fixed bottom-4 left-4 z-50 max-h-[85vh] w-64 overflow-y-auto rounded-2xl border border-gold-light bg-white p-3 text-xs text-[#3a2a31] shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <strong>Try colours</strong>
        <button type="button" onClick={() => setOpen(false)} className="px-1 text-base leading-none" aria-label="Close">×</button>
      </div>

      <p className="mb-1 mt-1 font-medium uppercase tracking-wider text-[#8a7a80]">Brand colours</p>
      <div className="space-y-1">
        {PALETTES.map((p, i) => (
          <Option key={p.name} selected={palette === i} onClick={() => setPalette(i)}
            swatches={[p.colors.mulberry, p.colors.gold, p.colors['gold-light']]}>
            {p.name}
          </Option>
        ))}
      </div>

      <p className="mb-1 mt-3 font-medium uppercase tracking-wider text-[#8a7a80]">Background</p>
      <div className="space-y-1">
        {BACKGROUNDS.map((o) => (
          <Option key={o.hex} selected={hex === o.hex} onClick={() => setHex(o.hex)} swatches={[o.hex]}>
            {o.name}
          </Option>
        ))}
      </div>
      <p className="mb-1 mt-3 font-medium uppercase tracking-wider text-[#8a7a80]">Top menu bar</p>
      <div className="flex gap-1">
        {BANNERS.map((b, i) => (
          <button key={b.name} type="button" onClick={() => setBanner(i)}
            className={`flex-1 rounded-lg px-2 py-1.5 ${banner === i ? 'bg-[#3a2a31] text-white' : 'border border-black/10 hover:bg-[#f1ecee]'}`}>
            {b.name}
          </button>
        ))}
      </div>
      <p className="mb-1 mt-3 font-medium uppercase tracking-wider text-[#8a7a80]">Product cards</p>
      <div className="flex gap-1">
        {[['a', 'A · luxury'], ['b', 'B · centred']].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setCard(key)}
            className={`flex-1 rounded-lg px-2 py-1.5 ${card === key ? 'bg-[#3a2a31] text-white' : 'border border-black/10 hover:bg-[#f1ecee]'}`}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[#8a7a80]">Only on your laptop.</p>
    </div>
  )
}

function Option({ selected, onClick, swatches, children }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${
        selected ? 'bg-[#3a2a31] text-white' : 'hover:bg-[#f1ecee]'}`}>
      <span className="flex shrink-0">
        {swatches.map((c, i) => (
          <span key={i} className={`h-5 w-5 rounded-full border border-black/15 ${i > 0 ? '-ml-1.5' : ''}`} style={{ backgroundColor: c }} />
        ))}
      </span>
      {children}
    </button>
  )
}
