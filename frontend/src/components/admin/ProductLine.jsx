import { inputClass } from './styles.js'
import { Field } from './ui.jsx'
import formatPrice from '../../utils/formatPrice.js'

/**
 * One product row: product, colour, size, quantity and price each.
 * Used by "Manual order" and by "Edit pieces" on an order.
 *
 * extraStock(productId, color, size) = pieces that come back into stock when you save
 * (e.g. the piece the customer gives back in an exchange). They can be sold again in the same order.
 * Called with only productId = all pieces of that product that come back.
 */

/** Pieces in stock of this product in this colour + size. */
export function piecesLeft(product, color, size) {
  if (!product) return 0
  if (!product.variants?.length) return product.stock
  const v = product.variants.find((x) => (x.color ?? '') === color && (x.size ?? '') === size)
  return v ? v.stock : 0
}

export const emptyLine = () => ({ key: Date.now() + Math.random(), productId: '', color: '', size: '', quantity: 1, price: '' })

const noExtra = () => 0

/** Something missing on a line? -> a short message, or null if the line is fine. */
export function lineProblem(line, products, extraStock = noExtra) {
  if (line.deleted) return null // product deleted since - the line can only be kept or removed
  const p = products.find((x) => String(x.id) === String(line.productId))
  if (!p) return 'Choose a product.'
  if (p.colors.length && !line.color) return `Choose a colour for ${p.name}.`
  if (p.sizes.length && !line.size) return `Choose a size for ${p.name}.`
  const left = piecesLeft(p, line.color, line.size) + extraStock(p.id, line.color, line.size)
  if (Number(line.quantity) > left) return left === 0 ? `${p.name} (this option) is sold out.` : `Only ${left} left of ${p.name} (this option).`
  return null
}

export default function ProductLine({ line, products, onChange, onRemove, extraStock = noExtra }) {
  const p = products.find((x) => String(x.id) === String(line.productId))
  const left = (color, size) => (p ? piecesLeft(p, color, size) + extraStock(p.id, color, size) : 0)
  const price = Number(line.price || 0)

  // Can this colour still be sold? (greyed out only if it is sold out in EVERY size)
  const colorOk = (color) => (p.sizes.length ? p.sizes.some((s) => left(color, s) > 0) : left(color, '') > 0)
  // Can this size still be sold in the chosen colour (or in any colour if the product has none)
  const sizeOk = (size) => left(line.color, size) > 0
  // extraStock without colour/size = all pieces of that product that come back
  const productOk = (x) => x.stock + extraStock(x.id) > 0 || String(x.id) === String(line.productId)

  function chooseProduct(productId) {
    const next = products.find((x) => String(x.id) === productId)
    // new product -> start again with its colour / size and its normal price
    onChange({ productId, color: '', size: '', quantity: 1, price: next ? String(next.price) : '' })
  }

  if (line.deleted) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-light/70 p-4 text-sm">
        <span>
          <strong>{line.productName}</strong>
          {[line.color, line.size].filter(Boolean).length > 0 && <span className="text-mulberry/70"> · {[line.color, line.size].filter(Boolean).join(' · ')}</span>}
          <span className="text-mulberry/70"> · {line.quantity} × {formatPrice(price)}</span>
          <span className="block text-xs text-mulberry/60">This product was deleted from your shop - you can keep it or remove it.</span>
        </span>
        {onRemove && <button type="button" onClick={onRemove} className="text-red-700 hover:underline">Remove</button>}
      </div>
    )
  }

  const ready = p && (!p.colors.length || line.color) && (!p.sizes.length || line.size)
  const stock = ready ? left(line.color, line.size) : null

  return (
    <div className="grid gap-3 rounded-xl border border-gold-light/70 p-4 sm:grid-cols-12 sm:items-end">
      <Field label="Product" className="sm:col-span-4">
        <select className={inputClass} value={line.productId} onChange={(e) => chooseProduct(e.target.value)}>
          <option value="">Choose…</option>
          {products.map((x) => (
            <option key={x.id} value={x.id} disabled={!productOk(x)}>
              {x.name} {x.stock === 0 ? '(sold out)' : `(${x.stock} in stock)`}{x.active ? '' : ' - hidden'}
            </option>
          ))}
        </select>
      </Field>
      {p?.colors.length > 0 && (
        <Field label="Colour" className="sm:col-span-2">
          <select className={inputClass} value={line.color} onChange={(e) => {
            const color = e.target.value
            // the chosen size is sold out in this colour -> choose the size again
            const size = line.size && left(color, line.size) === 0 ? '' : line.size
            onChange({ color, size })
          }}>
            <option value="">Choose…</option>
            {p.colors.map((c) => <option key={c.name} value={c.name} disabled={!colorOk(c.name)}>{c.name}</option>)}
          </select>
        </Field>
      )}
      {p?.sizes.length > 0 && (
        <Field label="Size" className="sm:col-span-2">
          {/* size second: locked until a colour is chosen, then shows that colour's sizes */}
          <select className={inputClass} value={line.size} disabled={p.colors.length > 0 && !line.color}
            onChange={(e) => onChange({ size: e.target.value })}>
            <option value="">{p.colors.length > 0 && !line.color ? 'Colour first' : 'Choose…'}</option>
            {p.sizes.map((s) => {
              const ok = sizeOk(s)
              return <option key={s} value={s} disabled={!ok}>{s}{ok ? '' : ' (sold out)'}</option>
            })}
          </select>
        </Field>
      )}
      <Field label="Qty" className="sm:col-span-1">
        <input className={inputClass} type="number" min={1} max={100} value={line.quantity}
          onChange={(e) => onChange({ quantity: e.target.value })} />
      </Field>
      <Field label="Price each ($)" className="sm:col-span-2" hint={p && Number(line.price) !== p.price ? `Normal: ${formatPrice(p.price)}` : null}>
        <input className={inputClass} type="number" min={0} step="0.01" value={line.price} disabled={!p}
          onChange={(e) => onChange({ price: e.target.value })} />
      </Field>
      <div className="flex items-center justify-between gap-3 text-sm sm:col-span-12">
        <span className={stock === 0 || (stock !== null && Number(line.quantity) > stock) ? 'text-red-700' : 'text-mulberry/60'}>
          {stock === null ? '' : stock === 0 ? 'Sold out' : `${stock} in stock`}
        </span>
        {/* the price of this line: quantity x price each */}
        {p && (
          <span className="ml-auto">
            {Number(line.quantity) > 1 && <span className="text-mulberry/60">{line.quantity} × {formatPrice(price)} = </span>}
            <strong>{formatPrice(price * Number(line.quantity || 0))}</strong>
          </span>
        )}
        {onRemove && <button type="button" onClick={onRemove} className="text-red-700 hover:underline">Remove</button>}
      </div>
    </div>
  )
}
