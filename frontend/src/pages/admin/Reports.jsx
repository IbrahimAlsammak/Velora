import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSalesReport } from '../../api/admin.js'
import ColumnChart from '../../components/admin/ColumnChart.jsx'
import { Card, ErrorBox, Loading, PageHeader } from '../../components/admin/ui.jsx'
import useLoad from '../../hooks/useLoad.js'
import formatPrice from '../../utils/formatPrice.js'

/** Words and labels for each period. */
const PERIODS = {
  DAY: {
    tab: 'Daily', current: 'Today', previous: 'yesterday', before: 'the day before', range: 'Last 30 days', labelEvery: 5,
    label: (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    long: (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
  },
  MONTH: {
    tab: 'Monthly', current: 'This month', previous: 'last month', before: 'the month before', range: 'Last 12 months', labelEvery: 1,
    label: (d) => d.toLocaleDateString('en-GB', { month: 'short' }),
    long: (d) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
  },
  YEAR: {
    tab: 'Yearly', current: 'This year', previous: 'last year', before: 'the year before', range: 'Last 5 years', labelEvery: 1,
    label: (d) => String(d.getFullYear()),
    long: (d) => String(d.getFullYear()),
  },
}

/** "2026-11-09" -> a date (read as a plain calendar day, no time-zone shift) */
const toDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** The numbers of one chart column, in the same shape as the boxes at the top use. */
function summaryOf(b) {
  if (!b) return null
  const sales = Number(b.sales)
  return {
    orders: b.orders,
    sales,
    profit: b.profit,
    averageOrder: b.orders ? sales / b.orders : 0,
    margin: b.profit != null && sales > 0 ? Math.round((Number(b.profit) / sales) * 1000) / 10 : null,
  }
}

const compactMoney = (v) => (v >= 1000 ? `$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}K` : `$${Math.round(v)}`)

export default function Reports() {
  const [period, setPeriod] = useState('DAY')
  const [measure, setMeasure] = useState('sales') // 'sales', 'profit' or 'orders'
  const { data: report, error, loading } = useLoad(() => getSalesReport(period), [period])
  const words = PERIODS[period]
  // A column you clicked on the chart (or a row in the table) -> the boxes at the top show THAT day / week / month
  const [picked, setPicked] = useState(null) // { period, key }
  const tilesRef = useRef(null)
  const pickedIndex = picked?.period === period ? (report?.buckets ?? []).findIndex((b) => b.start === picked.key) : -1
  const pickedBucket = pickedIndex >= 0 ? report.buckets[pickedIndex] : null

  function pick(key) {
    setPicked(key ? { period, key } : null)
    // the boxes are scrolled away (e.g. on a phone)? -> bring them into view
    const top = tilesRef.current?.getBoundingClientRect().top
    if (key && top !== undefined && top < 0) tilesRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // What the 4 boxes show: the picked column vs the one before it, or (nothing picked) today / this week / this month
  const shown = pickedBucket ? summaryOf(pickedBucket) : report?.current
  const before = pickedBucket ? summaryOf(report.buckets[pickedIndex - 1]) : report?.previous
  const shownName = pickedBucket ? words.long(toDate(pickedBucket.start)) : words.current.toLowerCase()
  const vs = pickedBucket ? words.before : words.previous

  const chartData = (report?.buckets ?? []).map((b) => {
    const date = toDate(b.start)
    return {
      key: b.start,
      label: words.label(date),
      tooltipLabel: `${words.long(date)} · ${b.orders} ${b.orders === 1 ? 'order' : 'orders'}`,
      value: measure === 'sales' ? Number(b.sales) : measure === 'profit' ? Number(b.profit ?? 0) : b.orders,
    }
  })
  const money = measure !== 'orders'

  return (
    <>
      <PageHeader title="Sales report"
        subtitle="Only delivered orders, products only (delivery fees not counted) · profit = sales minus the cost price of the pieces · times in Lebanon time" />

      {/* Filters: one row, above everything */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Toggle options={Object.entries(PERIODS).map(([k, v]) => [k, v.tab])} value={period} onChange={setPeriod} />
        <Toggle options={[['sales', 'Sales ($)'], ['profit', 'Profit ($)'], ['orders', 'Orders']]} value={measure} onChange={setMeasure} />
      </div>

      <ErrorBox message={error} />
      {loading && !report && <Loading />}

      {report && (
        <div className={loading ? 'opacity-60 transition-opacity' : ''}>
          {/* Some sold products have no cost price -> their profit can't be counted */}
          {report.piecesWithoutCost > 0 && (
            <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {report.piecesWithoutCost} {report.piecesWithoutCost === 1 ? 'piece' : 'pieces'} sold in this range{' '}
              {report.piecesWithoutCost === 1 ? 'has' : 'have'} no cost price, so {report.piecesWithoutCost === 1 ? 'it is' : 'they are'} left
              out of the profit. Add the cost price in <Link to="/admin/products" className="font-medium underline">Products</Link>.
            </p>
          )}

          {/* This period vs the previous one - or the column you clicked on the chart */}
          <div ref={tilesRef} className="mb-3 flex min-h-8 scroll-mt-4 flex-wrap items-center gap-3 text-sm">
            {pickedBucket ? (
              <>
                <span className="rounded-full bg-mulberry px-3 py-1 font-medium text-cream">Showing {shownName}</span>
                <button type="button" onClick={() => pick(null)} className="text-gold-deep hover:underline">
                  ← Back to {words.current.toLowerCase()}
                </button>
              </>
            ) : (
              <span className="text-mulberry/60">Tip: click a column on the chart to see that {{ DAY: 'day', MONTH: 'month', YEAR: 'year' }[period]} here.</span>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label={`Sales · ${shownName}`} value={formatPrice(shown.sales)}
              now={Number(shown.sales)} before={before ? Number(before.sales) : null} vs={vs} />
            <StatTile label={`Profit · ${shownName}`}
              value={shown.profit == null ? '—' : formatPrice(shown.profit)}
              note={shown.margin == null ? null : `You keep ${shown.margin}% of sales`}
              now={Number(shown.profit ?? 0)} before={before ? Number(before.profit ?? 0) : null} vs={vs} />
            <StatTile label={`Orders · ${shownName}`} value={shown.orders}
              now={shown.orders} before={before ? before.orders : null} vs={vs} />
            <StatTile label={`Average order · ${shownName}`} value={formatPrice(shown.averageOrder)}
              now={Number(shown.averageOrder)} before={before ? Number(before.averageOrder) : null} vs={vs} />
          </div>

          {/* Chart */}
          <Card className="mt-6">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl">
                {measure === 'sales' ? 'Sales' : measure === 'profit' ? 'Profit' : 'Orders'} <span className="text-mulberry/50">· {words.range.toLowerCase()}</span>
              </h2>
              <p className="text-sm text-mulberry/70">
                Total: <strong>{formatPrice(report.total.sales)}</strong>
                {report.total.profit != null && <> · profit <strong>{formatPrice(report.total.profit)}</strong>{report.total.margin != null && ` (${report.total.margin}%)`}</>}
                {' '}· {report.total.orders} orders · {report.total.items} pieces
              </p>
            </div>
            <ColumnChart
              data={chartData}
              labelEvery={words.labelEvery}
              formatValue={money ? (v) => formatPrice(v) : (v) => `${v} ${v === 1 ? 'order' : 'orders'}`}
              formatTick={money ? compactMoney : (v) => (Number.isInteger(v) ? String(v) : '')}
              selectedKey={pickedBucket?.start ?? null}
              onSelect={pick}
            />
          </Card>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
            {/* The same numbers as a table (newest first) */}
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-105 text-left text-sm">
                <thead className="border-b border-gold-light/70 text-xs uppercase tracking-wider text-mulberry/60">
                  <tr>
                    <th className="px-5 py-3">{{ DAY: 'Day', MONTH: 'Month', YEAR: 'Year' }[period]}</th>
                    <th className="px-5 py-3 text-right">Orders</th>
                    <th className="px-5 py-3 text-right">Pieces</th>
                    <th className="px-5 py-3 text-right">Sales</th>
                    <th className="px-5 py-3 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold-light/50">
                  {[...report.buckets].reverse().map((b) => (
                    <tr key={b.start} onClick={() => pick(b.start === pickedBucket?.start ? null : b.start)}
                      className={`cursor-pointer hover:bg-gold-light/20 ${b.start === pickedBucket?.start ? 'bg-gold-light/40 font-medium' : b.orders === 0 ? 'text-mulberry/40' : ''}`}>
                      <td className="px-5 py-2.5">{words.long(toDate(b.start))}</td>
                      <td className="px-5 py-2.5 text-right">{b.orders}</td>
                      <td className="px-5 py-2.5 text-right">{b.items}</td>
                      <td className="px-5 py-2.5 text-right font-medium">{formatPrice(b.sales)}</td>
                      <td className="px-5 py-2.5 text-right">{b.profit == null ? '—' : formatPrice(b.profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {/* Best sellers in the whole range */}
            <Card className="h-fit">
              <h2 className="font-display text-2xl">Best sellers</h2>
              <p className="text-xs text-mulberry/60">{words.range} · by pieces sold</p>
              {report.topProducts.length === 0 ? (
                <p className="mt-4 text-sm text-mulberry/60">No sales in this period yet.</p>
              ) : (
                <ol className="mt-4 space-y-3 text-sm">
                  {report.topProducts.map((p, i) => (
                    <li key={p.name} className="flex items-baseline gap-3">
                      <span className="w-4 text-mulberry/40">{i + 1}</span>
                      <span className="flex-1">{p.name}</span>
                      <span className="text-right">
                        <span className="font-medium">{p.quantity} pcs</span>
                        <span className="block text-xs text-mulberry/60">{formatPrice(p.sales)}</span>
                        {p.profit != null && <span className="block text-xs text-green-800">profit {formatPrice(p.profit)}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}

/** A row of connected buttons, one selected. */
function Toggle({ options, value, onChange }) {
  return (
    <div className="inline-flex rounded-full border border-gold-light bg-white/70 p-1">
      {options.map(([key, label]) => (
        <button key={key} type="button" onClick={() => onChange(key)}
          className={`rounded-full px-4 py-1.5 text-sm transition ${
            value === key ? 'bg-mulberry text-cream' : 'text-mulberry hover:text-gold-deep'
          }`}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** A big number with "+12% vs last week" underneath. */
function StatTile({ label, value, now, before, vs, note }) {
  let change = null
  if (before == null) {
    change = { text: 'Nothing earlier in this chart to compare', up: false, down: false }
  } else if (before > 0) {
    const pct = Math.round(((now - before) / before) * 100)
    change = { text: `${pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : ''}${pct}% vs ${vs}`, up: pct > 0, down: pct < 0 }
  } else if (now > 0) {
    change = { text: `▲ new vs ${vs} (0)`, up: true, down: false }
  }
  return (
    <Card>
      <p className="text-xs uppercase tracking-wider text-mulberry/60">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      <p className={`mt-1 text-xs ${change?.up ? 'text-green-800' : change?.down ? 'text-red-700' : 'text-mulberry/50'}`}>
        {change ? change.text : `No change vs ${vs}`}
      </p>
      {note && <p className="mt-1 text-xs text-mulberry/60">{note}</p>}
    </Card>
  )
}
