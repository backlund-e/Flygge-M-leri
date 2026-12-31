// Adminsidan. Allt sparas av sig självt strax efter en ändring.
import { SECTIONS, THEMES, normalize } from './content.js';
import { store, DEMO } from './store.js';
import { $, esc, setTheme } from './site.js';

const root = $('#admin');
const TABS = { bilder: 'Bilder', texter: 'Texter', tjanster: 'Tjänster', kontakt: 'Kontakt', utseende: 'Utseende', konto: 'Konto' };
let c, publish, tab = 'bilder', undo = [], timer, saving = false, dirty = false, busy = '', lastField = '';

const at = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
const put = (o, path, v) => { const k = path.split('.'), last = k.pop(); at(o, k.join('.') || '')[last] = v; };
const set = (path, v) => path.includes('.') ? put(c, path, v) : c[path] = v;

export async function openAdmin(content, onChange) {
  c = structuredClone(content); publish = onChange; setTheme(c);
  let inside = false;
  try { inside = await store.me(); } catch { /* visar inloggningen */ }
  inside ? draw() : gate();
}

function gate(msg = '') {
  root.innerHTML = `<form class="gate" id="login"><h1>Logga in</h1>
    ${DEMO ? '<p>Det här är en förhandsvisning, så du kommer in utan lösenord. Ändringar försvinner när sidan laddas om.</p>'
      : `<input type="text" name="username" value="admin" autocomplete="username" hidden><label for="pw">Lösenord</label><input id="pw" type="password" autocomplete="current-password" required>`}
    <p class="err" role="alert">${esc(msg)}</p><button class="btn">${DEMO ? 'Öppna adminsidan' : 'Logga in'}</button><a href="#start">Till hemsidan</a></form>`;
  $('#login').onsubmit = async e => {
    e.preventDefault(); const b = $('button', e.target); b.disabled = true;
    try { await store.login($('#pw')?.value); draw(); if (dirty) queue(0); }
    catch (x) { $('.err', root).textContent = x.message; b.disabled = false; $('#pw')?.select(); }
  };
}

const field = (path, label, { area = 0, type = 'text', hint = '', max = 90 } = {}) => {
  const id = 'f-' + path.replace(/\./g, '-'), v = esc(at(c, path));
  return `<div class="f"><label for="${id}">${label}</label>${hint ? `<small>${hint}</small>` : ''}${area
    ? `<textarea id="${id}" data-path="${path}" rows="${area}" maxlength="${max}">${v}</textarea>`
    : `<input id="${id}" data-path="${path}" type="${type}" maxlength="${max}" value="${v}">`}</div>`;
};
const move = (list, i, len, what) => `<button data-do="move" data-list="${list}" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Flytta upp ${what}">Flytta upp</button><button data-do="move" data-list="${list}" data-i="${i}" data-d="1" ${i < len - 1 ? '' : 'disabled'} aria-label="Flytta ner ${what}">Flytta ner</button>`;
const pick = (label, to, multi = false, cls = 'btn') => `<label class="${cls} file">${label}<input type="file" accept="image/jpeg,image/png,image/webp" data-to="${to}" ${multi ? 'multiple' : ''}></label>`;
const single = (path, label, hint) => `<div class="f"><b>${label}</b><small>${hint}</small><div class="one">${at(c, path) ? `<img src="${esc(store.url(at(c, path)))}" alt="">` : ''}
  <div class="row">${pick(at(c, path) ? 'Byt bild' : 'Välj bild', path, false, 'btn plain')}${at(c, path) ? `<button data-do="clear" data-p="${path}">Ta bort bilden</button>` : ''}</div></div></div>`;

const views = {
  bilder: () => `<h1>Bilder</h1><p>Välj en eller flera bilder från mobilen eller datorn. De görs lagom stora automatiskt.</p>
    ${pick('Ladda upp bilder', 'galleri', true, 'btn drop')}
    ${field('galleri.title', 'Rubrik över bilderna')}
    ${c.galleri.items.length ? '' : '<p class="empty">Inga bilder än. Galleriet syns på hemsidan när den första bilden är uppladdad.</p>'}
    <ul class="shots">${c.galleri.items.map((it, i) => `<li><div class="thumbs">${it.before ? `<figure><img src="${esc(store.url(it.before))}" alt=""><figcaption>Före</figcaption></figure>` : ''}<figure><img src="${esc(store.url(it.image))}" alt="">${it.before ? '<figcaption>Efter</figcaption>' : ''}</figure></div>
      <div>${field(`galleri.items.${i}.caption`, 'Bildtext', { max: 200 })}<div class="row">${move('galleri.items', i, c.galleri.items.length, 'bilden')}
      ${it.before ? `<button data-do="clear" data-p="galleri.items.${i}.before">Ta bort förebilden</button>` : pick('Lägg till förebild', `galleri.items.${i}.before`, false, 'small')}
      <button class="del" data-do="remove" data-list="galleri.items" data-i="${i}">Ta bort</button></div></div></li>`).join('')}</ul>`,
  texter: () => `<h1>Texter</h1>${field('name', 'Företagets namn', { max: 60 })}<h2>Överst på sidan</h2>${field('hero.title', 'Rubrik')}${field('hero.text', 'Text under rubriken', { area: 3, max: 400 })}
    <h2>Om företaget</h2>${field('om.title', 'Rubrik')}${field('om.text', 'Text', { area: 9, max: 4000, hint: 'En tom rad ger ett nytt stycke.' })}${single('om.image', 'Bild', 'Till exempel en bild på dig i arbete. Utan bild visas en tecknad färgburk.')}`,
  tjanster: () => `<h1>Tjänster</h1>${field('tjanster.title', 'Rubrik')}
    <ul class="cards">${c.tjanster.items.map((s, i) => `<li>${field(`tjanster.items.${i}.title`, 'Tjänst', { max: 80 })}${field(`tjanster.items.${i}.text`, 'Beskrivning', { area: 2, max: 500 })}
      <div class="row">${move('tjanster.items', i, c.tjanster.items.length, 'tjänsten')}<button class="del" data-do="remove" data-list="tjanster.items" data-i="${i}">Ta bort</button></div></li>`).join('')}</ul>
    <button class="btn" data-do="add">Lägg till tjänst</button>`,
  kontakt: () => `<h1>Kontakt</h1><p>Det du lämnar tomt visas inte på hemsidan.</p>${field('kontakt.person', 'Namn', { max: 80 })}${field('kontakt.phone', 'Telefon', { type: 'tel', max: 30 })}${field('kontakt.email', 'Mejl', { type: 'email', max: 120 })}
    ${field('kontakt.area', 'Område du jobbar i', { max: 120 })}${field('kontakt.hours', 'Öppettider', { max: 120 })}${field('kontakt.info', 'Bra att veta', { max: 200, hint: 'Till exempel om ROT-avdrag och F-skatt.' })}${field('kontakt.orgnr', 'Organisationsnummer', { max: 40, hint: 'Visas längst ner på sidan. Har du enskild firma är det ditt personnummer, så lämna det tomt om du inte vill visa det.' })}
    ${field('kontakt.title', 'Rubrik')}${field('kontakt.text', 'Text', { area: 3, max: 600 })}`,
  utseende: () => `<h1>Utseende</h1><fieldset class="themes"><legend>Färg på hemsidan</legend>${Object.entries(THEMES).map(([k, t]) => `<label><input type="radio" name="tema" data-path="theme" value="${k}" ${c.theme === k ? 'checked' : ''}><span style="background:linear-gradient(${t.brand} 62%,${t.sky} 62%)"></span>${t.name}</label>`).join('')}</fieldset>
    <h2>Delar på hemsidan</h2><p>Välj vad som ska synas och i vilken ordning.</p><ul class="cards order">${c.sections.map((s, i) => `<li><label class="sw"><input type="checkbox" id="s-${s.id}" data-path="sections.${i}.on" ${s.on ? 'checked' : ''}>${SECTIONS[s.id]}</label><div class="row">${move('sections', i, c.sections.length, SECTIONS[s.id])}</div></li>`).join('')}</ul>
    ${single('hero.image', 'Stor bild överst', 'Ett eget foto ersätter det tecknade huset som går att måla om.')}`,
  konto: () => `<h1>Konto</h1>${DEMO ? '<p>På den riktiga hemsidan byter man lösenord här.</p>' : `<form id="pwform"><h2>Byt lösenord</h2><input type="text" name="username" value="admin" autocomplete="username" hidden>
      <div class="f"><label for="old">Nuvarande lösenord</label><input id="old" type="password" autocomplete="current-password" required></div>
      <div class="f"><label for="new">Nytt lösenord</label><small>Minst 10 tecken. Tre fyra ord i rad är lätt att komma ihåg.</small><input id="new" type="password" autocomplete="new-password" minlength="10" maxlength="200" required></div>
      <p class="msg" role="status"></p><button class="btn">Byt lösenord</button></form>`}
    <h2>Logga ut</h2><button class="btn plain" data-do="logout">Logga ut</button>`,
};

function draw() {
  setTheme(c);
  root.innerHTML = `<header class="bar"><div><span id="status" role="status"></span><button data-do="undo">Ångra</button><a class="btn" href="#start">Visa hemsidan</a></div>
    <nav aria-label="Adminmeny">${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${v}</button>`).join('')}</nav></header><div class="panel">${views[tab]()}</div>`;
  status();
  const f = $('#pwform');
  if (f) f.onsubmit = async e => {
    e.preventDefault(); const m = $('.msg', f), b = $('button', f); b.disabled = true;
    try { await store.password($('#old').value, $('#new').value); f.reset(); m.className = 'msg'; m.textContent = 'Lösenordet är bytt.'; }
    catch (x) { m.className = 'msg err'; m.textContent = x.message; }
    b.disabled = false;
  };
}

function status(err) {
  const s = $('#status'); if (!s) return;
  s.className = err ? 'err' : ''; s.textContent = err || busy || (saving || dirty ? 'Sparar…' : 'Allt är sparat');
  const u = $('[data-do=undo]', root); if (u) u.disabled = !undo.length || !!busy;
}
const remember = key => { if (key && key === lastField) return; lastField = key; undo.push(JSON.stringify(c)); if (undo.length > 50) undo.shift(); };
function changed(wait = 700) { dirty = true; publish(normalize(c)); queue(wait); status(); }
function queue(wait) { clearTimeout(timer); timer = setTimeout(save, wait); }
async function save() {
  if (saving || !dirty) return;
  saving = true; dirty = false; status();
  try { await store.save(normalize(c)); saving = false; dirty ? queue(0) : status(); }
  catch (x) {
    saving = false; dirty = true;
    if (x.status === 401) return location.hash === '#admin' ? gate('Du har blivit utloggad. Logga in igen så sparas ändringarna.') : undefined;
    status(`Inte sparat. ${x.message}`); queue(8000);
  }
}
addEventListener('beforeunload', e => { if (dirty || saving || busy) e.preventDefault(); });

// Krymper bilden i webbläsaren. Platsinformation i fotot följer inte med.
async function shrink(file) {
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error(`${file.name} gick inte att läsa. Använd JPG eller PNG.`); }
  const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error(`${file.name} gick inte att spara.`)), 'image/jpeg', .84));
}
async function upload(files, to) {
  if (busy) return;
  const errors = [], ids = [], target = to.startsWith('galleri.items.') ? c.galleri.items[+to.split('.')[2]] : null;
  for (const [i, f] of files.entries()) {
    busy = `Laddar upp ${i + 1} av ${files.length}…`; status(); root.classList.add('busy');
    try { ids.push(await store.upload(await shrink(f))); }
    catch (x) { errors.push(x.message); if (x.status === 401) break; }
  }
  busy = ''; root.classList.remove('busy');
  if (ids.length) {
    remember();
    if (to === 'galleri') c.galleri.items.unshift(...ids.map(image => ({ image, before: '', caption: '' })));
    else if (target) target.before = ids[0];
    else set(to, ids[0]);
    changed(0);
  }
  if (location.hash === '#admin') { draw(); if (errors.length) status(errors.join(' ')); }
}

root.addEventListener('input', e => {
  const el = e.target, p = el.dataset.path; if (!p || busy) return;
  remember(el.type === 'checkbox' || el.type === 'radio' ? '' : p);
  set(p, el.type === 'checkbox' ? el.checked : el.value);
  if (p === 'theme') setTheme(c);
  changed();
});
root.addEventListener('change', e => { const el = e.target; if (el.type === 'file' && el.files.length) { const files = [...el.files]; el.value = ''; upload(files, el.dataset.to); } });
root.addEventListener('focusout', () => lastField = '');
for (const t of ['dragover', 'drop']) root.addEventListener(t, e => {
  if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault();
  if (t === 'drop' && tab === 'bilder' && $('.drop', root)) upload([...e.dataTransfer.files].filter(f => f.type.startsWith('image/')), 'galleri');
});
root.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.tab) { tab = b.dataset.tab; lastField = ''; draw(); scrollTo(0, 0); return; }
  const { do: act, list, i, d, p } = b.dataset; if (!act) return;
  if (act === 'undo') { if (!undo.length) return; c = JSON.parse(undo.pop()); lastField = ''; draw(); changed(0); return; }
  if (act === 'logout') {
    clearTimeout(timer); if (dirty) await save();
    if (dirty) return;
    try { await store.logout(); undo = []; gate(); } catch (x) { status(x.message); } return;
  }
  remember();
  if (act === 'move') { const a = at(c, list), [x] = a.splice(+i, 1); a.splice(+i + +d, 0, x); }
  if (act === 'remove') at(c, list).splice(+i, 1);
  if (act === 'clear') set(p, '');
  if (act === 'add') c.tjanster.items.push({ title: '', text: '' });
  draw(); changed(0);
  if (act === 'add') $(`#f-tjanster-items-${c.tjanster.items.length - 1}-title`)?.focus();
  if (act === 'move') { const n = +i + +d, q = s => $(`[data-list="${list}"][data-i="${n}"][data-d="${s}"]:not(:disabled)`, root); (q(d) ?? q(-d))?.focus(); }
});
