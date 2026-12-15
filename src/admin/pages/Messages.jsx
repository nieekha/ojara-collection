import { useLoad, adminApi, PageHeader, Loading, ErrorBox, Button, when, useToast } from '../ui';

export default function Messages() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useLoad('/messages');
  const mark = async (m, is_read) => {
    try { await adminApi(`/messages/${m.id}`, { method: 'PATCH', body: { is_read } }); setData(data.map((x) => (x.id === m.id ? { ...x, is_read: is_read ? 1 : 0 } : x))); }
    catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (m) => {
    if (!window.confirm('Delete this message?')) return;
    try { await adminApi(`/messages/${m.id}`, { method: 'DELETE' }); setData(data.filter((x) => x.id !== m.id)); } catch (e) { toast(e.message, 'error'); }
  };
  if (loading && !data) return <Loading />;
  return (
    <>
      <PageHeader title="Messages" subtitle="Sent from the Contact page. Reply by email." />
      <ErrorBox error={error} onRetry={reload} />
      <div className="space-y-3">
        {data?.length === 0 && <p className="text-sm text-gray-500">No messages yet.</p>}
        {data?.map((m) => (
          <article key={m.id} className={`bg-white border rounded-lg p-4 ${m.is_read ? 'border-gray-200' : 'border-black'}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-sm"><span className="font-medium">{m.name}</span> · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a></div>
              <span className="text-xs text-gray-400">{when(m.created_at)}</span>
            </div>
            <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{m.message}</p>
            <div className="flex gap-2 mt-3">
              <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to Ojara Collection')}`}><Button variant="secondary">Reply</Button></a>
              <Button variant="ghost" onClick={() => mark(m, !m.is_read)}>{m.is_read ? 'Mark unread' : 'Mark read'}</Button>
              <Button variant="ghost" onClick={() => remove(m)}>Delete</Button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
