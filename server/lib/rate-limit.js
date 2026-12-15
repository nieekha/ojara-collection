import { sha256Hex } from './security.js';

// Fixed-window limiter stored in the database, so it works on every host
// and across all Cloudflare locations. Returns true when the call is allowed.
export async function rateLimit(db, bucket, id, max, windowSec) {
  const key = `${bucket}:${await sha256Hex(String(id))}`;
  const now = Math.floor(Date.now() / 1000);
  const cutoff = now - windowSec;
  const row = await db.get(
    `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN window_start <= ? THEN 1 ELSE count + 1 END,
       window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END
     RETURNING count`,
    key, now, cutoff, cutoff,
  );
  if (Math.random() < 0.02) await db.run('DELETE FROM rate_limits WHERE window_start < ?', now - 86400);
  return (row?.count ?? 1) <= max;
}

export async function clearRateLimit(db, bucket, id) {
  await db.run('DELETE FROM rate_limits WHERE key = ?', `${bucket}:${await sha256Hex(String(id))}`);
}
