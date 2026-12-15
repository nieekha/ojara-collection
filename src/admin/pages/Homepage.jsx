import { useState } from 'react';
import { Plus, ArrowUp, ArrowDown, Trash2, Pencil } from 'lucide-react';
import { useLoad, adminApi, PageHeader, Card, Loading, ErrorBox, Button, Field, Input, Textarea, Toggle, ImageField, Thumb, useToast } from '../ui';

// Each homepage block type and the fields it has.
const KINDS = {
  slide: {
    title: 'Hero slides', hint: 'The big rotating pictures at the top of the homepage.',
    fields: [
      ['image', 'Picture', 'image'], ['title', 'Headline'], ['subtitle', 'Text under the headline', 'long'],
      ['ctaText', 'Button text'], ['ctaLink', 'Button link', 'link'],
      ['barLeftText', 'Black bar: left text'], ['barLeftLink', 'Black bar: left link', 'link'],
      ['barRightText', 'Black bar: right text'], ['barRightLink', 'Black bar: right link', 'link'],
    ],
    blank: { title: '', subtitle: '', ctaText: 'Shop Now', ctaLink: '/shop', ctaBg: '#FFFFFF', ctaTextColor: '#0A0A0A', image: '', barLeftText: 'Most Adored', barLeftLink: '/shop?sort=best-selling', barRightText: 'Shop All Pieces →', barRightLink: '/shop' },
  },
  tile: {
    title: 'Collage tiles', hint: 'The 4-picture grid. Only the first 4 are shown.',
    fields: [['image', 'Picture', 'image'], ['title', 'Title'], ['link', 'Link', 'link']],
    blank: { title: '', link: '/shop', image: '' },
  },
  instagram: {
    title: 'Instagram posts', hint: 'Pictures in the Instagram strip, each linking to a post.',
    fields: [['image', 'Picture', 'image'], ['link', 'Instagram post link', 'link']],
    blank: { image: '', link: 'https://www.instagram.com/' },
  },
};
const LINK_HINT = 'A page on this site (/shop, /products/…) or a full https:// address.';

export default function Homepage() {
  const { data, error, loading, reload } = useLoad('/home');
  const cols = useLoad('/collections');
  const settings = useLoad('/settings');
  if (loading && !data) return <Loading />;
  return (
    <>
      <PageHeader title="Homepage" subtitle="Change what the homepage shows. Changes show on the site within a minute." />
      <ErrorBox error={error} onRetry={reload} />
      <div className="space-y-6">
        {Object.entries(KINDS).map(([kind, def]) => (
          <Blocks key={kind} kind={kind} def={def} items={(data || []).filter((i) => i.kind === kind)} reload={reload} />
        ))}
        {settings.data && <MidBanner value={settings.data.mid_banner} />}
        <Collections state={cols} />
      </div>
    </>
  );
}

function Blocks({ kind, def, items, reload }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null); // item being edited, or {new:true}
  const move = async (i, d) => {
    const ids = items.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    try { await adminApi('/reorder', { method: 'POST', body: { table: 'home_items', ids } }); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (item) => {
    if (!window.confirm('Remove this from the homepage?')) return;
    try { await adminApi(`/home/${item.id}`, { method: 'DELETE' }); toast('Removed'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <Card title={def.title} actions={<Button variant="secondary" onClick={() => setEditing({ ...def.blank, active: true, isNew: true })}><Plus size={14} /> Add</Button>}>
      <p className="text-xs text-gray-500 -mt-1 mb-3">{def.hint}</p>
      <ul className="divide-y divide-gray-100">
        {items.map((it, i) => (
          <li key={it.id} className={`flex items-center gap-3 py-2.5 ${it.active ? '' : 'opacity-50'}`}>
            <div className="flex flex-col">
              <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="text-gray-400 hover:text-black disabled:opacity-20"><ArrowUp size={14} /></button>
              <button aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="text-gray-400 hover:text-black disabled:opacity-20"><ArrowDown size={14} /></button>
            </div>
            <Thumb src={it.image} className="w-16 h-12" />
            <div className="flex-1 min-w-0 text-sm truncate">{it.title || it.link}{!it.active && ' · hidden'}{kind === 'tile' && i >= 4 && it.active && <span className="text-xs text-amber-700"> · not shown (only 4 fit)</span>}</div>
            <Button variant="ghost" aria-label="Edit" onClick={() => setEditing(it)}><Pencil size={14} /></Button>
            <Button variant="ghost" aria-label="Remove" onClick={() => remove(it)}><Trash2 size={14} /></Button>
          </li>
        ))}
        {items.length === 0 && <li className="py-3 text-sm text-gray-500">Nothing yet — the site shows its built-in pictures until you add some.</li>}
      </ul>
      {editing && <BlockEditor kind={kind} def={def} item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </Card>
  );
}

function BlockEditor({ kind, def, item, onClose, onSaved }) {
  const toast = useToast();
  const [v, setV] = useState(item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { id, isNew, kind: _k, sortOrder, ...data } = v; // eslint-disable-line no-unused-vars
    try {
      if (isNew) await adminApi('/home', { method: 'POST', body: { kind, ...data } });
      else await adminApi(`/home/${id}`, { method: 'PUT', body: data });
      toast('Saved');
      onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/30 p-4 overflow-y-auto" role="dialog" aria-modal="true">
      <form onSubmit={save} className="bg-white rounded-lg w-full max-w-lg p-5 space-y-4 my-8">
        <h3 className="font-semibold">{item.isNew ? 'Add' : 'Edit'} — {def.title.replace(/s$/, '')}</h3>
        <ErrorBox error={error} />
        {def.fields.map(([k, label, type]) => type === 'image'
          ? <ImageField key={k} label={label} value={v[k]} folder="home" onChange={(x) => setV({ ...v, [k]: x })} />
          : (
            <Field key={k} label={label} hint={type === 'link' ? LINK_HINT : undefined}>
              {type === 'long'
                ? <Textarea rows={2} value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
                : <Input value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} required={k === 'title' || k === 'link'} />}
            </Field>
          ))}
        <Toggle label="Show on homepage" checked={v.active !== false} onChange={(x) => setV({ ...v, active: x })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>Save</Button>
        </div>
      </form>
    </div>
  );
}

function MidBanner({ value }) {
  const toast = useToast();
  const [v, setV] = useState(value || { title: '', subtitle: '', ctaText: '', ctaLink: '', image: '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await adminApi('/settings/mid_banner', { method: 'PUT', body: v }); toast('Saved'); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const f = (k) => ({ value: v[k] || '', onChange: (e) => setV({ ...v, [k]: e.target.value }) });
  return (
    <Card title="Middle banner" actions={<Button onClick={save} loading={busy}>Save</Button>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <ImageField label="Picture" value={v.image} folder="home" onChange={(x) => setV({ ...v, image: x })} />
        <div className="space-y-3">
          <Field label="Headline"><Input {...f('title')} /></Field>
          <Field label="Text"><Textarea rows={2} {...f('subtitle')} /></Field>
          <Field label="Button text"><Input {...f('ctaText')} /></Field>
          <Field label="Button link" hint={LINK_HINT}><Input {...f('ctaLink')} /></Field>
        </div>
      </div>
    </Card>
  );
}

function Collections({ state }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const { data, reload } = state;
  const save = async (e) => {
    e.preventDefault();
    const { isNew, id, sortOrder, ...rest } = editing; // eslint-disable-line no-unused-vars
    try {
      if (isNew) await adminApi('/collections', { method: 'POST', body: { id, ...rest } });
      else await adminApi(`/collections/${id}`, { method: 'PUT', body: rest });
      toast('Saved'); setEditing(null); reload();
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete the “${c.name}” collection? Its products stay, just without a collection.`)) return;
    try { await adminApi(`/collections/${c.id}`, { method: 'DELETE' }); toast('Deleted'); reload(); } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <Card title="Collections" actions={<Button variant="secondary" onClick={() => setEditing({ isNew: true, id: '', name: '', description: '', image: '', active: true })}><Plus size={14} /> Add</Button>}>
      <p className="text-xs text-gray-500 -mt-1 mb-3">Groups of products shown on the homepage and as shop filters.</p>
      <ul className="divide-y divide-gray-100">
        {(data || []).map((c) => (
          <li key={c.id} className={`flex items-center gap-3 py-2.5 ${c.active ? '' : 'opacity-50'}`}>
            <Thumb src={c.image} className="w-16 h-12" />
            <div className="flex-1 text-sm">{c.name} <span className="text-xs text-gray-400">/{c.id}{!c.active && ' · hidden'}</span></div>
            <Button variant="ghost" aria-label="Edit" onClick={() => setEditing(c)}><Pencil size={14} /></Button>
            <Button variant="ghost" aria-label="Delete" onClick={() => remove(c)}><Trash2 size={14} /></Button>
          </li>
        ))}
      </ul>
      {editing && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/30 p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <form onSubmit={save} className="bg-white rounded-lg w-full max-w-lg p-5 space-y-4 my-8">
            <h3 className="font-semibold">{editing.isNew ? 'Add collection' : `Edit ${editing.name}`}</h3>
            <Field label="Name"><Input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value, ...(editing.isNew && { id: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }) })} /></Field>
            {editing.isNew && <Field label="Link name" hint={`Used in /shop?collection=${editing.id || '…'}`}><Input required value={editing.id} onChange={(e) => setEditing({ ...editing, id: e.target.value })} /></Field>}
            <Field label="Description"><Textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
            <ImageField label="Picture" value={editing.image} folder="home" onChange={(x) => setEditing({ ...editing, image: x })} />
            <Toggle label="Show on website" checked={editing.active} onChange={(x) => setEditing({ ...editing, active: x })} />
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save</Button></div>
          </form>
        </div>
      )}
    </Card>
  );
}
