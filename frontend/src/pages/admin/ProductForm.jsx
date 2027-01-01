import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createProduct, deleteProduct, getAdminCategories, getAdminProduct, updateProduct, uploadPhoto,
} from '../../api/admin.js'
import { errorMessage } from '../../api/client.js'
import { inputClass } from '../../components/admin/styles.js'
import { Button, Card, ErrorBox, Field, Loading, PageHeader } from '../../components/admin/ui.jsx'
import ProductImage from '../../components/ProductImage.jsx'
import useLoad from '../../hooks/useLoad.js'
import { swatchStyle } from '../../utils/colorSwatch.js'

/** Most photos one product can have. */
const MAX_PHOTOS = 10

const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

/** Quick buttons for the size guide - you can also type any other name. */
const COMMON_MEASUREMENTS = ['Length', 'Chest', 'Waist', 'Hips', 'Shoulder', 'Sleeve']

const EMPTY_PRODUCT = {
  name: '', description: '', price: '', costPrice: '', stock: 0, categoryId: '', active: true, featured: false,
  images: [], colors: [], sizes: [], variants: [], measurements: [],
}

/** Key of one colour + size in the stock grid, e.g. "Black|M" ("" = no colour / no size). */
const cellKey = (color, size) => `${color ?? ''}|${size ?? ''}`

/** /admin/products/new = add a product,  /admin/products/7 = edit product 7 */
export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id
  const categories = useLoad(getAdminCategories)
  const product = useLoad(() => (isNew ? Promise.resolve(null) : getAdminProduct(id)), [id])

  if (categories.loading || product.loading) return <Loading />
  if (categories.error || product.error) return <ErrorBox message={categories.error || product.error} />

  // key = start a fresh form for each product
  return <Editor key={id ?? 'new'} initial={product.data ?? EMPTY_PRODUCT} id={id} categories={categories.data} />
}

function Editor({ initial, id, categories }) {
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const [form, setForm] = useState({
    ...initial,
    description: initial.description ?? '',
    costPrice: initial.costPrice ?? '', // empty = not filled in yet
    images: initial.images ?? [], // all photos, first = main
    categoryId: initial.categoryId ?? '',
  })
  // Stock per colour + size: { "Black|M": 3, "Navy|L": 0, ... }
  const [cells, setCells] = useState(() =>
    Object.fromEntries((initial.variants ?? []).map((v) => [cellKey(v.color, v.size), v.stock])))
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [customSize, setCustomSize] = useState('')
  // Size guide in cm: the measurement names in order (e.g. Length, Chest) + the numbers { "Length|M": "140", ... }
  const [measureNames, setMeasureNames] = useState(() => [...new Set((initial.measurements ?? []).map((m) => m.name))])
  const [measureCells, setMeasureCells] = useState(() =>
    Object.fromEntries((initial.measurements ?? []).map((m) => [cellKey(m.name, m.size), m.cm])))
  const [customMeasure, setCustomMeasure] = useState('')

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  // ---------- Photos (several; the first is the main photo) ----------
  async function handlePhotos(e) {
    const files = [...(e.target.files ?? [])]
    e.target.value = '' // allow choosing the same files again later
    if (files.length === 0) return
    const room = MAX_PHOTOS - form.images.length
    if (files.length > room) {
      setError(`You can add ${room} more photo(s) - up to ${MAX_PHOTOS} per product.`)
      files.splice(room)
    } else {
      setError(null)
    }
    setUploading(true)
    for (const file of files) {
      try {
        const url = await uploadPhoto(file) // one by one, so each finished photo appears right away
        setForm((f) => ({ ...f, images: [...f.images, url] }))
      } catch (err) {
        setError(`${file.name}: ${errorMessage(err)}`)
      }
    }
    setUploading(false)
  }

  const removePhoto = (index) => set('images', form.images.filter((_, i) => i !== index))

  /** Move a photo left (-1) or right (+1). Position 1 = main photo. */
  function movePhoto(index, step) {
    const target = index + step
    if (target < 0 || target >= form.images.length) return
    const next = [...form.images]
    ;[next[index], next[target]] = [next[target], next[index]]
    set('images', next)
  }

  function makeMain(index) {
    const next = [...form.images]
    const [photo] = next.splice(index, 1)
    set('images', [photo, ...next])
  }

  // ---------- Colours ----------
  const addColor = () => set('colors', [...form.colors, { name: '', hex: '#B08A5E' }])
  const updateColor = (index, field, value) =>
    set('colors', form.colors.map((c, i) => (i === index ? { ...c, [field]: value } : c)))
  const removeColor = (index) => set('colors', form.colors.filter((_, i) => i !== index))

  // ---------- Sizes ----------
  const toggleSize = (size) =>
    set('sizes', form.sizes.includes(size) ? form.sizes.filter((s) => s !== size) : [...form.sizes, size])
  function addCustomSize() {
    const s = customSize.trim()
    if (s && !form.sizes.includes(s)) set('sizes', [...form.sizes, s])
    setCustomSize('')
  }

  // ---------- Size guide (cm) ----------
  function addMeasure(name) {
    const n = name.trim()
    if (n && !measureNames.some((m) => m.toLowerCase() === n.toLowerCase())) setMeasureNames((list) => [...list, n])
  }
  const removeMeasure = (name) => setMeasureNames((list) => list.filter((m) => m !== name))
  const setMeasureCell = (name, size, value) => setMeasureCells((c) => ({ ...c, [cellKey(name, size)]: value }))

  // ---------- Stock per colour + size ----------
  const hasOptions = form.colors.length > 0 || form.sizes.length > 0
  const gridColors = form.colors.length ? form.colors.map((c) => c.name.trim()) : [null] // one row if no colours
  const gridSizes = form.sizes.length ? form.sizes : [null] // one column if no sizes
  const cellValue = (color, size) => cells[cellKey(color, size)] ?? 0
  const setCell = (color, size, value) => setCells((c) => ({ ...c, [cellKey(color, size)]: value }))
  const totalStock = gridColors.reduce((sum, c) => sum + gridSizes.reduce((t, sz) => t + (Number(cellValue(c, sz)) || 0), 0), 0)

  // ---------- Save / delete ----------
  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setFieldErrors({})
    const body = {
      ...form,
      price: form.price === '' ? null : Number(form.price),
      costPrice: form.costPrice === '' ? null : Number(form.costPrice),
      stock: hasOptions ? totalStock : Number(form.stock) || 0,
      variants: hasOptions
        ? gridColors.flatMap((c) => gridSizes.map((sz) => ({ color: c, size: sz, stock: Number(cellValue(c, sz)) || 0 })))
        : [],
      categoryId: form.categoryId === '' ? null : Number(form.categoryId),
      // only the boxes you filled in are saved
      measurements: measureNames.flatMap((name) => gridSizes
        .map((sz) => ({ name, size: sz, cm: String(measureCells[cellKey(name, sz)] ?? '').trim() }))
        .filter((m) => m.cm !== '')),
    }
    try {
      if (id) await updateProduct(id, body)
      else await createProduct(body)
      navigate('/admin/products')
    } catch (err) {
      setFieldErrors(err.response?.data?.fields ?? {})
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  async function handleDelete() {
    const question = `Delete "${initial.name}" for good?\n\n` +
      'It disappears from the shop and from this list. Past orders that include it stay as they are.'
    if (!window.confirm(question)) return
    setBusy(true)
    setError(null)
    try {
      await deleteProduct(id)
      navigate('/admin/products')
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSave} noValidate>
      <Link to="/admin/products" className="text-sm text-gold-deep hover:underline">← All products</Link>
      <PageHeader title={id ? `Edit: ${initial.name}` : 'Add product'}>
        {id && initial.active && (
          <a href={`/product/${initial.slug}`} target="_blank" rel="noreferrer"
            className="self-center text-sm text-gold-deep hover:underline">View in shop ↗</a>
        )}
      </PageHeader>

      <ErrorBox message={error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {/* Basic details */}
          <Card className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={fieldErrors.name} className="sm:col-span-2">
              <input className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field label="Category" error={fieldErrors.categoryId}>
              <select className={inputClass} value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                <option value="">— choose —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Price (USD)" error={fieldErrors.price}>
              <input className={inputClass} type="number" min="0" step="0.01" placeholder="49.99"
                value={form.price} onChange={(e) => set('price', e.target.value)} />
            </Field>
            {/* What one piece cost you - only you see this, it's used for the profit in Reports */}
            <Field label="Cost price (USD)" error={fieldErrors.costPrice} hint={profitHint(form.price, form.costPrice)}>
              <input className={inputClass} type="number" min="0" step="0.01" placeholder="What 1 piece cost you"
                value={form.costPrice} onChange={(e) => set('costPrice', e.target.value)} />
            </Field>
            {hasOptions ? (
              <Field label="Stock (pieces available)" hint="Set per colour and size below">
                <p className="py-2 text-lg font-medium">{totalStock} <span className="text-sm font-normal text-mulberry/60">in total</span></p>
              </Field>
            ) : (
              <Field label="Stock (pieces available)" error={fieldErrors.stock}
                hint="Goes down automatically when someone orders">
                <input className={inputClass} type="number" min="0" step="1"
                  value={form.stock} onChange={(e) => set('stock', e.target.value)} />
              </Field>
            )}
            <Field label="Description" error={fieldErrors.description} className="sm:col-span-2">
              <textarea className={inputClass} rows={4} value={form.description}
                onChange={(e) => set('description', e.target.value)} />
            </Field>
          </Card>

          {/* Colours */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Colours</h2>
              <Button variant="secondary" onClick={addColor}>+ Add colour</Button>
            </div>
            <p className="text-xs text-mulberry/50">Leave empty if there&apos;s no colour choice.</p>
            <div className="mt-3 space-y-2">
              {form.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="color" value={c.hex} onChange={(e) => updateColor(i, 'hex', e.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gold-light bg-white" title="Pick the colour" />
                  {/* Optional 2nd colour for two-colour pieces (e.g. black & white) */}
                  {c.hex2 ? (
                    <span className="relative shrink-0">
                      <input type="color" value={c.hex2} onChange={(e) => updateColor(i, 'hex2', e.target.value)}
                        className="h-10 w-12 cursor-pointer rounded border border-gold-light bg-white" title="Pick the 2nd colour" />
                      <button type="button" onClick={() => updateColor(i, 'hex2', null)} aria-label="Remove 2nd colour"
                        className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-mulberry text-[10px] leading-none text-cream hover:bg-red-700">×</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => updateColor(i, 'hex2', '#FFFFFF')} title="Add a 2nd colour (two-colour piece)"
                      className="h-10 shrink-0 whitespace-nowrap rounded border border-dashed border-gold px-2 text-xs text-mulberry/70 hover:bg-white">+ 2nd</button>
                  )}
                  <span className="h-6 w-6 shrink-0 rounded-full border border-mulberry/20" style={swatchStyle(c)} title="How it looks on the website" />
                  <input className={inputClass} placeholder="Colour name, e.g. Dusty Rose" value={c.name}
                    onChange={(e) => updateColor(i, 'name', e.target.value)} />
                  <button type="button" onClick={() => removeColor(i)} aria-label="Remove colour"
                    className="px-2 text-xl text-mulberry/50 hover:text-red-700">×</button>
                </div>
              ))}
            </div>
            {Object.keys(fieldErrors).some((k) => k.startsWith('colors')) && (
              <p className="mt-2 text-sm text-red-700">Every colour needs a name.</p>
            )}
          </Card>

          {/* Sizes */}
          <Card>
            <h2 className="font-display text-xl">Sizes</h2>
            <p className="text-xs text-mulberry/50">Click to select. None selected = &quot;One size&quot;.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[...new Set([...COMMON_SIZES, ...form.sizes])].map((s) => (
                <button key={s} type="button" onClick={() => toggleSize(s)}
                  className={`min-w-12 rounded-full border px-4 py-1.5 text-sm ${
                    form.sizes.includes(s) ? 'border-mulberry bg-mulberry text-cream' : 'border-gold-light hover:border-gold'
                  }`}>
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-3 flex max-w-xs gap-2">
              <input className={inputClass} placeholder="Other size, e.g. 52" value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSize() } }} />
              <Button variant="secondary" onClick={addCustomSize}>Add</Button>
            </div>
          </Card>

          {/* Size guide in cm - shown to customers on the product page */}
          <Card>
            <h2 className="font-display text-xl">Size guide (cm)</h2>
            <p className="text-xs text-mulberry/50">
              Optional. Add what you measure (e.g. Length, Chest), then type the cm for each size.
              Customers see this table on the product page. Empty = no size guide.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {COMMON_MEASUREMENTS.filter((m) => !measureNames.some((n) => n.toLowerCase() === m.toLowerCase())).map((m) => (
                <button key={m} type="button" onClick={() => addMeasure(m)}
                  className="rounded-full border border-gold-light px-4 py-1.5 text-sm hover:border-gold">
                  + {m}
                </button>
              ))}
            </div>
            <div className="mt-3 flex max-w-xs gap-2">
              <input className={inputClass} placeholder="Other, e.g. Hijab width" value={customMeasure} maxLength={40}
                onChange={(e) => setCustomMeasure(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMeasure(customMeasure); setCustomMeasure('') } }} />
              <Button variant="secondary" onClick={() => { addMeasure(customMeasure); setCustomMeasure('') }}>Add</Button>
            </div>
            {measureNames.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="text-sm">
                  <thead>
                    <tr>
                      <th />
                      {gridSizes.map((sz) => <th key={sz ?? 'one'} className="px-1 pb-1 text-center font-medium">{sz ?? 'One size'}</th>)}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {measureNames.map((name) => (
                      <tr key={name}>
                        <td className="whitespace-nowrap py-1 pr-3">{name}</td>
                        {gridSizes.map((sz) => (
                          <td key={sz ?? 'one'} className="px-1 py-1">
                            <input inputMode="decimal" maxLength={20} placeholder="cm" aria-label={`${name} ${sz ?? 'one size'} in cm`}
                              value={measureCells[cellKey(name, sz)] ?? ''} onChange={(e) => setMeasureCell(name, sz, e.target.value)}
                              className={`${inputClass} w-20 text-center`} />
                          </td>
                        ))}
                        <td className="pl-1">
                          <button type="button" onClick={() => removeMeasure(name)} aria-label={`Remove ${name}`}
                            className="px-2 text-xl text-mulberry/50 hover:text-red-700">×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {Object.keys(fieldErrors).some((k) => k.startsWith('measurements')) && (
              <p className="mt-2 text-sm text-red-700">Check the size guide - keep each number short, e.g. 140 or 140-142.</p>
            )}
          </Card>

          {/* Stock per colour + size */}
          {hasOptions && (
            <Card>
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-xl">Stock per {form.colors.length && form.sizes.length ? 'colour & size' : form.colors.length ? 'colour' : 'size'}</h2>
                <span className="text-sm text-mulberry/60">Total: <strong className="text-mulberry">{totalStock}</strong></span>
              </div>
              <p className="text-xs text-mulberry/50">
                How many pieces you have of each. 0 = sold out (crossed out in the shop). Goes down automatically when someone orders.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="text-sm">
                  {form.sizes.length > 0 && (
                    <thead>
                      <tr>
                        <th />
                        {gridSizes.map((sz) => <th key={sz} className="px-1 pb-1 text-center font-medium">{sz}</th>)}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {gridColors.map((c, row) => (
                      <tr key={row}>
                        <td className="whitespace-nowrap py-1 pr-3">
                          {form.colors.length > 0 ? (
                            <span className="flex items-center gap-2">
                              <span className="h-4 w-4 rounded-full border border-mulberry/20" style={swatchStyle(form.colors[row])} />
                              {c || <em className="text-mulberry/40">no name</em>}
                            </span>
                          ) : 'Stock'}
                        </td>
                        {gridSizes.map((sz) => {
                          const value = cellValue(c, sz)
                          return (
                            <td key={sz} className="px-1 py-1">
                              <input type="number" min="0" step="1" aria-label={`Stock ${c ?? ''} ${sz ?? ''}`}
                                value={value} onChange={(e) => setCell(c, sz, e.target.value)}
                                className={`${inputClass} w-16 text-center ${Number(value) === 0 ? 'bg-red-50 text-red-700' : ''}`} />
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {form.colors.length > 0 && (
                <p className="mt-2 text-xs text-mulberry/50">Tip: if you rename a colour, type its stock again.</p>
              )}
            </Card>
          )}
        </div>

        {/* Right column: photo + visibility + save */}
        <div className="space-y-6">
          <Card>
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl">Photos</h2>
              <span className="text-xs text-mulberry/50">{form.images.length} / {MAX_PHOTOS}</span>
            </div>

            {/* Main photo, big */}
            <div className="mt-3 aspect-3/4 overflow-hidden rounded-xl">
              <ProductImage product={{ name: form.name || '?', imageUrl: form.images[0] }} letterClass="text-6xl" />
            </div>

            {/* All photos, small, with buttons */}
            {form.images.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {form.images.map((url, i) => (
                  <li key={url} className={`overflow-hidden rounded-lg border-2 ${i === 0 ? 'border-mulberry' : 'border-gold-light'}`}>
                    <div className="relative aspect-3/4">
                      <img src={url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                      {i === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-mulberry px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-cream">Main</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between bg-white px-1 py-0.5 text-sm">
                      <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => movePhoto(i, -1)}
                        className="px-1 hover:text-gold-deep disabled:opacity-25">‹</button>
                      {i !== 0 && (
                        <button type="button" title="Make main photo" onClick={() => makeMain(i)}
                          className="px-1 text-xs hover:text-gold-deep">★</button>
                      )}
                      <button type="button" aria-label="Remove photo" onClick={() => removePhoto(i)}
                        className="px-1 hover:text-red-700">×</button>
                      <button type="button" aria-label="Move right" disabled={i === form.images.length - 1}
                        onClick={() => movePhoto(i, 1)} className="px-1 hover:text-gold-deep disabled:opacity-25">›</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* "multiple" = you can pick several photos at once */}
            <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotos} />
            <Button variant="secondary" className="mt-3" disabled={uploading || form.images.length >= MAX_PHOTOS}
              onClick={() => fileInput.current.click()}>
              {uploading ? 'Uploading…' : form.images.length ? '+ Add more photos' : 'Upload photos'}
            </Button>
            <p className="mt-2 text-xs text-mulberry/50">
              You can select several at once. JPG, PNG or WEBP, under 5 MB each. Portrait (3:4) looks best.
              The <strong>main</strong> photo is shown in the shop - use ★ to choose it, ‹ › to reorder.
            </p>
          </Card>

          <Card className="space-y-3">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-mulberry" checked={form.active}
                onChange={(e) => set('active', e.target.checked)} />
              <span><span className="font-medium">Visible in shop</span>
                <span className="block text-xs text-mulberry/60">Untick to hide it from customers</span></span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-mulberry" checked={form.featured}
                onChange={(e) => set('featured', e.target.checked)} />
              <span><span className="font-medium">Featured ★</span>
                <span className="block text-xs text-mulberry/60">Will be shown on the home page</span></span>
            </label>
          </Card>

          <Button type="submit" disabled={busy || uploading} className="w-full py-3">
            {busy ? 'Saving…' : id ? 'Save changes' : 'Add product'}
          </Button>
          {id && <Button variant="danger" disabled={busy} onClick={handleDelete} className="w-full">Delete product</Button>}
        </div>
      </div>
    </form>
  )
}

/** "You earn $15.00 per piece (37.5%)" under the cost field - or a reminder while it's empty. */
function profitHint(price, cost) {
  if (cost === '' || cost == null) return 'Only you see this - used for the profit in Reports'
  const p = Number(price)
  const c = Number(cost)
  if (!(p > 0)) return 'Only you see this - used for the profit in Reports'
  const profit = p - c
  const margin = Math.round((profit / p) * 1000) / 10
  return profit >= 0
    ? `You earn $${profit.toFixed(2)} per piece (${margin}%)`
    : `You lose $${(-profit).toFixed(2)} per piece - cost is above the price`
}
