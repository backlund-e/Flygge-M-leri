// Innehållets form. Används både av hemsidan och av servern, så att
// bara kända fält med rimlig längd någonsin sparas.
export const SECTIONS = { tjanster: 'Tjänster', galleri: 'Galleri', om: 'Om mig', kontakt: 'Kontakt' };
export const THEMES = {
  firma: { name: 'Firmablå', brand: '#233e96', deep: '#182c6d', sky: '#d6e8f6' },
  bla: { name: 'Älvblå', brand: '#17506e', deep: '#103c54', sky: '#d3eaf4' },
  gron: { name: 'Skogsgrön', brand: '#2c5e46', deep: '#1f4634', sky: '#d9ecdd' },
  rod: { name: 'Faluröd', brand: '#8e2f27', deep: '#6c211b', sky: '#d3eaf4' },
  grafit: { name: 'Grafit', brand: '#3a444b', deep: '#262e33', sky: '#e1e9ec' },
};
export const ID = /^[a-z0-9]{6,12}-[a-f0-9]{16}$/;

export const DEFAULTS = {
  name: 'Flygge Måleri',
  theme: 'firma',
  hero: {
    title: 'Går du i renoveringstankar?',
    text: 'Hör av dig till Flygge Måleri i Liden. Jag hjälper dig med målning, tapetsering, färgsättning och golv.',
    image: '',
  },
  sections: [
    { id: 'tjanster', on: true }, { id: 'galleri', on: true },
    { id: 'om', on: true }, { id: 'kontakt', on: true },
  ],
  tjanster: {
    title: 'Vad jag gör',
    items: [
      { title: 'Tapetsering', text: 'Nya tapeter i ett rum eller i hela hemmet.' },
      { title: 'Målning', text: 'Ny färg där det behövs, i små och stora projekt.' },
      { title: 'Färgsättning', text: 'Hjälp att välja kulörer som passar ihop och känns rätt hemma hos dig.' },
      { title: 'Golvläggning', text: 'Nytt golv i trä eller laminat.' },
    ],
  },
  galleri: { title: 'Jobb jag har gjort', items: [] },
  om: {
    title: 'Om Flygge Måleri',
    text: 'Jag heter Stefan Hallin och driver Flygge Måleri i Liden i Västernorrland.\n\nJag har flera års erfarenhet från måleri, färghandel och måleriutbildning. Därför kan du få hjälp både med att välja rätt färg och med att få jobbet gjort.',
    image: '',
  },
  kontakt: {
    title: 'Berätta vad du vill få gjort',
    text: 'Ring eller mejla. Skicka gärna med några bilder, så får jag en bra uppfattning om jobbet direkt.',
    person: 'Stefan Hallin', phone: '070-172 64 77', email: 'flyggemaleri@gmail.com',
    area: 'Liden med omnejd', hours: '', info: 'Använd gärna ROT-avdraget. Innehar F-skatt.', orgnr: '',
  },
};

const str = (v, max, d = '') => (typeof v === 'string' ? v.slice(0, max) : d);
const img = v => (typeof v === 'string' && (ID.test(v) || /^demo-[a-z0-9-]+$/.test(v)) ? v : '');
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function normalize(c) {
  const d = DEFAULTS; c = c && typeof c === 'object' ? c : {};
  const h = c.hero ?? {}, t = c.tjanster ?? {}, g = c.galleri ?? {}, o = c.om ?? {}, k = c.kontakt ?? {};
  const seen = new Set();
  const sections = [...list(c.sections, 20), ...d.sections]
    .filter(s => s && Object.hasOwn(SECTIONS, s.id) && !seen.has(s.id) && seen.add(s.id))
    .map(s => ({ id: s.id, on: s.on !== false }));
  return {
    name: str(c.name, 60, d.name),
    theme: Object.hasOwn(THEMES, c.theme) ? c.theme : d.theme,
    hero: { title: str(h.title, 90, d.hero.title), text: str(h.text, 400, d.hero.text), image: img(h.image) },
    sections,
    tjanster: {
      title: str(t.title, 90, d.tjanster.title),
      items: (Array.isArray(t.items) ? list(t.items, 24) : d.tjanster.items)
        .map(i => ({ title: str(i?.title, 80), text: str(i?.text, 500) })),
    },
    galleri: {
      title: str(g.title, 90, d.galleri.title),
      items: list(g.items, 300)
        .map(i => ({ image: img(i?.image), before: img(i?.before), caption: str(i?.caption, 200) }))
        .filter(i => i.image),
    },
    om: { title: str(o.title, 90, d.om.title), text: str(o.text, 4000, d.om.text), image: img(o.image) },
    kontakt: {
      title: str(k.title, 90, d.kontakt.title), text: str(k.text, 600, d.kontakt.text),
      person: str(k.person, 80, d.kontakt.person), phone: str(k.phone, 30, d.kontakt.phone), email: str(k.email, 120, d.kontakt.email), area: str(k.area, 120, d.kontakt.area),
      hours: str(k.hours, 120), info: str(k.info, 200, d.kontakt.info), orgnr: str(k.orgnr, 40),
    },
  };
}

export const usedImages = c => new Set(
  [c.hero.image, c.om.image, ...c.galleri.items.flatMap(i => [i.image, i.before])].filter(Boolean));
