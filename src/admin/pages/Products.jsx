import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowUp, ArrowDown, Search } from 'lucide-react';
import { useLoad, PageHeader, Loading, ErrorBox, Button, Input, Thumb, npr, adminApi, useToast } from '../ui';

export default function Products() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad('/products');
  const [q, setQ] = useState('');
  const list = useMemo(() => (data || []).filter((p) => !q || `${p.name} ${p.category} ${p.slug}`.toLowerCase().includes(q.toLowerCase())), [data, q]);

  const move = async (i, d) => {
    const next = [...data];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setData(next);
    try { await adminApi('/reorder', { method: 'POST', body: { table: 'products', ids: next.map((p) => p.id) } }); }
    catch (e) { toast(e.message, 'error'); reload(); }
  };

  const quick = async (p, patch) => {
    try {
      await adminApi(`/products/${p.id}`, { method: 'PUT', body: { ...p, ...patch } });
      setData(data.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
      toast('Saved');
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="What shoppers see, in this order. Hidden products stay saved but don't appear on the site."
        actions={<Link to="/admin/products/new"><Button><Plus size={15} /> Add product</Button></Link>}
      />
      <div className="relative max-w-sm mb-4">
        <Search size={15} className="absolute left-3 top-2.5 text-gray-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="pl-9" />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <Loading /> : (
        <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
          {list.map((p) => {
            const i = data.indexOf(p);
            return (
              <div key={p.id} className={`flex items-center gap-3 px-4 py-3 ${p.active ? '' : 'opacity-60'}`}>
                {!q && (
                  <div className="flex flex-col">
                    <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="text-gray-400 hover:text-black disabled:opacity-20"><ArrowUp size={14} /></button>
                    <button aria-label="Move down" disabled={i === data.length - 1} onClick={() => move(i, 1)} className="text-gray-400 hover:text-black disabled:opacity-20"><ArrowDown size={14} /></button>
                  </div>
                )}
                <Thumb src={p.images[0]} />
                <Link to={`/admin/products/${p.id}`} className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate hover:underline">{p.name}</div>
                  <div className="text-xs text-gray-500 truncate">{p.category} · {p.collection || 'no collection'}{!p.active && ' · Hidden'}</div>
                </Link>
                <div className="text-sm text-right whitespace-nowrap">
                  {npr(Math.round(p.base_price * (1 - p.discount_percent / 100)))}
                  {p.discount_percent > 0 && <div className="text-xs text-gray-400">-{p.discount_percent}%</div>}
                </div>
                <button onClick={() => quick(p, { inStock: !p.inStock })} className={`hidden sm:block text-xs px-2 py-1 rounded border w-24 ${p.inStock ? 'border-gray-200 text-gray-700' : 'border-red-200 text-red-700 bg-red-50'}`} title="Click to change">
                  {p.inStock ? 'In stock' : 'Out of stock'}
                </button>
                <button onClick={() => quick(p, { active: !p.active })} className="hidden sm:block text-xs px-2 py-1 rounded border border-gray-200 w-16" title="Show or hide on the site">
                  {p.active ? 'Visible' : 'Hidden'}
                </button>
              </div>
            );
          })}
          {list.length === 0 && <p className="px-4 py-8 text-sm text-center text-gray-500">No products match.</p>}
        </div>
      )}
    </>
  );
}
