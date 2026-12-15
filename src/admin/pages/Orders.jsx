import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useLoad, PageHeader, Loading, ErrorBox, Badge, Input, Button, npr, when, LABEL } from '../ui';

const TABS = [
  ['', 'All'], ['pending', 'Pending'], ['awaiting_payment', 'Verify eSewa'], ['confirmed', 'Confirmed'],
  ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'],
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const q = params.get('q') || '';
  const page = Number(params.get('page') || 1);
  const [search, setSearch] = useState(q);
  const qs = new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(page) }).toString();
  const { data, error, loading, reload } = useLoad(`/orders?${qs}`);
  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, q, page: 1, ...next }).filter(([k, v]) => v !== '' && v !== undefined && !(k === 'page' && Number(v) === 1))));

  return (
    <>
      <PageHeader title="Orders" subtitle="Every order placed on the website. Open one to confirm it, mark it paid or shipped." />
      <div className="flex flex-wrap gap-1.5 mb-4">
        {TABS.map(([v, label]) => (
          <button key={v} onClick={() => go({ status: v })} className={`px-3 py-1.5 rounded text-sm ${status === v ? 'bg-black text-white' : 'bg-white border border-gray-200 hover:border-black'}`}>{label}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go({ q: search.trim() }); }} className="flex gap-2 mb-4 max-w-md">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order number, name or phone" />
        <Button type="submit" variant="secondary" aria-label="Search"><Search size={15} /></Button>
      </form>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <Loading /> : data && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-gray-500 border-b border-gray-100">
              <tr><th className="px-4 py-2.5 font-medium">Order</th><th className="px-4 font-medium">Customer</th><th className="px-4 font-medium">Status</th><th className="px-4 font-medium">Payment</th><th className="px-4 font-medium text-right">Total</th><th className="px-4 font-medium">Placed</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.orders.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No orders here.</td></tr>}
              {data.orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-mono text-xs underline">{o.order_number}</Link></td>
                  <td className="px-4"><div>{o.customer_name}</div><div className="text-xs text-gray-500">{o.phone} · {LABEL[o.region]}</div></td>
                  <td className="px-4"><Badge value={o.status} /></td>
                  <td className="px-4"><div className="text-xs text-gray-500 mb-0.5">{LABEL[o.payment_method]}</div><Badge value={o.payment_status} /></td>
                  <td className="px-4 text-right font-medium whitespace-nowrap">{npr(o.total)}<div className="text-xs text-gray-400 font-normal">{o.item_count} item{o.item_count === 1 ? '' : 's'}</div></td>
                  <td className="px-4 text-xs text-gray-500 whitespace-nowrap">{when(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.total > data.pageSize && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm">
              <span className="text-gray-500">{data.total} orders</span>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={page <= 1} onClick={() => go({ page: page - 1 })}>Previous</Button>
                <Button variant="secondary" disabled={page * data.pageSize >= data.total} onClick={() => go({ page: page + 1 })}>Next</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
