import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { getOrders } from '../../api/admin.js'
import { Card, ErrorBox, Loading, PageHeader, StatusBadge } from '../../components/admin/ui.jsx'
import useLoad from '../../hooks/useLoad.js'
import formatDate from '../../utils/formatDate.js'
import formatPrice from '../../utils/formatPrice.js'
import { ORDER_SOURCES, isManual } from '../../utils/orderSources.js'
import { placeLabel } from '../../utils/regions.js'

const FILTERS = ['', 'PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED']

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || ''
  const { pending } = useOutletContext() ?? {} // waiting orders, checked every 15 s by the admin frame
  // reloads when you change the filter, and by itself when a new order arrives
  const { data: orders, error, loading } = useLoad(() => getOrders(status), [status, pending])
  const navigate = useNavigate()

  return (
    <>
      <PageHeader title="Orders" subtitle="Click an order to see the customer's details and change its status">
        {/* For sales made in a WhatsApp / Instagram chat */}
        <Link to="/admin/orders/new"
          className="self-center rounded-full bg-mulberry px-5 py-2 text-sm tracking-wider text-cream hover:bg-mulberry-dark">
          + Manual order
        </Link>
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f || 'all'} type="button" onClick={() => setSearchParams(f ? { status: f } : {})}
            className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-wider ${
              status === f ? 'border-mulberry bg-mulberry text-cream' : 'border-gold-light hover:border-gold'
            }`}>
            {f ? f.toLowerCase() : 'All'}
          </button>
        ))}
      </div>

      <ErrorBox message={error} />
      {loading && !orders && <Loading />}

      {orders && (
        <Card className="overflow-x-auto p-0">
          {orders.length === 0 ? (
            <p className="p-6 text-sm text-mulberry/60">No orders here.</p>
          ) : (
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-gold-light/70 text-xs uppercase tracking-wider text-mulberry/60">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Deliver to</th>
                  <th className="px-5 py-3 text-center">Items</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-light/50">
                {orders.map((o) => (
                  <tr key={o.orderNumber} onClick={() => navigate(`/admin/orders/${o.orderNumber}`)}
                    className="cursor-pointer hover:bg-gold-light/15">
                    <td className="px-5 py-3 font-medium">
                      <Link to={`/admin/orders/${o.orderNumber}`} className="hover:text-gold-deep">{o.orderNumber}</Link>
                      {isManual(o) && <SourceBadge source={o.source} />}
                    </td>
                    <td className="px-5 py-3 text-mulberry/70">{formatDate(o.createdAt)}</td>
                    <td className="px-5 py-3">{o.customerName}</td>
                    <td className="px-5 py-3 text-mulberry/70">{o.city ? placeLabel(o) : '—'}</td>
                    <td className="px-5 py-3 text-center">{o.itemCount}</td>
                    <td className="px-5 py-3 text-right font-medium">{formatPrice(o.total)}</td>
                    <td className="px-5 py-3 text-mulberry/70">{o.paymentMethod === 'WHISH_TRANSFER' ? 'Whish' : 'Cash'}</td>
                    <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}
    </>
  )
}

/** Small tag under the order number: where you sold it (for manual orders) */
function SourceBadge({ source }) {
  const s = ORDER_SOURCES[source]
  return (
    <span className="mt-1 block w-fit rounded-full bg-gold-light/40 px-2 py-0.5 text-[11px] font-normal tracking-wide">
      {s?.icon} {s?.label ?? source}
    </span>
  )
}
