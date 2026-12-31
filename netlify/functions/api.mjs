// Allt på serversidan: inloggning, sparat innehåll och bilder.
// Innehåll och bilder ligger i Netlify Blobs, så ingen databas behövs.
import { getStore } from '@netlify/blobs';
import { scrypt as scryptCb, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { normalize, usedImages, DEFAULTS, ID } from '../../public/js/content.js';

const scrypt = promisify(scryptCb);
const DAYS = 30, MAX_IMAGE = 4_000_000, MAX_TRIES = 8, WINDOW = 15 * 60_000;
const store = name => getStore({ name, consistency: 'strong', region: 'eu-central-1' });
const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
const fail = (status, error) => json({ error }, status);

const hash = async (pw, salt) => (await scrypt(pw, salt, 32)).toString('hex');
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const sign = (exp, secret) => createHmac('sha256', secret).update(String(exp)).digest('hex');

async function newAuth(password, envTag, envSalt) {
  const salt = randomBytes(16).toString('hex');
  // Ny hemlighet varje gång, så att gamla inloggningar slutar gälla.
  const auth = { salt, hash: await hash(password, salt), secret: randomBytes(32).toString('hex'), envTag, envSalt };
  await store('konto').setJSON('auth', auth);
  return auth;
}

// FLYGGE_LOGIN är startlösenordet. Byts det i Netlify gäller det nya,
// även om ett annat lösenord har valts på adminsidan (glömt lösenord).
async function currentAuth() {
  const env = process.env.FLYGGE_LOGIN;
  if (!env || env.length < 10) return null;
  const auth = await store('konto').get('auth', { type: 'json' });
  if (auth && same(await hash(env, auth.envSalt), auth.envTag)) return auth;
  const envSalt = randomBytes(16).toString('hex');
  return newAuth(env, await hash(env, envSalt), envSalt);
}

const cookie = (value, age) => `session=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const session = auth => {
  const exp = Date.now() + DAYS * 864e5;
  return cookie(`${exp}.${sign(exp, auth.secret)}`, DAYS * 86400);
};
async function loggedIn(req) {
  const m = /(?:^|;\s*)session=(\d+)\.([a-f0-9]{64})/.exec(req.headers.get('cookie') ?? '');
  if (!m || Number(m[1]) < Date.now()) return false;
  const auth = await store('konto').get('auth', { type: 'json' });
  return !!auth && same(m[2], sign(m[1], auth.secret));
}

const load = async () => normalize(await store('innehall').get('sida', { type: 'json' }) ?? DEFAULTS);

// Tar bort bilder som inte använts på hemsidan och är äldre än ett dygn.
async function tidy() {
  const used = usedImages(await load()), images = store('bilder');
  const { blobs } = await images.list();
  await Promise.all(blobs
    .filter(b => !used.has(b.key) && parseInt(b.key.split('-')[0], 36) < Date.now() - 864e5)
    .map(b => images.delete(b.key)));
}

async function login(req, ip) {
  const tries = store('forsok'), key = createHmac('sha256', 'ip').update(ip).digest('hex');
  const t = await tries.get(key, { type: 'json' });
  const n = t && t.since > Date.now() - WINDOW ? t : { since: Date.now(), count: 0 };
  if (n.count >= MAX_TRIES) return fail(429, 'För många försök. Vänta en kvart och prova igen.');
  const auth = await currentAuth();
  if (!auth) return fail(503, process.env.FLYGGE_LOGIN
    ? 'Lösenordet i Netlify är för kort. FLYGGE_LOGIN behöver minst 10 tecken.'
    : 'Lösenordet saknas. Lägg till FLYGGE_LOGIN i Netlify och publicera sidan igen.');
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || password.length > 200 || !same(await hash(password, auth.salt), auth.hash)) {
    await tries.setJSON(key, { ...n, count: n.count + 1 });
    return fail(401, 'Fel lösenord. Prova igen.');
  }
  await tries.delete(key);
  await tidy().catch(e => console.error('Städningen misslyckades', e));
  return json({ ok: true }, 200, { 'set-cookie': session(auth) });
}

async function changePassword(req) {
  const { current, next } = await req.json().catch(() => ({}));
  const auth = await currentAuth();
  if (!auth || typeof current !== 'string' || current.length > 200 || !same(await hash(current, auth.salt), auth.hash))
    return fail(400, 'Det nuvarande lösenordet stämmer inte.');
  if (typeof next !== 'string' || next.length < 10 || next.length > 200)
    return fail(400, 'Det nya lösenordet behöver vara 10 till 200 tecken.');
  return json({ ok: true }, 200, { 'set-cookie': session(await newAuth(next, auth.envTag, auth.envSalt)) });
}

const imageType = b =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png' : null;

export default async function handler(req, context) {
  try {
    const url = new URL(req.url), path = url.pathname.replace(/^\/api\/?/, ''), is = (m, p) => req.method === m && path === p;
    if (is('GET', 'content')) return json(await load());

    if (req.method === 'GET' && path.startsWith('images/')) {
      const id = path.slice(7);
      const data = ID.test(id) && await store('bilder').get(id, { type: 'arrayBuffer' });
      if (!data) return fail(404, 'Bilden finns inte.');
      return new Response(data, { headers: {
        'content-type': imageType(new Uint8Array(data)) ?? 'application/octet-stream',
        'x-content-type-options': 'nosniff',
        'cache-control': 'public, max-age=31536000, immutable',
        'netlify-cdn-cache-control': 'public, durable, max-age=31536000, immutable',
      } });
    }
    if (is('GET', 'me')) return json({ ok: await loggedIn(req) });

    // Allt nedanför ändrar något: bara från den egna sidan.
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return fail(403, 'Inte tillåtet.');
    if (is('POST', 'login')) return await login(req, context?.ip ?? 'okand');
    if (is('POST', 'logout')) return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
    if (!await loggedIn(req)) return fail(401, 'Du behöver logga in igen.');

    if (is('PUT', 'content')) {
      const text = await req.text();
      if (text.length > 400_000) return fail(413, 'Texten är för lång.');
      let body; try { body = JSON.parse(text); } catch { return fail(400, 'Kunde inte läsa innehållet.'); }
      const clean = normalize(body);
      await store('innehall').setJSON('sida', clean);
      return json({ ok: true });
    }
    if (is('POST', 'images')) {
      const data = await req.arrayBuffer();
      if (data.byteLength > MAX_IMAGE) return fail(413, 'Bilden är för stor.');
      if (!imageType(new Uint8Array(data))) return fail(415, 'Filen är ingen bild i JPG- eller PNG-format.');
      const id = `${Date.now().toString(36)}-${randomBytes(8).toString('hex')}`;
      await store('bilder').set(id, data);
      return json({ id }, 201);
    }
    if (is('POST', 'password')) return await changePassword(req);
    return fail(404, 'Finns inte.');
  } catch (e) {
    console.error(e);
    return fail(500, 'Något gick fel på servern. Prova igen om en stund.');
  }
}
export const config = { path: '/api/*' };
