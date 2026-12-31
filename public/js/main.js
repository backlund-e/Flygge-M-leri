import { DEFAULTS, normalize } from './content.js';
import { store } from './store.js';
import { $, render } from './site.js';
import { openAdmin } from './admin.js';

let content, ok = true;
try { content = await store.load(); } catch (e) { console.error(e); ok = false; content = normalize(DEFAULTS); }
let shown = '';

async function route() {
  const id = location.hash.slice(1), admin = id === 'admin';
  $('#site').hidden = admin; $('#admin').hidden = !admin;
  if (admin) {
    shown = 'admin'; scrollTo(0, 0);
    // Hämta alltid det senast sparade innan något kan ändras.
    if (!ok) try { content = await store.load(); ok = true; } catch (e) { $('#admin').innerHTML = '<div class="gate"><h1>Ingen kontakt med servern</h1><p>Ladda om sidan och prova igen.</p></div>'; return; }
    openAdmin(content, c => { content = c; });
    return;
  }
  if (shown !== 'site') { render(content); shown = 'site'; if (!id) scrollTo(0, 0); }
  if (/^[a-z]+$/.test(id)) document.getElementById(id)?.scrollIntoView();
}
addEventListener('hashchange', route);
route();
