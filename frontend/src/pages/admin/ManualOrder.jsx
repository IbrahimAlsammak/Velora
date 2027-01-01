import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createManualOrder, getAdminProducts } from '../../api/admin.js'
import { errorMessage } from '../../api/client.js'
import { inputClass } from '../../components/admin/styles.js'
import ProductLine, { emptyLine, lineProblem } from '../../components/admin/ProductLine.jsx'
import { Button, Card, ErrorBox, Field, Loading, PageHeader } from '../../components/admin/ui.jsx'
import useLoad from '../../hooks/useLoad.js'
import formatPrice from '../../utils/formatPrice.js'
import { ORDER_SOURCES } from '../../utils/orderSources.js'
import { availablePaymentMethods, PAYMENT_METHODS } from '../../utils/paymentMethods.js'
import { typePhone } from '../../utils/phone.js'

const MANUAL_SOURCES = ['WHATSAPP', 'INSTAGRAM', 'OTHER']

/**
 * Admin → Orders → "+ Manual order": a sale you made in a WhatsApp / Instagram chat.
 * It is saved as DELIVERED straight away: the pieces leave the stock and it counts in the sales report.
 */
export default function ManualOrder() {
  const { data: products, error, loading } = useLoad(getAdminProducts)
  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />
  return <Form products={[...products].sort((a, b) => a.name.localeCompare(b.name))} />
}

function Form({ products }) {
  const navigate = useNavigate()
  const [source, setSource] = useState('WHATSAPP')
  const [customer, setCustomer] = useState({ name: '', phone: '', city: '' })
  const [lines, setLines] = useState([emptyLine()])
  const [deliveryFee, setDeliveryFee] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState(null)

  function updateLine(index, changes) {
    setLines((all) => all.map((l, i) => (i === index ? { ...l, ...changes } : l)))
  }

  const priceOf = (line) => Number(line.price || 0)
  const subtotal = lines.reduce((sum, l) => sum + (l.productId ? priceOf(l) * Number(l.quantity || 0) : 0), 0)
  const total = subtotal + Number(deliveryFee || 0)

  async function handleSave(e) {
    e.preventDefault()
    const problem = !customer.name.trim() ? "Enter the customer's name." : lines.map((l) => lineProblem(l, products)).find(Boolean)
    if (problem) {
      setFormError(problem)
      return
    }
    setBusy(true)
    setFormError(null)
    try {
      const order = await createManualOrder({
        source,
        customerName: customer.name,
        phone: customer.phone,
        city: customer.city,
        notes,
        paymentMethod,
        deliveryFee: deliveryFee === '' ? 0 : Number(deliveryFee),
        items: lines.map((l) => ({
          productId: Number(l.productId),
          color: l.color || null,
          size: l.size || null,
          quantity: Number(l.quantity),
          price: l.price === '' ? null : Number(l.price),
        })),
      })
      navigate(`/admin/orders/${order.orderNumber}`)
    } catch (err) {
      setFormError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSave}>
      <Link to="/admin/orders" className="text-sm text-gold-deep hover:underline">← All orders</Link>
      <PageHeader title="Manual order" subtitle="A sale you made in a chat - saved as delivered, and the pieces leave the stock" />

      {/* Where it was sold */}
      <Card className="mb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-mulberry/80">Where did you sell it?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {MANUAL_SOURCES.map((s) => (
            <button key={s} type="button" onClick={() => setSource(s)}
              className={`rounded-full border px-5 py-2 text-sm ${
                source === s ? 'border-mulberry bg-mulberry text-cream' : 'border-gold-light hover:border-gold'
              }`}>
              {ORDER_SOURCES[s].icon} {ORDER_SOURCES[s].label}
            </button>
          ))}
        </div>
      </Card>

      {/* Customer */}
      <Card className="mb-6 grid gap-4 sm:grid-cols-3">
        <Field label="Customer name *">
          <input className={inputClass} maxLength={120} value={customer.name} placeholder="e.g. Sara K."
            onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
        </Field>
        <Field label="Phone" hint="Optional">
          <input className={inputClass} maxLength={30} inputMode="tel" value={customer.phone} placeholder="03 123 456"
            onChange={(e) => setCustomer({ ...customer, phone: typePhone(e.target.value) })} />
        </Field>
        <Field label="City" hint="Optional">
          <input className={inputClass} maxLength={100} value={customer.city} placeholder="e.g. Jounieh"
            onChange={(e) => setCustomer({ ...customer, city: e.target.value })} />
        </Field>
      </Card>

      {/* Products */}
      <Card className="mb-6">
        <h2 className="font-display text-2xl">Products</h2>
        <div className="mt-4 space-y-4">
          {lines.map((line, i) => (
            <ProductLine key={line.key} line={line} products={products}
              onChange={(changes) => updateLine(i, changes)}
              onRemove={lines.length > 1 ? () => setLines(lines.filter((_, j) => j !== i)) : null} />
          ))}
        </div>
        <Button type="button" variant="secondary" className="mt-4" onClick={() => setLines([...lines, emptyLine()])}>
          + Add another product
        </Button>
      </Card>

      {/* Money */}
      <Card className="mb-6 grid gap-4 sm:grid-cols-3">
        <Field label="Delivery fee ($)" hint="0 or empty if there was no delivery">
          <input className={inputClass} type="number" min={0} step="0.01" value={deliveryFee} placeholder="0"
            onChange={(e) => setDeliveryFee(e.target.value)} />
        </Field>
        <Field label="Paid by">
          <select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {availablePaymentMethods().map((key) => <option key={key} value={key}>{key === 'CASH_ON_DELIVERY' ? 'Cash' : PAYMENT_METHODS[key].label}</option>)}
          </select>
        </Field>
        <Field label="Note" hint="Optional, only you see it">
          <input className={inputClass} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </Card>

      <ErrorBox message={formError} />
      <Card className="flex flex-wrap items-center gap-4">
        <p className="mr-auto text-lg">
          Total: <strong>{formatPrice(total)}</strong>
          {Number(deliveryFee) > 0 && <span className="ml-2 text-sm text-mulberry/60">({formatPrice(subtotal)} + {formatPrice(Number(deliveryFee))} delivery)</span>}
        </p>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : '✓ Save as delivered'}</Button>
      </Card>
    </form>
  )
}
