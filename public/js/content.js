// Innehållets form. Används både av hemsidan och av servern, så att
// bara kända fält med rimlig längd någonsin sparas.
export const SECTIONS = { tjanster: 'Tjänster', galleri: 'Galleri', om: 'Om oss', kontakt: 'Kontakt' };
export const THEMES = {
  bla: { name: 'Älvblå', brand: '#17506e', deep: '#103c54', sky: '#d3eaf4' },
  gron: { name: 'Skogsgrön', brand: '#2c5e46', deep: '#1f4634', sky: '#d9ecdd' },
  rod: { name: 'Faluröd', brand: '#8e2f27', deep: '#6c211b', sky: '#d3eaf4' },
  grafit: { name: 'Grafit', brand: '#3a444b', deep: '#262e33', sky: '#e1e9ec' },
};
export const ID = /^[a-z0-9]{6,12}-[a-f0-9]{16}$/;

export const DEFAULTS = {
  name: 'Flygge Måleri',
  theme: 'bla',
  hero: {
    title: 'Din målare i Liden',
    text: 'Flygge Måleri målar och tapetserar, inne och ute. Hör av dig och berätta vad du vill få gjort.',
    image: '',
  },
  sections: [
    { id: 'tjanster', on: true }, { id: 'galleri', on: true },
    { id: 'om', on: true }, { id: 'kontakt', on: true },
  ],
  tjanster: {
    title: 'Det här hjälper vi till med',
    items: [
      { title: 'Måla inomhus', text: 'Väggar, tak, golv och lister. Ett rum eller hela huset.' },
      { title: 'Måla utomhus', text: 'Fasader, knutar och vindskivor, från skrapning till sista strykningen.' },
      { title: 'Tapetsering', text: 'Vi tar bort det gamla, spacklar underlaget och sätter upp nytt.' },
      { title: 'Fönster och snickerier', text: 'Fönster, dörrar, skåp och räcken som behöver ny färg.' },
    ],
  },
  galleri: { title: 'Jobb vi har gjort', items: [] },
  om: {
    title: 'Om Flygge Måleri',
    text: 'Flygge Måleri är ett lokalt måleriföretag i Liden i Västernorrland.\n\nHos oss pratar du direkt med den som håller i penseln. Vi går igenom jobbet tillsammans, väljer kulör och kommer överens om hur det ska bli innan vi börjar.',
    image: '',
  },
  kontakt: {
    title: 'Berätta vad du vill få målat',
    text: 'Ring eller mejla. Skicka gärna med några bilder, så får vi en bra uppfattning om jobbet direkt.',
    phone: '', email: '', area: 'Liden med omnejd', hours: '', orgnr: '',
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
      phone: str(k.phone, 30), email: str(k.email, 120), area: str(k.area, 120, d.kontakt.area),
      hours: str(k.hours, 120), orgnr: str(k.orgnr, 40),
    },
  };
}

export const usedImages = c => new Set(
  [c.hero.image, c.om.image, ...c.galleri.items.flatMap(i => [i.image, i.before])].filter(Boolean));
