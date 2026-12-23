import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { api } from '../lib/api';

const inputCls = 'w-full bg-white border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black';

export function ContactPage() {
  const { STORE_INFO } = useCatalog();
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api('/contact', { method: 'POST', body: form });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <main
      className="pb-20 min-h-[70vh]"
      style={{ paddingTop: 'calc(var(--header-height) + 2rem)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-xs uppercase tracking-widest text-gray-400 mb-3">Get in touch</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold uppercase tracking-tight mb-12">
          Contact Us
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-6 text-sm text-gray-600">
            <div>
              <h3 className="font-bold text-black uppercase tracking-wider mb-1">Store Address</h3>
              <p>{STORE_INFO.address}</p>
            </div>
            <div>
              <h3 className="font-bold text-black uppercase tracking-wider mb-1">Phone</h3>
              <p>{STORE_INFO.phone}</p>
            </div>
            <div>
              <h3 className="font-bold text-black uppercase tracking-wider mb-1">Email</h3>
              <p>{STORE_INFO.email}</p>
            </div>
            <div>
              <h3 className="font-bold text-black uppercase tracking-wider mb-1">Hours</h3>
              <p>{STORE_INFO.hours || 'Sun – Fri: 10:00 AM – 7:00 PM · Saturday: 11:00 AM – 6:00 PM'}</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4 bg-gray-100 p-6 md:p-8 rounded-sm">
            {sent ? (
              <p className="text-sm font-medium text-black">
                Thank you for reaching out! Our team in Kathmandu will get back to you shortly.
              </p>
            ) : (
              <>
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={set('website')} />
                <input required type="text" placeholder="Your Name" maxLength={80} value={form.name} onChange={set('name')} className={inputCls} />
                <input required type="email" placeholder="Your Email" maxLength={120} value={form.email} onChange={set('email')} className={inputCls} />
                <textarea required rows={4} placeholder="How can we help?" maxLength={3000} value={form.message} onChange={set('message')} className={inputCls} />
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-black text-white py-3.5 text-sm uppercase tracking-wider font-medium hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {sending && <Loader2 size={16} className="animate-spin" />}
                  Send Message
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}

const STATUS_LABEL = {
  pending: 'Order received',
  confirmed: 'Confirmed — being prepared',
  shipped: 'Shipped — on its way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
const PAYMENT_LABEL = {
  unpaid: 'Pay on delivery',
  awaiting_verification: 'eSewa payment being verified',
  paid: 'Paid',
  refunded: 'Refunded',
};
const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];

export function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      setResult(await api('/orders/track', { method: 'POST', body: { orderNumber: orderId, phone } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const step = result ? STEPS.indexOf(result.status) : -1;

  return (
    <main
      className="pb-20 min-h-[65vh]"
      style={{ paddingTop: 'calc(var(--header-height) + 2.5rem)' }}
    >
      <div className="max-w-xl mx-auto px-4 text-center">
        <p className="text-xs uppercase tracking-widest text-gray-400 mb-3">Order Lookup</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold uppercase tracking-tight mb-4">
          Track Your Order
        </h1>
        <p className="text-sm text-gray-500 mb-8">
          Enter your order number (e.g. OC-7KQ2M9XA) and the phone number you ordered with.
        </p>

        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
          <input
            required
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Order number"
            maxLength={20}
            className="border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:border-black uppercase"
          />
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            maxLength={20}
            className="border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:border-black"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-black text-white px-6 py-3 text-sm uppercase tracking-wider font-medium hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Checking…' : 'Track'}
          </button>
        </form>

        {error && <p role="alert" className="mt-6 text-sm text-red-700">{error}</p>}

        {result && (
          <div className="mt-8 bg-gray-100 p-6 rounded-sm text-left space-y-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500">Order {result.orderNumber}</p>
              <p className="text-base font-semibold text-black mt-1">{STATUS_LABEL[result.status]}</p>
              <p className="text-xs text-gray-500 mt-1">{PAYMENT_LABEL[result.paymentStatus]}</p>
            </div>

            {result.status !== 'cancelled' && (
              <ol className="grid grid-cols-4 gap-1" aria-label="Order progress">
                {STEPS.map((s, i) => (
                  <li key={s} className="text-[10px] uppercase tracking-wider text-gray-500">
                    <div className={`h-1 mb-1.5 ${i <= step ? 'bg-black' : 'bg-gray-300'}`} />
                    {s}
                  </li>
                ))}
              </ol>
            )}

            {result.tracking && (
              <div className="bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-gray-500">Shipped with {result.tracking.courier}</p>
                  <p className="text-sm font-semibold text-black mt-1 break-all">{result.tracking.code}</p>
                </div>
                <a
                  href={result.tracking.url}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 bg-black text-white px-5 py-3 text-xs uppercase tracking-wider font-medium text-center hover:opacity-90"
                >
                  Track parcel
                </a>
              </div>
            )}

            <ul className="text-sm divide-y divide-gray-200">
              {result.items.map((it, i) => (
                <li key={i} className="py-2 flex justify-between gap-3">
                  <span>
                    {it.name} <span className="text-gray-500">· {[it.size, it.color].filter(Boolean).join(' · ')} × {it.quantity}</span>
                  </span>
                  <span className="shrink-0">NPR {(it.price * it.quantity).toLocaleString()}</span>
                </li>
              ))}
              <li className="py-2 flex justify-between text-gray-500">
                <span>Shipping</span>
                <span>{result.shippingFee ? `NPR ${result.shippingFee.toLocaleString()}` : 'FREE'}</span>
              </li>
              <li className="py-2 flex justify-between font-bold">
                <span>Total</span>
                <span>NPR {result.total.toLocaleString()}</span>
              </li>
            </ul>

            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-2">History</p>
              <ul className="space-y-1.5 text-xs text-gray-600">
                {result.events.map((e, i) => (
                  <li key={i}>
                    <span className="text-gray-400">{new Date(e.at.replace(' ', 'T') + 'Z').toLocaleString()}</span> — {e.note}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export function PolicyPage({ title, body }) {
  return (
    <main
      className="pb-20 min-h-[65vh]"
      style={{ paddingTop: 'calc(var(--header-height) + 2.5rem)' }}
    >
      <div className="max-w-3xl mx-auto px-4">
        <h1 className="font-display text-3xl md:text-4xl font-bold uppercase tracking-tight mb-6">
          {title}
        </h1>
        <p className="text-gray-600 leading-relaxed whitespace-pre-line text-sm md:text-base">
          {body}
        </p>
      </div>
    </main>
  );
}
