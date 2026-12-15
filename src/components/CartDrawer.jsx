import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, CheckCircle2, Loader2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import { getDiscountedPrice } from '../data/catalog';
import { api } from '../lib/api';
import { srcSet, SIZES } from '../lib/img';

export default function CartDrawer() {
  const { STORE_INFO, ESEWA } = useCatalog();
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
  } = useCart();

  const [checkoutMode, setCheckoutMode] = useState(false);
  const [region, setRegion] = useState('valley');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [orderPlaced, setOrderPlaced] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', note: '', website: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isCartOpen) return null;

  // null means the admin switched free delivery off; missing means the built-in default.
  const freeAbove = 'freeValleyAbove' in STORE_INFO.shipping ? STORE_INFO.shipping.freeValleyAbove : 4999;
  const shippingFee =
    freeAbove !== null && subtotal >= freeAbove && region === 'valley'
      ? 0
      : region === 'valley'
      ? STORE_INFO.shipping.valley
      : STORE_INFO.shipping.outsideValley;
  const total = subtotal + (items.length ? shippingFee : 0);

  // Sends the order to the backend, which re-checks every price, size and
  // stock level and returns the real order number and total.
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api('/orders', {
        method: 'POST',
        body: {
          customer: { name: form.name, phone: form.phone, address: form.address, region, note: form.note },
          paymentMethod,
          items: items.map((i) => ({ productId: i.product.id, size: i.size, color: i.color, quantity: i.quantity })),
          website: form.website,
        },
      });
      setOrderPlaced({ ...res, customerName: form.name });
      clearCart();
      setForm({ name: '', phone: '', address: '', note: '', website: '' });
    } catch (err) {
      setError(err.message || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const closeAll = () => {
    setIsCartOpen(false);
    setCheckoutMode(false);
    setOrderPlaced(null);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={closeAll}
      />

      <div className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200">
          <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
            {orderPlaced
              ? 'Order Status'
              : checkoutMode
              ? 'Checkout'
              : `Your Bag (${items.reduce((s, i) => s + i.quantity, 0)})`}
          </h2>
          <button
            onClick={closeAll}
            className="p-1 text-gray-500 hover:text-black transition-colors"
            aria-label="Close bag"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {orderPlaced ? (
            <div className="text-center py-8 space-y-5">
              <CheckCircle2 size={48} className="mx-auto text-black" />
              <div>
                <h3 className="font-display text-2xl font-bold text-black">
                  {orderPlaced.paymentMethod === 'esewa'
                    ? 'Order Placed — Awaiting Verification'
                    : 'Order Confirmed!'}
                </h3>
                <p className="text-sm text-gray-500 mt-2">
                  Thank you for shopping with {STORE_INFO.name}, {orderPlaced.customerName}.
                </p>
              </div>
              <div className="bg-gray-100 px-6 py-5 rounded-sm">
                <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">
                  Your Order Number
                </p>
                <p className="font-display text-2xl font-bold tracking-wide text-black">
                  {orderPlaced.orderNumber}
                </p>
                <p className="text-sm text-gray-600 mt-3">
                  Total: <span className="font-bold">NPR {orderPlaced.total.toLocaleString()}</span>
                </p>
                <p className="text-xs text-gray-500 mt-2">Save this number to track your order.</p>
              </div>
              {orderPlaced.paymentMethod === 'esewa' && (
                <div className="border border-black px-5 py-4 text-left text-sm space-y-2">
                  <p className="text-xs uppercase tracking-wider font-semibold">Pay with eSewa</p>
                  {ESEWA?.qrImage && (
                    <img loading="lazy" decoding="async" src={ESEWA.qrImage} alt="eSewa QR code" className="w-44 h-44 object-contain mx-auto" />
                  )}
                  <p>
                    eSewa ID: <span className="font-bold">{ESEWA?.id || STORE_INFO.phone}</span>
                    {ESEWA?.name ? ` (${ESEWA.name})` : ''}
                  </p>
                  <p>
                    Amount: <span className="font-bold">NPR {orderPlaced.total.toLocaleString()}</span> · Remark:{' '}
                    <span className="font-bold">{orderPlaced.orderNumber}</span>
                  </p>
                  {ESEWA?.instructions && <p className="text-gray-500 text-xs">{ESEWA.instructions}</p>}
                </div>
              )}
              <Link
                to="/track"
                onClick={closeAll}
                className="block text-xs underline text-gray-500 hover:text-black"
              >
                Track this order
              </Link>
              <button
                onClick={closeAll}
                className="w-full bg-black text-white py-3.5 text-sm uppercase tracking-wider font-medium hover:opacity-90 transition-opacity"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag size={40} className="text-gray-300" />
              <p className="text-gray-500 text-sm">Your shopping bag is currently empty.</p>
              <button
                onClick={closeAll}
                className="border border-black px-6 py-2.5 text-xs uppercase tracking-widest font-medium hover:bg-black hover:text-white transition-colors"
              >
                Explore Store
              </button>
            </div>
          ) : checkoutMode ? (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-5">
              {/* Hidden from people; bots that fill it are rejected. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Aarav Shrestha"
                  className="w-full border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">
                  Phone Number
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="98XXXXXXXX"
                  className="w-full border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">
                  Delivery Zone
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRegion('valley')}
                    className={`py-2.5 px-3 text-xs uppercase tracking-wider border ${
                      region === 'valley'
                        ? 'border-black bg-black text-white'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    Kathmandu Valley (NPR {STORE_INFO.shipping.valley})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegion('outside')}
                    className={`py-2.5 px-3 text-xs uppercase tracking-wider border ${
                      region === 'outside'
                        ? 'border-black bg-black text-white'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    Outside Valley (NPR {STORE_INFO.shipping.outsideValley})
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">
                  Delivery Address
                </label>
                <input
                  required
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, Ward, City"
                  className="w-full border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-3 text-xs uppercase tracking-wider border ${
                      paymentMethod === 'cod'
                        ? 'border-black bg-black text-white'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('esewa')}
                    className={`py-2.5 px-3 text-xs uppercase tracking-wider border ${
                      paymentMethod === 'esewa'
                        ? 'border-black bg-black text-white'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    eSewa QR
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutMode(false)}
                className="text-xs underline text-gray-500 hover:text-black"
              >
                ← Back to bag
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {items.map((item) => {
                const price = getDiscountedPrice(item.product);
                return (
                  <div
                    key={`${item.product.id}-${item.size}-${item.color}`}
                    className="flex gap-4 pb-5 border-b border-gray-100"
                  >
                    <img loading="lazy" decoding="async"
                      src={item.product.images?.[0]}
                      srcSet={srcSet(item.product.images?.[0])}
                      sizes={SIZES.thumb}
                      alt={item.product.name}
                      className="w-20 h-24 object-cover bg-gray-100 rounded-sm shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <h4 className="text-sm font-medium text-black uppercase truncate">
                          {item.product.name}
                        </h4>
                        <button
                          onClick={() =>
                            removeItem(item.product.id, item.size, item.color)
                          }
                          className="text-gray-400 hover:text-black shrink-0"
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Size: {item.size} · {item.color}
                      </p>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center border border-gray-200">
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.size, item.color, -1)
                            }
                            className="p-1.5 hover:bg-gray-100"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="px-3 text-xs font-medium">{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.size, item.color, 1)
                            }
                            className="p-1.5 hover:bg-gray-100"
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-black">
                          NPR {(price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!orderPlaced && items.length > 0 && (
          <div className="border-t border-gray-200 px-6 py-5 bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>NPR {subtotal.toLocaleString()}</span>
              </div>
              {checkoutMode && (
                <div className="flex justify-between text-gray-500">
                  <span>Shipping</span>
                  <span>
                    {shippingFee === 0 ? 'FREE' : `NPR ${shippingFee.toLocaleString()}`}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-black pt-1">
                <span>Total</span>
                <span>NPR {(checkoutMode ? total : subtotal).toLocaleString()}</span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                {error}
              </p>
            )}
            {checkoutMode ? (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full bg-black text-white py-3.5 text-sm uppercase tracking-wider font-medium hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Placing Order…' : 'Place Order'}
              </button>
            ) : (
              <button
                onClick={() => setCheckoutMode(true)}
                className="w-full bg-black text-white py-3.5 text-sm uppercase tracking-wider font-medium hover:opacity-90 transition-opacity"
              >
                Proceed to Checkout →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
