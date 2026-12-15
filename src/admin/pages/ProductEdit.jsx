import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { adminApi, useLoad, PageHeader, Card, Loading, ErrorBox, Button, Field, Input, Textarea, Select, Toggle, ListInput, ImageList, npr, useToast } from '../ui';

const EMPTY = {
  slug: '', name: '', category: '', gender: 'women', collection: '', base_price: 0, discount_percent: 0,
  isFeatured: false, isBestSeller: false, isNewArrival: true, inStock: true, active: true,
  sizes: ['S', 'M', 'L', 'XL'], colors: [], images: [], description: '',
};
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);

export default function ProductEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const collections = useLoad('/collections');
  const [p, setP] = useState(isNew ? EMPTY : null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);

  useEffect(() => {
    if (isNew) return;
    adminApi(`/products/${id}`).then(setP).catch((e) => setError(e.message));
  }, [id, isNew]);

  if (!p) return error ? <ErrorBox error={error} /> : <Loading />;
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v?.target ? (v.target.type === 'number' ? Number(v.target.value) : v.target.value) : v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body = { ...p, slug: p.slug || slugify(p.name) };
    try {
      if (isNew) {
        const { id: newId } = await adminApi('/products', { method: 'POST', body });
        toast('Product added');
        navigate(`/admin/products/${newId}`, { replace: true });
      } else {
        await adminApi(`/products/${id}`, { method: 'PUT', body });
        toast('Saved');
      }
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${p.name}” for good? Past orders keep their copy. To just take it off the site, switch “Show on website” off instead.`)) return;
    try {
      await adminApi(`/products/${id}`, { method: 'DELETE' });
      toast('Product deleted');
      navigate('/admin/products');
    } catch (err) { toast(err.message, 'error'); }
  };

  const final = Math.round((p.base_price || 0) * (1 - (p.discount_percent || 0) / 100));

  return (
    <form onSubmit={save}>
      <Link to="/admin/products" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black mb-3"><ChevronLeft size={16} /> Products</Link>
      <PageHeader
        title={isNew ? 'Add product' : p.name}
        actions={<>
          {!isNew && <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer"><Button variant="ghost">View on site</Button></a>}
          <Button type="submit" loading={saving}>{isNew ? 'Add product' : 'Save changes'}</Button>
        </>}
      />
      <ErrorBox error={error} />
      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <div className="lg:col-span-2 space-y-4">
          <Card title="Details">
            <div className="space-y-4">
              <Field label="Name">
                <Input required maxLength={140} value={p.name} onChange={(e) => { set('name')(e); if (!slugTouched) set('slug')(slugify(e.target.value)); }} />
              </Field>
              <Field label="Web address" hint={`${window.location.host}/products/${p.slug || '…'}`}>
                <Input required value={p.slug} onChange={(e) => { setSlugTouched(true); set('slug')(slugify(e.target.value)); }} />
              </Field>
              <Field label="Description"><Textarea rows={5} maxLength={4000} value={p.description} onChange={set('description')} /></Field>
            </div>
          </Card>
          <Card title="Photos"><ImageList value={p.images} onChange={set('images')} /></Card>
          <Card title="Options">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Sizes" hint="Separate with commas. Leave empty for one-size."><ListInput value={p.sizes} onChange={set('sizes')} placeholder="S, M, L, XL" /></Field>
              <Field label="Colors" hint="Separate with commas."><ListInput value={p.colors} onChange={set('colors')} placeholder="Black, Grey" /></Field>
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Price">
            <div className="space-y-4">
              <Field label="Price (NPR)"><Input required type="number" min={0} step={1} value={p.base_price} onChange={set('base_price')} /></Field>
              <Field label="Discount (%)" hint={p.discount_percent ? `Customers pay ${npr(final)}` : 'Leave 0 for no discount'}>
                <Input type="number" min={0} max={90} step={1} value={p.discount_percent} onChange={set('discount_percent')} />
              </Field>
            </div>
          </Card>
          <Card title="Visibility">
            <div className="space-y-3">
              <Toggle label="Show on website" checked={p.active} onChange={set('active')} />
              <Toggle label="In stock" hint="Out-of-stock items show but can't be ordered." checked={p.inStock} onChange={set('inStock')} />
              <Toggle label="Featured on homepage" checked={p.isFeatured} onChange={set('isFeatured')} />
              <Toggle label="Most Adored (best seller)" checked={p.isBestSeller} onChange={set('isBestSeller')} />
              <Toggle label="Just Landed (new arrival)" checked={p.isNewArrival} onChange={set('isNewArrival')} />
            </div>
          </Card>
          <Card title="Organize">
            <div className="space-y-4">
              <Field label="Collection">
                <Select value={p.collection} onChange={set('collection')}>
                  <option value="">None</option>
                  {(collections.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? '' : ' (hidden)'}</option>)}
                </Select>
              </Field>
              <Field label="Category" hint="e.g. formal-pants, coats, heels"><Input value={p.category} maxLength={60} onChange={(e) => set('category')(e.target.value.toLowerCase().replace(/\s+/g, '-'))} /></Field>
              <Field label="For">
                <Select value={p.gender} onChange={set('gender')}>
                  <option value="women">Women</option><option value="men">Men</option><option value="unisex">Unisex</option>
                </Select>
              </Field>
            </div>
          </Card>
          {!isNew && <Button variant="danger" className="w-full" onClick={remove}><Trash2 size={14} /> Delete product</Button>}
        </div>
      </div>
    </form>
  );
}
