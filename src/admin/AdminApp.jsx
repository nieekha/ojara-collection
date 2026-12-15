// Admin panel at /admin. Loaded only when someone opens /admin, so shoppers
// never download it.
import { createContext, useContext, useEffect, useState } from 'react';
import { Routes, Route, NavLink, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, Shirt, Home, Store, Mail, ShieldCheck, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { adminApi, Button, Field, Input, ToastProvider, ErrorBox, Loading } from './ui';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Products from './pages/Products';
import ProductEdit from './pages/ProductEdit';
import Homepage from './pages/Homepage';
import Settings from './pages/Settings';
import Messages from './pages/Messages';
import Account from './pages/Account';

const AuthCtx = createContext(null);
export const useAdmin = () => useContext(AuthCtx);

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Shirt },
  { to: '/admin/homepage', label: 'Homepage', icon: Home },
  { to: '/admin/settings', label: 'Store settings', icon: Store },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/account', label: 'Account & security', icon: ShieldCheck },
];

export default function AdminApp() {
  const [state, setState] = useState({ loading: true, admin: null, needsSetup: false });

  const check = async () => {
    try {
      const { admin, needsSetup } = await adminApi('/session');
      setState({ loading: false, admin, needsSetup });
    } catch {
      setState({ loading: false, admin: null, needsSetup: false });
    }
  };

  // If the session runs out while working, go back to the sign-in screen.
  useEffect(() => {
    const onExpired = () => setState((s) => (s.admin ? { loading: false, admin: null, needsSetup: false } : s));
    window.addEventListener('ojara-admin-signed-out', onExpired);
    return () => window.removeEventListener('ojara-admin-signed-out', onExpired);
  }, []);

  useEffect(() => {
    document.title = 'Admin · Ojara Collection';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    check();
    return () => meta.remove();
  }, []);

  if (state.loading) return <div className="min-h-screen bg-gray-50"><Loading /></div>;

  return (
    <ToastProvider>
      <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
        {state.admin ? (
          <AuthCtx.Provider value={{ admin: state.admin, signOut: () => setState({ loading: false, admin: null, needsSetup: false }) }}>
            <Shell />
          </AuthCtx.Provider>
        ) : (
          <SignIn needsSetup={state.needsSetup} onDone={check} />
        )}
      </div>
    </ToastProvider>
  );
}

function Shell() {
  const { admin, signOut } = useAdmin();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const logout = async () => {
    await adminApi('/logout', { method: 'POST' }).catch(() => {});
    signOut();
    navigate('/admin');
  };

  const nav = (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2 rounded text-sm ${isActive ? 'bg-black text-white' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <Icon size={16} /> {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 h-screen sticky top-0 bg-white border-r border-gray-200 p-4">
        <Brand />
        <div className="mt-6 flex-1">{nav}</div>
        <Footer admin={admin} logout={logout} />
      </aside>

      {/* Top bar (mobile) */}
      <header className="lg:hidden flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-30">
        <Brand />
        <button aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
      </header>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="relative bg-white w-64 p-4 flex flex-col">
            <button aria-label="Close menu" className="self-end mb-4" onClick={() => setOpen(false)}><X size={20} /></button>
            <div className="flex-1">{nav}</div>
            <Footer admin={admin} logout={logout} />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductEdit />} />
          <Route path="products/:id" element={<ProductEdit />} />
          <Route path="homepage" element={<Homepage />} />
          <Route path="settings" element={<Settings />} />
          <Route path="messages" element={<Messages />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<p className="text-sm">Page not found. <Link className="underline" to="/admin">Go to dashboard</Link></p>} />
        </Routes>
      </main>
    </div>
  );
}

const Brand = () => (
  <Link to="/admin" className="flex items-center gap-2">
    <img src="/ojara-logo-dark.png" alt="Ojara Collection" className="h-6 w-auto" />
    <span className="text-xs uppercase tracking-widest text-gray-500">Admin</span>
  </Link>
);

const Footer = ({ admin, logout }) => (
  <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
    <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-gray-500 hover:text-black px-3"><ExternalLink size={13} /> View store</a>
    <div className="px-3 text-xs text-gray-500 truncate">{admin.name} · {admin.email}</div>
    <button onClick={logout} className="flex items-center gap-2 text-sm text-gray-700 hover:text-black px-3 py-1"><LogOut size={15} /> Sign out</button>
  </div>
);

function SignIn({ needsSetup, onDone }) {
  const [form, setForm] = useState({ token: '', name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (needsSetup && form.password !== form.confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      if (needsSetup) await adminApi('/setup', { method: 'POST', body: { token: form.token.trim(), name: form.name, email: form.email, password: form.password } });
      else await adminApi('/login', { method: 'POST', body: { email: form.email, password: form.password } });
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-gray-200 rounded-lg p-6 space-y-4">
        <div className="text-center mb-2">
          <img src="/ojara-logo-dark.png" alt="Ojara Collection" className="h-8 mx-auto" />
          <h1 className="mt-4 text-lg font-semibold">{needsSetup ? 'Create the first admin account' : 'Sign in to admin'}</h1>
          {needsSetup && <p className="text-xs text-gray-500 mt-1">You need the one-time setup token. It stops working after this account is created.</p>}
        </div>
        <ErrorBox error={error} />
        {needsSetup && (
          <>
            <Field label="Setup token"><Input required value={form.token} onChange={set('token')} autoComplete="off" /></Field>
            <Field label="Your name"><Input required value={form.name} onChange={set('name')} autoComplete="name" /></Field>
          </>
        )}
        <Field label="Email"><Input required type="email" value={form.email} onChange={set('email')} autoComplete="username" /></Field>
        <Field label="Password" hint={needsSetup ? 'At least 10 characters. A short sentence works well.' : undefined}>
          <Input required type="password" minLength={needsSetup ? 10 : undefined} value={form.password} onChange={set('password')} autoComplete={needsSetup ? 'new-password' : 'current-password'} />
        </Field>
        {needsSetup && <Field label="Confirm password"><Input required type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>}
        <Button type="submit" loading={busy} className="w-full">{needsSetup ? 'Create account' : 'Sign in'}</Button>
      </form>
    </div>
  );
}
