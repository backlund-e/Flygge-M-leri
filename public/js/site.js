import { THEMES } from './content.js';
import { store, DEMO } from './store.js';
import { house, paint, landscape, tools, PAINTS } from './art.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const paras = t => t.split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
const NAV = { tjanster: 'Tjänster', galleri: 'Galleri', om: 'Om oss', kontakt: 'Kontakt' };
const CHIPS = ['#f3c65a', '#86b5cc', '#a63c2f', '#93ae8b', '#e7a98c', '#5d7f93'];
const tel = p => 'tel:' + p.replace(/[^\d+]/g, '');

const photo = (it, i) => {
  const alt = esc(it.caption || 'Bild på ett målningsjobb');
  const cap = it.caption ? `<figcaption>${esc(it.caption)}</figcaption>` : '';
  if (it.before) return `<figure class="pair"><div class="compare" style="--p:50%">
      <img src="${esc(store.url(it.image))}" alt="${alt}, efter" loading="lazy"><img class="old" src="${esc(store.url(it.before))}" alt="${alt}, före" loading="lazy">
      <span class="tag l">Före</span><span class="tag r">Efter</span><i></i>
      <input type="range" min="0" max="100" value="50" aria-label="Dra för att jämföra före och efter"></div>${cap}</figure>`;
  return `<figure><button class="open" data-i="${i}" aria-label="Visa större: ${alt}"><img src="${esc(store.url(it.image))}" alt="${alt}" loading="lazy"></button>${cap}</figure>`;
};

const parts = {
  tjanster: c => c.tjanster.items.length && `<section id="tjanster" class="wrap"><h2>${esc(c.tjanster.title)}</h2>
    <ul class="chips">${c.tjanster.items.map((s, i) => `<li><span style="background:${CHIPS[i % CHIPS.length]}"></span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ul></section>`,
  galleri: c => c.galleri.items.length && `<section id="galleri" class="tint"><div class="wrap"><h2>${esc(c.galleri.title)}</h2>
    <div class="photos">${c.galleri.items.map(photo).join('')}</div>${DEMO ? '<p class="note">Bilderna är tecknade exempel tills riktiga foton laddas upp.</p>' : ''}</div></section>`,
  om: c => `<section id="om" class="wrap about"><div><h2>${esc(c.om.title)}</h2>${paras(c.om.text)}</div>
    <div class="pic">${c.om.image ? `<img src="${esc(store.url(c.om.image))}" alt="${esc(c.name)}">` : tools}</div></section>`,
  kontakt: c => {
    const k = c.kontakt, row = (a, b) => b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : '';
    return `<section id="kontakt" class="contact"><div class="wrap"><div><h2>${esc(k.title)}</h2><p>${esc(k.text)}</p></div><div>
      ${k.phone ? `<a class="big" href="${esc(tel(k.phone))}">${esc(k.phone)}</a>` : ''}${k.email ? `<a class="mail" href="mailto:${esc(k.email)}">${esc(k.email)}</a>` : ''}
      ${DEMO && k.phone === '070-555 00 00' ? '<p class="note">Telefon och mejl är exempel.</p>' : ''}
      <dl>${row('Vi jobbar i', k.area)}${row('Öppettider', k.hours)}</dl></div></div></section>`;
  },
};

export function setTheme(c) {
  const t = THEMES[c.theme], s = document.documentElement.style;
  s.setProperty('--brand', t.brand); s.setProperty('--deep', t.deep); s.setProperty('--sky', t.sky);
}

export function render(c) {
  setTheme(c); document.title = `${c.name}, målare i Liden`;
  const blocks = c.sections.filter(s => s.on).map(s => [s.id, parts[s.id](c)]).filter(b => b[1]);
  const has = id => blocks.some(b => b[0] === id), k = c.kontakt;
  const cta = k.phone && has('kontakt') ? `<a class="btn" href="${esc(tel(k.phone))}">Ring ${esc(k.phone)}</a>`
    : has('kontakt') ? '<a class="btn" href="#kontakt">Kontakta oss</a>' : '';
  $('#site').innerHTML = `
  <header class="top"><a class="logo" href="#start"><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M3 4h25v11H3z" fill="#f3c65a"/><path d="M28 9h4v10H17v4" fill="none" stroke="var(--brand)" stroke-width="2.6"/><path d="M14.5 22h5v10h-5z" fill="var(--brand)"/></svg>${esc(c.name)}</a>
    <nav aria-label="Huvudmeny">${blocks.map(([id]) => `<a href="#${id}">${NAV[id]}</a>`).join('')}</nav></header>
  <main><section id="start" class="hero${c.hero.image ? ' has-photo' : ''}">
    ${c.hero.image ? '' : landscape}
    <div class="hero-in"><div class="say"><h1>${esc(c.hero.title)}</h1><p>${esc(c.hero.text)}</p><div class="acts">${cta}${has('galleri') ? '<a class="btn plain" href="#galleri">Se våra jobb</a>' : ''}</div></div>
    ${c.hero.image ? `<img class="hero-pic" src="${esc(store.url(c.hero.image))}" alt="">` : `<div class="play">${house(PAINTS[0][1])}
      <fieldset><legend>Prova en ny färg på huset</legend>${PAINTS.map(([name, hex], i) => `<label><input type="radio" name="kulor" value="${hex}"${i ? '' : ' checked'}><span style="background:${hex}"></span>${name}</label>`).join('')}</fieldset></div>`}
    </div></section>${blocks.map(b => b[1]).join('')}</main>
  <footer><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(c.name)}, Liden${k.orgnr ? `. Org.nr ${esc(k.orgnr)}` : ''}</span><a href="#admin">Logga in</a></div></footer>`;

  $('.play')?.addEventListener('change', e => paint($('.play .house'), e.target.value));
  document.querySelectorAll('.compare input').forEach(r => r.addEventListener('input', () => r.parentNode.style.setProperty('--p', r.value + '%')));
  $('#galleri')?.addEventListener('click', e => { const b = e.target.closest('.open'); if (b) show(c, +b.dataset.i); });
}

// Stor bild med bläddring
const box = $('#lightbox'); let shots = [], at = 0;
function show(c, i) {
  shots = c.galleri.items.filter(x => !x.before); at = shots.indexOf(c.galleri.items[i]); step(0); box.showModal();
}
function step(d) {
  at = (at + d + shots.length) % shots.length; const s = shots[at];
  $('img', box).src = store.url(s.image); $('img', box).alt = s.caption || 'Bild på ett målningsjobb'; $('p', box).textContent = s.caption;
  box.querySelectorAll('[data-d]').forEach(b => b.hidden = shots.length < 2);
}
box.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.d) step(+b.dataset.d); else if (b || e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
