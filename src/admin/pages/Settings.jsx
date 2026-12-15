import { useState } from 'react';
import { useLoad, adminApi, PageHeader, Card, Loading, ErrorBox, Button, Field, Input, Textarea, ImageField, Toggle, npr, useToast } from '../ui';

export default function Settings() {
  const { data, error, loading, reload } = useLoad('/settings');
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Store settings" subtitle="Contact details, delivery charges and eSewa details shown to customers." />
      <div className="space-y-6">
        <StoreInfo value={data.store_info} />
        <Shipping value={data.shipping} />
        <Esewa value={data.esewa} />
      </div>
    </>
  );
}

function useSection(key, initial) {
  const toast = useToast();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try { await adminApi(`/settings/${key}`, { method: 'PUT', body: v }); toast('Saved'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return { v, setV, busy, error, save };
}

function StoreInfo({ value }) {
  const s = useSection('store_info', { social: {}, ...value });
  const f = (k) => ({ value: s.v[k] ?? '', onChange: (e) => s.setV({ ...s.v, [k]: e.target.value }) });
  const soc = (k) => ({ value: s.v.social?.[k] ?? '', onChange: (e) => s.setV({ ...s.v, social: { ...s.v.social, [k]: e.target.value } }) });
  return (
    <form onSubmit={s.save}>
      <Card title="Store details" actions={<Button type="submit" loading={s.busy}>Save</Button>}>
        <ErrorBox error={s.error} />
        <div className="grid sm:grid-cols-2 gap-4 mt-1">
          <Field label="Store name"><Input required {...f('name')} /></Field>
          <Field label="Tagline"><Input {...f('tagline')} /></Field>
          <Field label="Phone"><Input {...f('phone')} /></Field>
          <Field label="Email"><Input type="email" {...f('email')} /></Field>
          <Field label="Address" className="sm:col-span-2"><Input {...f('address')} /></Field>
          <Field label="Opening hours" className="sm:col-span-2"><Input {...f('hours')} /></Field>
          <Field label="Established (year)"><Input {...f('est')} /></Field>
          <Field label="Instagram handle" hint="Without the @"><Input {...f('instagramHandle')} /></Field>
          <Field label="Instagram link"><Input {...soc('instagram')} /></Field>
          <Field label="Facebook link"><Input {...soc('facebook')} /></Field>
          <Field label="TikTok link"><Input {...soc('tiktok')} /></Field>
        </div>
      </Card>
    </form>
  );
}

function Shipping({ value }) {
  const s = useSection('shipping', value);
  const num = (k) => ({ type: 'number', min: 0, step: 1, value: s.v[k] ?? 0, onChange: (e) => s.setV({ ...s.v, [k]: Number(e.target.value) }) });
  const free = s.v.freeValleyAbove !== null && s.v.freeValleyAbove !== undefined;
  return (
    <form onSubmit={s.save}>
      <Card title="Delivery charges" actions={<Button type="submit" loading={s.busy}>Save</Button>}>
        <ErrorBox error={s.error} />
        <div className="grid sm:grid-cols-3 gap-4 mt-1">
          <Field label="Inside Kathmandu Valley (NPR)"><Input {...num('valley')} /></Field>
          <Field label="Outside the Valley (NPR)"><Input {...num('outsideValley')} /></Field>
          <div className="space-y-2">
            <Toggle label="Free delivery in the Valley" checked={free} onChange={(on) => s.setV({ ...s.v, freeValleyAbove: on ? 4999 : null })} />
            {free && <Field label="for orders from (NPR)" hint={`Orders of ${npr(s.v.freeValleyAbove)} or more ship free`}><Input {...num('freeValleyAbove')} /></Field>}
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-3">Checkout always uses these numbers, so customers can't change what they pay.</p>
      </Card>
    </form>
  );
}

function Esewa({ value }) {
  const s = useSection('esewa', { id: '', name: '', instructions: '', qrImage: '', ...value });
  const f = (k) => ({ value: s.v[k] ?? '', onChange: (e) => s.setV({ ...s.v, [k]: e.target.value }) });
  return (
    <form onSubmit={s.save}>
      <Card title="eSewa payment details" actions={<Button type="submit" loading={s.busy}>Save</Button>}>
        <ErrorBox error={s.error} />
        <p className="text-xs text-gray-500 mb-3">Shown to customers right after they place an eSewa order. You then confirm the payment on the order page.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <Field label="eSewa ID (phone number)"><Input required {...f('id')} /></Field>
            <Field label="Account name"><Input required {...f('name')} /></Field>
            <Field label="Instructions"><Textarea rows={3} {...f('instructions')} /></Field>
          </div>
          <ImageField label="eSewa QR code (optional)" value={s.v.qrImage} folder="brand" onChange={(x) => s.setV({ ...s.v, qrImage: x })} />
        </div>
      </Card>
    </form>
  );
}
