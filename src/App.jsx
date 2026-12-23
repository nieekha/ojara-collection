import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { CartProvider } from './context/CartContext';
import { CatalogProvider } from './context/CatalogContext';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import { ContactPage, TrackOrderPage, PolicyPage } from './pages/InfoPages';
import NotFoundPage from './pages/NotFoundPage';
import Seo from './components/Seo';

// The admin panel is a separate bundle, downloaded only when /admin is opened.
const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<Store />} />
      </Routes>
    </BrowserRouter>
  );
}

function Store() {
  return (
    <CatalogProvider>
      <CartProvider>
        <Seo />
        <div className="min-h-screen flex flex-col bg-white text-[#0A0A0A]">
          <Header />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/track" element={<TrackOrderPage />} />
              <Route
                path="/faq"
                element={
                  <PolicyPage
                    title="Frequently Asked Questions"
                    body={`How long does delivery take?\nInside Kathmandu Valley: 1–2 business days (NPR 100, free over NPR 4,999).\nOutside Kathmandu Valley: 3–5 business days (NPR 200).\n\nWhat payment methods do you accept?\nWe accept Cash on Delivery (COD) and eSewa QR payments.\n\nCan I exchange a size?\nYes! Unworn items with tags intact can be exchanged within 7 days of delivery.`}
                  />
                }
              />
              <Route
                path="/policies/privacy-policy"
                element={
                  <PolicyPage
                    title="Privacy Policy"
                    body="Ojara Collection respects your privacy. Information collected during checkout (name, phone number, and delivery address) is used solely to fulfill and deliver your order across Nepal."
                  />
                }
              />
              <Route
                path="/policies/shipping-policy"
                element={
                  <PolicyPage
                    title="Shipping Policy"
                    body="Orders are dispatched from our Imadol, Kathmandu studio within 24 hours. Kathmandu Valley deliveries arrive in 1–2 business days; outside valley deliveries arrive in 3–5 business days."
                  />
                }
              />
              <Route
                path="/policies/exchange-refund-policy"
                element={
                  <PolicyPage
                    title="Exchange & Refund Policy"
                    body="Items may be exchanged within 7 days of delivery if unworn, unwashed, and in original packaging with tags attached. Please contact us at 9807497751 to arrange an exchange."
                  />
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
          <Footer />
          <CartDrawer />
        </div>
      </CartProvider>
    </CatalogProvider>
  );
}
