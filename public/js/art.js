// Det tecknade huset som besökaren kan måla om.
let n = 0;
export const PAINTS = [
  ['Solgul', '#f3c65a'], ['Faluröd', '#a63c2f'], ['Himmelsblå', '#86b5cc'],
  ['Björkgrön', '#93ae8b'], ['Pärlgrå', '#c3cbcd'], ['Kalkvit', '#f6f3ea'],
];
const win = (x, y, w = 62, h = 78) => `
  <rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" fill="#fff"/>
  <rect x="${x - 11}" y="${y + h + 5}" width="${w + 22}" height="7" fill="#dfe6e8"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#5d8aa0"/>
  <path d="M${x} ${y + h * .62}L${x + w * .8} ${y}H${x + w}V${y + h * .18}L${x + w * .12} ${y + h}H${x}z" fill="#8fb9cb"/>
  <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * .36}h${w}" stroke="#fff" stroke-width="5"/>`;

export function house(color, { worn = false, tools = true } = {}) {
  const k = 'h' + ++n;
  const wall = 'M96 212H232L320 122L408 212H544V424H96z';
  let boards = '';
  for (let x = 112; x < 544; x += 16) boards += `M${x} 110V424`;
  let flakes = '';
  if (worn) for (let i = 0; i < 46; i++) {
    const x = 104 + (i * 97) % 430, y = 226 + (i * 61) % 186, w = 5 + (i * 7) % 9, h = 12 + (i * 13) % 30;
    flakes += `<path d="M${x} ${y}l${w} 4l-2 ${h}l${-w + 1} -5z" fill="${i % 3 ? '#a59a8a' : '#8b8172'}"/>`;
  }
  return `<svg class="house" viewBox="50 40 550 410" role="img" aria-label="Ett trähus med vita knutar">
  <defs><clipPath id="${k}"><path d="${wall}"/></clipPath></defs>
  <ellipse cx="330" cy="430" rx="262" ry="13" fill="#5f8a5c" opacity=".55"/>
  <path d="M432 70h34v60h-34z" fill="#a9644f"/><path d="M452 70h14v60h-14z" fill="#8c4f3d"/><path d="M427 62h44v11h-44z" fill="#4a565d"/>
  <path d="M66 220L130 108H510L574 220z" fill="#55636b"/><path d="M130 108H510l6 10H124z" fill="#72828a"/>
  <g clip-path="url(#${k})">
    <rect x="90" y="110" width="460" height="320" fill="${color}" data-base=""/>
    <rect x="90" y="110" width="0" height="320" fill="${color}" data-new=""/>
    <path d="${boards}" stroke="#14303c" stroke-opacity=".13" stroke-width="2.5"/>${flakes}
    <path d="M90 212H232L320 122L408 212H550V234H408L320 144L232 234H90z" fill="#14303c" opacity=".16"/>
  </g>
  <path d="M96 212h13v212H96zM531 212h13v212h-13z" fill="#fff"/><path d="M540 212h4v212h-4z" fill="#d5dee1"/>
  <path d="M320 98L214 206l11 11L320 121l95 96l11-11z" fill="#fff"/><path d="M320 86L206 203l9 8L320 105l105 106l9-8z" fill="#55636b"/>
  <path d="M62 214H226v9H62zM414 214h164v9H414z" fill="#fff"/>
  <path d="M96 418H544v14H96z" fill="#9aa5a9"/>
  ${win(136, 262)}${win(442, 262)}${win(299, 172, 42, 46)}
  <path d="M276 262h88v162h-88z" fill="#fff"/><path d="M284 270h72v154h-72z" fill="#2f5f78"/>
  <path d="M294 282h23v40h-23zM323 282h23v40h-23z" fill="#a9cad8"/><path d="M294 334h52v76h-52z" fill="none" stroke="#234c61" stroke-width="3"/>
  <circle cx="348" cy="352" r="4" fill="#f3c65a"/>
  <path d="M264 420h112v9H264z" fill="#c9d1d3"/><path d="M254 429h132v9H254z" fill="#aeb9bc"/>
  ${tools ? `<path d="M408 434l22-206M438 434l16-206" stroke="#b98b52" stroke-width="7" stroke-linecap="round"/>
  <path d="M411 406h29M414 376h28M417 346h28M420 316h27M423 286h27M426 256h26" stroke="#d1a567" stroke-width="6"/>
  <path d="M184 402h42l-4 36h-34z" fill="#e8edef"/><path d="M208 402h18l-4 36h-12z" fill="#c5cfd3"/>
  <ellipse cx="205" cy="402" rx="21" ry="5.5" fill="${color}" data-tin=""/><path d="M185 401c2-28 38-28 40 0" fill="none" stroke="#7d8a90" stroke-width="2.5"/>
  <path d="M191 408h16v17h-16z" fill="${color}" data-tin=""/>` : ''}
  <g data-roller="" style="display:none"><path d="M0 268h34v26H14v96" fill="none" stroke="#66757c" stroke-width="6" stroke-linejoin="round"/>
    <rect x="8" y="384" width="12" height="46" rx="5" fill="#f3c65a"/><rect x="-14" y="116" width="26" height="306" rx="9" fill="#fff" stroke="#cfd9dc" stroke-width="2"/></g>
</svg>`;
}

// Rullar på den nya kulören från vänster till höger.
export function paint(svg, color) {
  const base = svg.querySelector('[data-base]'), fresh = svg.querySelector('[data-new]'), roller = svg.querySelector('[data-roller]');
  cancelAnimationFrame(svg.raf); clearTimeout(svg.end);
  if (svg.next) base.setAttribute('fill', svg.next);
  svg.next = color;
  svg.querySelectorAll('[data-tin]').forEach(e => e.setAttribute('fill', color));
  const done = () => { base.setAttribute('fill', color); fresh.setAttribute('width', 0); roller.style.display = 'none'; svg.next = null; };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return done();
  fresh.setAttribute('fill', color); fresh.setAttribute('width', 0); roller.style.display = '';
  let t0;
  svg.raf = requestAnimationFrame(function step(t) {
    t0 ??= t;
    const p = Math.min(1, (t - t0) / 1100), e = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2, w = e * 460;
    fresh.setAttribute('width', w); roller.setAttribute('transform', `translate(${90 + w} 0)`);
    p < 1 ? svg.raf = requestAnimationFrame(step) : done();
  });
  svg.end = setTimeout(done, 1600);
}

export const landscape = `<svg class="land" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M0 210C140 150 250 128 380 168C520 90 690 70 830 142C960 96 1090 112 1200 160V420H0z" fill="#b5d3da"/>
  <path d="M0 262C170 206 300 214 450 246C640 172 800 196 930 236C1040 204 1130 214 1200 232V420H0z" fill="#8db9ad"/>
  <path d="M0 306C260 278 520 296 1200 282V350H0z" fill="#7fb6cf"/><path d="M0 318C300 300 640 316 1200 300V310C700 326 330 312 0 330z" fill="#b9dcea"/>
  <path d="M0 346C240 318 520 342 760 330S1080 326 1200 338V420H0z" fill="#8fbb76"/>
  <path d="M0 384C300 352 700 378 1200 362V420H0z" fill="#7bab66"/>
</svg>`;

export const tools = `<svg class="tools" viewBox="0 0 420 380" role="img" aria-label="En färgburk med Flygge Måleris logotyp och en pensel">
  <rect width="420" height="380" fill="var(--sky)"/><path d="M0 292H420V380H0z" fill="#e9d9bb"/>
  <ellipse cx="180" cy="322" rx="128" ry="13" fill="#14303c" opacity=".12"/>
  <path d="M78 142H262V310q-92 24-184 0z" fill="#e9eef0"/><path d="M206 142h56V310q-26 7-56 10z" fill="#c8d2d6"/>
  <path d="M78 176H262v112q-92 22-184 0z" fill="#fff"/><path d="M226 176h36v112q-18 5-36 7z" fill="#e4eaed"/><image href="logo.png" x="116" y="184" width="104" height="104"/>
  <ellipse cx="170" cy="142" rx="92" ry="24" fill="#fff"/><ellipse cx="170" cy="143" rx="80" ry="18" fill="#f3c65a"/>
  <path d="M94 154q3 40 9 40t8-34z" fill="#f3c65a"/>
  <path d="M80 140C84 24 256 24 260 140" fill="none" stroke="#8b989e" stroke-width="5"/>
  <g transform="translate(322 42) rotate(9)"><path d="M-9 0q9-12 18 0l5 112h-28z" fill="#c0813f"/><path d="M-27 110h54v34h-54z" fill="#a9b5ba"/><path d="M-27 144h54l-5 70q-22 14-44 0z" fill="#6d4a30"/><path d="M-23 192h46l-1 22q-22 14-44 0z" fill="#86b5cc"/></g>
</svg>`;
