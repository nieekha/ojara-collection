import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Phone } from 'lucide-react';
import { useLoad, PageHeader, Card, Loading, ErrorBox, Badge, Button, Field, Textarea, Input, Thumb, npr, when, LABEL, adminApi, useToast } from '../ui';
import { COURIER, trackingUrl } from '../../../shared/courier.js';

const NEXT = {
  pending: [['confirmed', 'Confirm order'], ['cancelled', 'Cancel order']],
  confirmed: [['shipped', 'Mark shipped'], ['cancelled', 'Cancel order']],
  shipped: [['delivered', 'Mark delivered']],
  delivered: [],
  cancelled: [['pending', 'Reopen order']],
};

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: o, error, loading, reload } = useLoad(`/orders/${id}`);
  const [note, setNote] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => { if (o) setAdminNote(o.admin_note); }, [o?.admin_note]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (o) setCode(o.tracking_code); }, [o?.tracking_code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !o) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const update = async (body, label) => {
    if (body.status === 'cancelled' && !window.confirm('Cancel this order? The customer will see it as cancelled.')) return;
    setBusy(label);
    try {
      await adminApi(`/orders/${id}`, { method: 'PATCH', body: { ...body, note } });
      setNote('');
      toast('Order updated');
      await reload();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };

  return (
    <>
      <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black mb-3"><ChevronLeft size={16} /> Orders</Link>
      <PageHeader
        title={<span className="font-mono">{o.order_number}</span>}
        subtitle={`Placed ${when(o.created_at)}`}
        actions={<><Badge value={o.status} /><Badge value={o.payment_status} /></>}
      />
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card title="Items">
            <ul className="divide-y divide-gray-100 -my-2">
              {o.items.map((it) => (
                <li key={it.id} className="flex gap-3 py-3">
                  <Thumb src={it.image} />
                  <div className="flex-1 text-sm">
                    <div className="font-medium">{it.product_name}</div>
                    <div className="text-xs text-gray-500">{[it.size && `Size ${it.size}`, it.color].filter(Boolean).join(' · ')}</div>
                  </div>
                  <div className="text-sm text-right whitespace-nowrap">{it.quantity} × {npr(it.unit_price)}<div className="font-medium">{npr(it.quantity * it.unit_price)}</div></div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 pt-3 border-t border-gray-100 text-sm space-y-1">
              <div className="flex justify-between text-gray-500"><dt>Subtotal</dt><dd>{npr(o.subtotal)}</dd></div>
              <div className="flex justify-between text-gray-500"><dt>Shipping ({LABEL[o.region]})</dt><dd>{o.shipping_fee ? npr(o.shipping_fee) : 'Free'}</dd></div>
              <div className="flex justify-between font-semibold text-base"><dt>Total</dt><dd>{npr(o.total)}</dd></div>
            </dl>
          </Card>

          <Card title="Update order">
            <div className="space-y-4">
              {['confirmed', 'shipped', 'delivered'].includes(o.status) && (
                <div>
                  <Field label={`${COURIER} tracking code`} hint={o.status === 'confirmed' ? 'Paste it here, then press “Mark shipped”. The customer gets a tracking link.' : 'The customer sees this with a tracking link on Track Your Order.'}>
                    <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={40} placeholder="e.g. KTMKTM12345-1234567" autoComplete="off" spellCheck={false} />
                  </Field>
                  <div className="flex flex-wrap gap-2 mt-2 empty:hidden">
                    {o.status !== 'confirmed' && code.trim() !== o.tracking_code && (
                      <Button variant="secondary" loading={busy === 'code'} onClick={() => update({ tracking_code: code }, 'code')}>Save tracking code</Button>
                    )}
                    {o.tracking_code && (
                      <a href={trackingUrl(o.tracking_code)} target="_blank" rel="noreferrer" className="text-sm underline py-2">Open on {COURIER}</a>
                    )}
                  </div>
                </div>
              )}
              <Field label="Message to the customer (optional)" hint="Shown on Track Your Order with this update.">
                <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Arriving tomorrow afternoon" />
              </Field>
              <div className="flex flex-wrap gap-2">
                {NEXT[o.status].map(([s, label]) => (
                  <Button key={s} variant={s === 'cancelled' ? 'danger' : 'primary'} loading={busy === s} onClick={() => update(s === 'shipped' ? { status: s, tracking_code: code } : { status: s }, s)}>{label}</Button>
                ))}
                {o.payment_status !== 'paid' && o.status !== 'cancelled' && (
                  <Button variant="secondary" loading={busy === 'paid'} onClick={() => update({ payment_status: 'paid' }, 'paid')}>
                    {o.payment_method === 'esewa' ? 'eSewa payment received' : 'Mark paid'}
                  </Button>
                )}
                {o.payment_status === 'paid' && (
                  <Button variant="ghost" loading={busy === 'refunded'} onClick={() => update({ payment_status: 'refunded' }, 'refunded')}>Mark refunded</Button>
                )}
                {note && <Button variant="ghost" loading={busy === 'note'} onClick={() => update({}, 'note')}>Send message only</Button>}
              </div>
            </div>
          </Card>

          <Card title="History">
            <ol className="space-y-3">
              {o.events.map((e) => (
                <li key={e.id} className="text-sm flex gap-3">
                  <span className="text-xs text-gray-400 w-40 shrink-0">{when(e.created_at)}</span>
                  <span><Badge value={e.status} /> <span className="ml-1">{e.note}</span>{e.admin_name && <span className="text-xs text-gray-400"> — {e.admin_name}</span>}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Customer">
            <div className="text-sm space-y-2">
              <div className="font-medium">{o.customer_name}</div>
              <a href={`tel:${o.phone}`} className="flex items-center gap-1.5 underline"><Phone size={13} /> {o.phone}</a>
              <div className="text-gray-600 whitespace-pre-line">{o.address}</div>
              <div className="text-xs text-gray-500">{LABEL[o.region]}</div>
              {o.customer_note && <div className="bg-gray-50 p-2 rounded text-gray-700">“{o.customer_note}”</div>}
            </div>
          </Card>
          <Card title="Payment">
            <div className="text-sm space-y-1">
              <div>{LABEL[o.payment_method]}</div>
              <Badge value={o.payment_status} />
              {o.payment_status === 'awaiting_verification' && <p className="text-xs text-gray-500 pt-1">Check your eSewa app for {npr(o.total)} with remark {o.order_number}, then press “eSewa payment received”.</p>}
            </div>
          </Card>
          <Card title="Private notes">
            <Textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Only admins see this." maxLength={2000} />
            <Button variant="secondary" className="mt-2" loading={busy === 'admin_note'} disabled={adminNote === o.admin_note} onClick={() => update({ admin_note: adminNote }, 'admin_note')}>Save note</Button>
          </Card>
        </div>
      </div>
    </>
  );
}
