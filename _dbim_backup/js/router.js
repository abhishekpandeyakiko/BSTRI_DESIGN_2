/* Router - its only job is to put the HTML components on the page. No markup lives in JS.
     <div data-include="components/Header.html">   loaded once: Header, Footer ... are common to every page
     <div id="app">                                the page for the current route
   Add a page:  create components/About.html  and add  '/about': 'components/About.html'  below.
   NOTE: browsers block fetch() on file:// - open the site with a local server (e.g. VS Code "Live Server").
   A component that contains an inline <svg> must end with a closing body tag (see components/Accessibility.html),
   otherwise Live Server injects its script into every svg and cuts the file short. */
const ROUTES = { '/': 'components/Home.html', '/sitemap': 'components/Sitemap.html' };

const app = document.getElementById('app');
const load = (url) => fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(Error(url + ' -> ' + r.status))));
const emit = (type, el) => document.dispatchEvent(new CustomEvent(type, { detail: { el } }));
let current;

async function show() {
  const hash = location.hash;
  if (current && hash && !hash.startsWith('#/')) return;   // '#offerings' is just an anchor once a page is shown
  const path = hash.startsWith('#/') ? hash.slice(1) : '/'; // first load with '#top' etc. -> Home
  if (path === current) return;
  const html = await load(ROUTES[path] || ROUTES['/']);    // unknown route -> Home
  if (current) { emit('component:unload', app); scrollTo(0, 0); }
  app.innerHTML = html;
  current = path;
  document.querySelectorAll('a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === path));
  emit('component:loaded', app);
}

function fail(err) {
  app.replaceChildren(document.getElementById('load-error').content.cloneNode(true));
  app.querySelector('.err-detail').textContent = err.message;
}

Promise.all([...document.querySelectorAll('[data-include]')].map(async (el) => {
  el.innerHTML = await load(el.dataset.include);
  emit('component:loaded', el);
})).then(() => { addEventListener('hashchange', () => show().catch(fail)); return show(); }).catch(fail);
