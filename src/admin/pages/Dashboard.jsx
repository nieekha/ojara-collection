import { Link } from 'react-router-dom';
import { useLoad, PageHeader, Card, Loading, ErrorBox, Badge, npr, when } from '../ui';
import { useAdmin } from '../AdminApp';

export default function Dashboard() {
  const { admin } = useAdmin();
  const { data, error, loading, reload } = useLoad('/dashboard');
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { counts, month, recent } = data;

  const tiles = [
    { label: 'New orders to confirm', value: counts.pending_orders, to: '/admin/orders?status=pending', urgent: counts.pending_orders > 0 },
    { label: 'eSewa payments to verify', value: counts.awaiting_payment, to: '/admin/orders?status=awaiting_payment', urgent: counts.awaiting_payment > 0 },
    { label: 'Orders in progress', value: counts.in_progress, to: '/admin/orders?status=confirmed' },
    { label: 'Unread messages', value: counts.unread_messages, to: '/admin/messages', urgent: counts.unread_messages > 0 },
  ];

  return (
    <>
      <PageHeader title={`Hello, ${admin.name.split(' ')[0]}`} subtitle="Here's what needs your attention." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className={`bg-white border rounded-lg p-4 hover:border-black transition-colors ${t.urgent ? 'border-black' : 'border-gray-200'}`}>
            <div className="text-3xl font-semibold">{t.value}</div>
            <div className="text-xs text-gray-500 mt-1">{t.label}</div>
          </Link>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Recent orders" className="lg:col-span-2" actions={<Link to="/admin/orders" className="text-xs underline">All orders</Link>}>
          {recent.length === 0 ? (
            <p className="text-sm text-gray-500">No orders yet. They appear here as soon as a customer checks out.</p>
          ) : (
            <ul className="divide-y divide-gray-100 -my-2">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:bg-gray-50 -mx-2 px-2 rounded">
                    <span className="font-mono text-xs">{o.order_number}</span>
                    <span className="text-sm flex-1 min-w-[8rem] truncate">{o.customer_name}</span>
                    <Badge value={o.status} />
                    {o.payment_status === 'awaiting_verification' && <Badge value="awaiting_verification" />}
                    <span className="text-sm font-medium w-24 text-right">{npr(o.total)}</span>
                    <span className="text-xs text-gray-400 w-full sm:w-auto">{when(o.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="space-y-4">
          <Card title="This month">
            <div className="text-2xl font-semibold">{npr(month.revenue)}</div>
            <div className="text-xs text-gray-500">{month.orders} orders (cancelled not counted)</div>
          </Card>
          <Card title="Catalog">
            <div className="text-sm">{counts.live_products} products live</div>
            {counts.out_of_stock > 0 && <div className="text-sm text-gray-500">{counts.out_of_stock} marked out of stock</div>}
            <Link to="/admin/products" className="text-xs underline mt-2 inline-block">Manage products</Link>
          </Card>
        </div>
      </div>
    </>
  );
}
