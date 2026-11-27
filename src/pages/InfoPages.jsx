import { useState } from 'react';
import { STORE_INFO } from '../data/catalog';

export function ContactPage() {
  const [sent, setSent] = useState(false);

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
              <p>Sun – Fri: 10:00 AM – 7:00 PM · Saturday: 11:00 AM – 6:00 PM</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="space-y-4 bg-gray-100 p-6 md:p-8 rounded-sm"
          >
            {sent ? (
              <p className="text-sm font-medium text-black">
                Thank you for reaching out! Our team in Kathmandu will get back to you shortly.
              </p>
            ) : (
              <>
                <input
                  required
                  type="text"
                  placeholder="Your Name"
                  className="w-full bg-white border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black"
                />
                <input
                  required
                  type="email"
                  placeholder="Your Email"
                  className="w-full bg-white border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black"
                />
                <textarea
                  required
                  rows={4}
                  placeholder="How can we help?"
                  className="w-full bg-white border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-black"
                />
                <button
                  type="submit"
                  className="w-full bg-black text-white py-3.5 text-sm uppercase tracking-wider font-medium hover:opacity-90 transition-opacity"
                >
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

export function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [result, setResult] = useState(null);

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
          Enter your Ojara Collection order number (e.g. OC-482910) to check its delivery status.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (orderId.trim()) {
              setResult({
                id: orderId.trim().toUpperCase(),
                status: 'In Transit — Out for Delivery in Kathmandu Valley',
              });
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Order Number (e.g. PT-482910)"
            className="flex-1 border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:border-black"
          />
          <button
            type="submit"
            className="bg-black text-white px-6 py-3 text-sm uppercase tracking-wider font-medium hover:opacity-90"
          >
            Track
          </button>
        </form>

        {result && (
          <div className="mt-8 bg-gray-100 p-6 rounded-sm text-left">
            <p className="text-xs uppercase tracking-wider text-gray-500">Order {result.id}</p>
            <p className="text-base font-semibold text-black mt-1">{result.status}</p>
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
