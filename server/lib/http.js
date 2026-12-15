// Small request/response helpers shared by all routes.
export async function readJson(c) {
  const type = c.req.header('content-type') || '';
  if (!type.includes('application/json')) return null;
  try { return await c.req.json(); } catch { return null; }
}

export const fail = (c, status, error) => c.json({ error }, status);
