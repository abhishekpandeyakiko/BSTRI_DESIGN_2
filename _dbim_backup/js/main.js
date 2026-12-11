/* Behaviour only - the markup lives in index.html and components/*.html.
   The router fires 'component:loaded' / 'component:unload' when a component is added / removed. */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Accessibility menu (components/Accessibility.html) ----------
   Every .a11y-card has data-key (cycle cards also data-levels="Normal|125%|..."). A setting becomes a
   data-a11y-* attribute on <html>, css/style.css does the rest. Choices are saved in localStorage. */
const KEY = 'bstri.a11y';
let saved;
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; }      // { textSize: 1, dyslexia: true, ... }

const carousels = (pause) => $$('.carousel').forEach((c) => {                          // "Pause animations" also stops the sliders
  const slider = bootstrap.Carousel.getOrCreateInstance(c);
  slider._config.ride = pause ? false : 'carousel';
  pause ? slider.pause() : slider.cycle();
});

function applyA11y() {
  $$('.a11y-card[data-key]').forEach((card) => {
    const { key, levels } = card.dataset, list = levels && levels.split('|');
    const value = list ? Math.min(saved[key] | 0, list.length - 1) : !!saved[key];      // level number, or on/off
    const attr = 'a11y' + key[0].toUpperCase() + key.slice(1);                         // textSize -> data-a11y-text-size
    if (value) document.documentElement.dataset[attr] = value === true ? '' : value;
    else delete document.documentElement.dataset[attr];

    const state = list ? list[value] : value ? 'On' : 'Off';
    card.classList.toggle('is-on', !!value);
    $('.a11y-card-state', card).textContent = state;
    if (list) {
      card.setAttribute('aria-label', $('.a11y-card-label', card).textContent + ': ' + state + '. Press to change.');
      $$('.a11y-card-dots span', card).forEach((dot, i) => dot.classList.toggle('is-filled', i < value));
    } else card.setAttribute('aria-pressed', value);
  });
  const reset = $('.a11y-reset');
  if (reset) reset.disabled = !Object.keys(saved).length;
  if (saved.pauseAnimations) carousels(true);
}

document.addEventListener('click', (e) => {
  const t = e.target, drawer = $('.a11y-drawer'), card = t.closest('.a11y-card[data-key]');
  if (t.closest('.a11y-open')) { e.preventDefault(); drawer.open ? drawer.close() : drawer.showModal(); }
  else if (t === drawer) drawer.close();                                               // click on the dimmed backdrop
  else if (card || t.closest('.a11y-reset')) {
    if (card) {
      const { key, levels } = card.dataset;
      const next = levels ? ((saved[key] | 0) + 1) % levels.split('|').length : !saved[key];
      if (next) saved[key] = next; else delete saved[key];
      if (key === 'pauseAnimations') carousels(!!next);
    } else { if (saved.pauseAnimations) carousels(false); saved = {}; }
    if (Object.keys(saved).length) localStorage.setItem(KEY, JSON.stringify(saved)); else localStorage.removeItem(KEY);
    applyA11y();
  }
});
addEventListener('keydown', (e) => {                                                   // Ctrl+U opens / closes the menu
  if (e.ctrlKey && e.key.toLowerCase() === 'u') { e.preventDefault(); const d = $('.a11y-drawer'); d.open ? d.close() : d.showModal(); }
});
addEventListener('pointermove', (e) => { if (saved.readingGuide) $('.a11y-guide').style.top = e.clientY + 'px'; });

/* ---------- pause / play buttons:  <button data-pause="#target" data-label="slideshow"> ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pause]');
  if (!btn) return;
  const target = $(btn.dataset.pause), off = btn.toggleAttribute('data-off'), label = (off ? 'Play ' : 'Pause ') + btn.dataset.label;
  if (target.classList.contains('carousel')) bootstrap.Carousel.getOrCreateInstance(target)[off ? 'pause' : 'cycle']();
  else target.classList.toggle('paused', off);
  $('.material-symbols-outlined', btn).textContent = off ? 'play_arrow' : 'pause';
  btn.setAttribute('aria-label', label);
  bootstrap.Tooltip.getInstance(btn)?.setContent({ '.tooltip-inner': label });
});

/* ---------- related organisations arrows:  <button data-scroll="-1|1"> ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-scroll]');
  if (btn) $('.rel-viewport').scrollBy({ left: btn.dataset.scroll * ($('.rel-card').offsetWidth + 16), behavior: 'smooth' });
});

/* ---------- sidebar menu: close after choosing a link ---------- */
document.addEventListener('click', (e) => {
  if (e.target.closest('#mainMenu a:not(.dropdown-toggle)')) bootstrap.Offcanvas.getInstance('#mainMenu')?.hide();
});

/* ---------- back-to-top button appears after scrolling ---------- */
addEventListener('scroll', () => $('#toTop')?.classList.toggle('show', scrollY > 400), { passive: true });

/* ---------- tooltips on icon buttons: Bootstrap tooltip, text = aria-label (so Pause / Play stays right) ---------- */
const TIPS = '.hero-arrow, .pause-btn, .rel-arrow, .to-top, .search-form button, .tools a, .tools button, .navbar-toggler, .a11y-close, .carousel-indicators button, .social a';
const addTooltips = (root) => $$(TIPS, root).forEach((b) => bootstrap.Tooltip.getOrCreateInstance(b, { title: () => b.getAttribute('aria-label'), customClass: 'site-tip' }));

/* ---------- footer visitor counter: counts up from 0 once the footer is on screen ---------- */
function countUp(el) {
  const to = +el.dataset.count, fmt = (n) => n.toLocaleString('en-IN'), start = performance.now();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || 'a11yPauseAnimations' in document.documentElement.dataset) { el.textContent = fmt(to); return; }
  (function tick(now) {
    const p = Math.min((now - start) / 2200, 1);
    el.textContent = fmt(Math.round(to * (1 - (1 - p) ** 3)));                          // ease-out
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}

/* ---------- when a component is added to / removed from the page ---------- */
document.addEventListener('component:loaded', (e) => {
  const el = e.detail.el, counter = $('#visitorCount');
  applyA11y();
  addTooltips(el);
  $$('[data-bs-ride="carousel"]', el).forEach((c) => bootstrap.Carousel.getOrCreateInstance(c));   // start the auto-sliding carousels
  window.twttr?.widgets.load(el);                                                                  // X (Twitter) timeline
  if (el.id === 'app' && counter && !counter.dataset.done) {                                       // page is ready: count when footer is seen
    counter.dataset.done = 1;
    new IntersectionObserver(([x], io) => { if (x.isIntersecting) { io.disconnect(); countUp(counter); } }, { threshold: 0.25 }).observe($('.site-footer'));
  }
});
document.addEventListener('component:unload', (e) => $$('.carousel', e.detail.el).forEach((c) => bootstrap.Carousel.getInstance(c)?.pause()));


/* ---------- multi-image carousel (Image Gallery): auto-runs, arrows, pause via data-pause ---------- */
const multiStep = (vp, dir) => {
  const item = $('.multi-item', vp), step = item.offsetWidth + parseFloat(getComputedStyle($('.multi-track', vp)).columnGap || 0);
  const max = vp.scrollWidth - vp.clientWidth;
  if (dir > 0 && vp.scrollLeft >= max - 4) vp.scrollTo({ left: 0 });
  else if (dir < 0 && vp.scrollLeft <= 4) vp.scrollTo({ left: max });
  else vp.scrollBy({ left: dir * step });
};
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-multi]');
  if (btn) multiStep($('.multi-viewport', btn.parentElement), +btn.dataset.multi);
});
let multiTimers = [];
document.addEventListener('component:loaded', (e) => {
  $$('.multi-viewport[data-autoplay]', e.detail.el).forEach((vp) => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    multiTimers.push(setInterval(() => { if (!vp.classList.contains('paused') && !vp.matches(':hover') && !saved.pauseAnimations) multiStep(vp, 1); }, +vp.dataset.autoplay));
  });
});
document.addEventListener('component:unload', () => { multiTimers.forEach(clearInterval); multiTimers = []; });
