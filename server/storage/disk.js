// Local-folder storage for uploaded images on a VPS or cPanel.
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join, dirname, resolve, sep } from 'node:path';

const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' };

export function diskStorage(root) {
  const base = resolve(root);
  const pathFor = (key) => {
    const p = resolve(join(base, key));
    if (!p.startsWith(base + sep)) throw new Error('bad key');
    return p;
  };
  return {
    async put(key, bytes) {
      const p = pathFor(key);
      await mkdir(dirname(p), { recursive: true });
      await writeFile(p, bytes);
    },
    async get(key) {
      try {
        const body = await readFile(pathFor(key));
        return { body, contentType: TYPES[key.split('.').pop()] || 'application/octet-stream' };
      } catch { return null; }
    },
    async delete(key) { try { await unlink(pathFor(key)); } catch { /* already gone */ } },
  };
}
