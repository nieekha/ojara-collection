// Reads public/_headers (Cloudflare's format) so pages rendered by the backend
// get exactly the same security headers as static files, on every host.
export function parseHeaders(text) {
  const rules = [];
  let current;
  for (const line of text.split('\n')) {
    if (/^\//.test(line)) rules.push((current = { pattern: line.trim(), headers: {} }));
    else if (current && /^\s+[\w-]+:/.test(line)) {
      const [k, v] = line.trim().split(/:\s(.+)/);
      current.headers[k] = v;
    }
  }
  return rules;
}

const matches = (pattern, path) => (pattern.endsWith('/*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern);

export function headersFor(rules, path) {
  const out = {};
  for (const r of rules) if (matches(r.pattern, path)) Object.assign(out, r.headers);
  return out;
}
