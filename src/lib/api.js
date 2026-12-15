// Tiny fetch wrapper for the backend. Throws an Error with the server's
// message so forms can show it as-is.
export async function api(path, { method = 'GET', body, admin = false, signal } = {}) {
  const headers = {};
  if (admin) headers['X-Requested-With'] = 'ojara-admin';
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, { method, headers, body: payload, credentials: 'same-origin', signal });
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}
