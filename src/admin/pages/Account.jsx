import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { useLoad, adminApi, PageHeader, Card, ErrorBox, Button, Field, Input, when, useToast } from '../ui';
import { useAdmin } from '../AdminApp';

export default function Account() {
  return (
    <>
      <PageHeader title="Account & security" />
      <div className="grid lg:grid-cols-2 gap-6">
        <ChangePassword />
        <Backup />
        <Admins />
        <Activity />
      </div>
    </>
  );
}

function ChangePassword() {
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (f.next !== f.confirm) return setError('The new passwords do not match.');
    setBusy(true);
    try {
      await adminApi('/password', { method: 'POST', body: { current: f.current, next: f.next } });
      setF({ current: '', next: '', confirm: '' });
      toast('Password changed. Other devices were signed out.');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const p = (k, ac) => ({ type: 'password', required: true, autoComplete: ac, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <form onSubmit={save}>
      <Card title="Change password">
        <div className="space-y-3">
          <ErrorBox error={error} />
          <Field label="Current password"><Input {...p('current', 'current-password')} /></Field>
          <Field label="New password" hint="At least 10 characters."><Input minLength={10} {...p('next', 'new-password')} /></Field>
          <Field label="Repeat new password"><Input {...p('confirm', 'new-password')} /></Field>
          <Button type="submit" loading={busy}>Change password</Button>
        </div>
      </Card>
    </form>
  );
}

function Backup() {
  return (
    <Card title="Backup">
      <p className="text-sm text-gray-600 mb-3">
        Download everything in the database (products, orders, messages, settings, admin accounts) as one .sql file.
        It restores onto Cloudflare, a VPS or cPanel. Keep it somewhere private: it contains customer details.
      </p>
      <a href="/api/admin/backup" download><Button><Download size={14} /> Download backup</Button></a>
      <p className="text-xs text-gray-400 mt-3">Uploaded photos are stored separately; see BACKEND.md in the code for moving them.</p>
    </Card>
  );
}

function Admins() {
  const toast = useToast();
  const { admin } = useAdmin();
  const { data, error, reload } = useLoad('/admins');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await adminApi('/admins', { method: 'POST', body: f }); setF({ name: '', email: '', password: '' }); toast('Admin added'); reload(); }
    catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async (a) => {
    if (!window.confirm(`Remove ${a.name}'s admin access?`)) return;
    try { await adminApi(`/admins/${a.id}`, { method: 'DELETE' }); reload(); } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <Card title="Admins">
      <ErrorBox error={error} />
      <ul className="divide-y divide-gray-100 mb-4">
        {data?.map((a) => (
          <li key={a.id} className="flex items-center gap-3 py-2 text-sm">
            <div className="flex-1"><div>{a.name}{a.id === admin.id && <span className="text-xs text-gray-400"> (you)</span>}</div><div className="text-xs text-gray-500">{a.email} · last sign-in {when(a.last_login_at)}</div></div>
            {a.id !== admin.id && <Button variant="ghost" aria-label="Remove" onClick={() => remove(a)}><Trash2 size={14} /></Button>}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="space-y-2 border-t border-gray-100 pt-4">
        <p className="text-xs font-medium text-gray-700">Add an admin</p>
        <Input required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input required type="email" placeholder="Email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input required type="password" minLength={10} placeholder="Temporary password (10+ characters)" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <Button type="submit" variant="secondary" loading={busy}>Add admin</Button>
      </form>
    </Card>
  );
}

const ACTION = {
  login: 'Signed in', setup: 'Created the first admin', change_password: 'Changed password', update_order: 'Updated order',
  create_product: 'Added product', update_product: 'Edited product', delete_product: 'Deleted product', upload: 'Uploaded image',
  create_collection: 'Added collection', update_collection: 'Edited collection', delete_collection: 'Deleted collection',
  create_home_item: 'Added homepage block', update_home_item: 'Edited homepage block', delete_home_item: 'Removed homepage block',
  reorder: 'Reordered', update_settings: 'Changed settings', delete_message: 'Deleted message', create_admin: 'Added admin',
  delete_admin: 'Removed admin', backup: 'Downloaded backup',
};

function Activity() {
  const { data } = useLoad('/audit');
  return (
    <Card title="Recent activity" className="lg:col-span-2">
      <ul className="text-sm divide-y divide-gray-100 max-h-80 overflow-y-auto -my-2">
        {data?.map((l) => (
          <li key={l.id} className="py-2 flex gap-3">
            <span className="text-xs text-gray-400 w-40 shrink-0">{when(l.created_at)}</span>
            <span>{l.admin_name || 'Someone'} — {ACTION[l.action] || l.action} {l.entity_id && <span className="text-gray-500">{l.entity_id}</span>}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
