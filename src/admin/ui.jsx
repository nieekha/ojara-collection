// Shared building blocks for the admin panel, so every screen looks and
// behaves the same.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Loader2, Upload, X, ArrowUp, ArrowDown, ImageOff } from 'lucide-react';
import { api } from '../lib/api';

export const adminApi = (path, opts = {}) =>
  api(`/admin${path}`, { ...opts, admin: true }).catch((e) => {
    if (e.status === 401 && path !== '/login' && path !== '/setup') window.dispatchEvent(new Event('ojara-admin-signed-out'));
    throw e;
  });

export const npr = (n) => `NPR ${Number(n || 0).toLocaleString()}`;
export const when = (s) => (s ? new Date(s.replace(' ', 'T') + (s.includes('Z') ? '' : 'Z')).toLocaleString() : '—');

// ---------- data loading ----------
export function useLoad(path, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    return adminApi(path)
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}

// ---------- toasts ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((text, kind = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`px-4 py-3 text-sm shadow-lg rounded ${t.kind === 'error' ? 'bg-red-700 text-white' : 'bg-black text-white'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- layout ----------
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, actions, className = '' }) {
  return (
    <section className={`bg-white border border-gray-200 rounded-lg ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
          <h2 className="text-sm font-semibold">{title}</h2>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Loading() {
  return <div className="flex items-center gap-2 text-sm text-gray-500 py-10 justify-center"><Loader2 size={16} className="animate-spin" /> Loading…</div>;
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded flex items-center justify-between gap-3">
      <span>{error}</span>
      {onRetry && <button onClick={onRetry} className="underline">Try again</button>}
    </div>
  );
}

// ---------- controls ----------
export function Button({ children, variant = 'primary', loading, className = '', ...props }) {
  const styles = {
    primary: 'bg-black text-white hover:bg-gray-800',
    secondary: 'bg-white text-black border border-gray-300 hover:border-black',
    danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
    ghost: 'text-gray-600 hover:text-black hover:bg-gray-100',
  };
  return (
    <button
      type="button"
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black bg-white';
export const Input = (props) => <input {...props} className={`${inputCls} ${props.className || ''}`} />;
export const Textarea = (props) => <textarea rows={4} {...props} className={`${inputCls} ${props.className || ''}`} />;
export const Select = ({ children, ...props }) => <select {...props} className={`${inputCls} ${props.className || ''}`}>{children}</select>;

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-black' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
      <span>
        <span className="text-sm">{label}</span>
        {hint && <span className="block text-xs text-gray-400">{hint}</span>}
      </span>
    </label>
  );
}

// Comma-separated list editor, e.g. sizes "S, M, L".
// Comma-separated list ("S, M, L"). Saved as you type, without duplicates.
const parseList = (t) => [...new Set(t.split(',').map((s) => s.trim()).filter(Boolean))];
export function ListInput({ value, onChange, placeholder }) {
  const [text, setText] = useState(value.join(', '));
  useEffect(() => {
    if (parseList(text).join('|') !== value.join('|')) setText(value.join(', '));
  }, [value.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Input
      value={text}
      placeholder={placeholder}
      onChange={(e) => { setText(e.target.value); onChange(parseList(e.target.value)); }}
      onBlur={() => setText(parseList(text).join(', '))}
    />
  );
}

const BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-blue-100 text-blue-900',
  shipped: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-green-100 text-green-900',
  cancelled: 'bg-gray-200 text-gray-600',
  unpaid: 'bg-gray-100 text-gray-700',
  awaiting_verification: 'bg-orange-100 text-orange-900',
  paid: 'bg-green-100 text-green-900',
  refunded: 'bg-gray-200 text-gray-600',
};
export const LABEL = {
  pending: 'Pending', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
  unpaid: 'Unpaid', awaiting_verification: 'Verify eSewa', paid: 'Paid', refunded: 'Refunded',
  cod: 'Cash on delivery', esewa: 'eSewa', valley: 'Kathmandu Valley', outside: 'Outside Valley',
};
export function Badge({ value }) {
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${BADGE[value] || 'bg-gray-100'}`}>{LABEL[value] || value}</span>;
}

// ---------- images ----------
// Phone photos are often 4000px and 5 MB+. Shrink them to 1600px JPEGs before
// uploading so the shop stays fast. PNGs (logos, the eSewa QR) keep their
// exact pixels unless they are huge.
const MAX_SIDE = 1600;
async function shrink(file) {
  const isPng = file.type === 'image/png';
  if (isPng && file.size < 1.5 * 1024 * 1024) return file;
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 600 * 1024) { bmp.close?.(); return file; }
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // transparent areas become white in a JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file; // the server still checks and accepts the original
  }
}

export async function uploadImage(file, folder = 'products') {
  const fd = new FormData();
  fd.append('file', await shrink(file));
  fd.append('folder', folder);
  const { url } = await adminApi('/uploads', { method: 'POST', body: fd });
  return url;
}

export function Thumb({ src, className = 'w-12 h-14' }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <div className={`${className} bg-gray-100 rounded flex items-center justify-center text-gray-300`}><ImageOff size={16} /></div>;
  return <img src={src} alt="" onError={() => setBroken(true)} className={`${className} object-cover rounded bg-gray-100`} />;
}

// One image: upload a file or paste a path.
export function ImageField({ label, value, onChange, folder }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const ref = useRef();
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file, folder)); } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <Field label={label}>
      <div className="flex gap-3 items-center">
        <Thumb src={value} className="w-16 h-16" />
        <div className="flex-1 space-y-2">
          <Input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/products/photo.jpg" />
          <Button variant="secondary" loading={busy} onClick={() => ref.current.click()}><Upload size={14} /> Upload image</Button>
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={pick} />
        </div>
      </div>
    </Field>
  );
}

// Several images with reordering (first one is the main photo).
export function ImageList({ value, onChange, folder = 'products' }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const ref = useRef();
  const move = (i, d) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const pick = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadImage(f, folder));
      onChange([...value, ...urls]);
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={src + i} className="relative group">
            <Thumb src={src} className="w-24 h-28" />
            {i === 0 && <span className="absolute bottom-1 left-1 bg-black text-white text-[10px] px-1.5 rounded">Main</span>}
            <div className="absolute top-1 right-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
              <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))} className="bg-white/90 rounded p-0.5"><X size={14} /></button>
              {i > 0 && <button type="button" aria-label="Move earlier" onClick={() => move(i, -1)} className="bg-white/90 rounded p-0.5"><ArrowUp size={14} /></button>}
              {i < value.length - 1 && <button type="button" aria-label="Move later" onClick={() => move(i, 1)} className="bg-white/90 rounded p-0.5"><ArrowDown size={14} /></button>}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => ref.current.click()}
          disabled={busy}
          className="w-24 h-28 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center text-xs text-gray-500 hover:border-black hover:text-black"
        >
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          <span className="mt-1">{busy ? 'Uploading' : 'Add photos'}</span>
        </button>
        <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={pick} />
      </div>
      <p className="text-xs text-gray-400 mt-2">JPG, PNG, WebP or AVIF, up to 8 MB each. The first photo is the main one.</p>
    </div>
  );
}

export function confirmAction(text) {
  return window.confirm(text);
}
