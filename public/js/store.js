// Pratar med servern. I förhandsvisningen (data-demo) sparas allt bara i minnet.
import { normalize, DEFAULTS } from './content.js';
export const DEMO = document.documentElement.hasAttribute('data-demo');

async function call(path, opt = {}) {
  let res;
  try { res = await fetch('/api/' + path, opt); }
  catch { throw new Error('Ingen kontakt med servern. Kolla internetuppkopplingen.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Något gick fel. Prova igen.'), { status: res.status });
  return data;
}
const send = (path, body, method = 'POST') =>
  call(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const live = {
  load: async () => normalize(await call('content')),
  save: c => send('content', c, 'PUT'),
  upload: async blob => (await call('images', { method: 'POST', headers: { 'content-type': blob.type }, body: blob })).id,
  url: id => '/api/images/' + id,
  me: async () => (await call('me')).ok,
  login: password => send('login', { password }),
  logout: () => send('logout', {}),
  password: (current, next) => send('password', { current, next }),
};

const mem = new Map(); let saved, inside = false;
const demo = {
  async load() {
    const { samples, content } = await import('./demo.js');
    for (const [id, svg] of Object.entries(samples)) mem.set(id, 'data:image/svg+xml,' + encodeURIComponent(svg));
    return saved = normalize({ ...DEFAULTS, ...content });
  },
  async save(c) { saved = normalize(c); },
  async upload(blob) {
    const hex = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
    const id = `${Date.now().toString(36)}-${hex}`; mem.set(id, URL.createObjectURL(blob)); return id;
  },
  url: id => mem.get(id) ?? '',
  me: async () => inside,
  login: async () => { inside = true; },
  logout: async () => { inside = false; },
  password: async () => { throw new Error('I förhandsvisningen finns inget lösenord att byta.'); },
};
export const store = DEMO ? demo : live;
