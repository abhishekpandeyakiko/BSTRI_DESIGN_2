/* Accessibility menu behaviour (copied from bstri-dbim.netlify.app, adapted: no Bootstrap).
   Every .a11y-card has data-key (cycle cards also data-levels="Normal|125%|..."). A setting becomes a
   data-a11y-* attribute on <html>; css/accessibility.css does the rest. Choices are saved in localStorage. */
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const KEY = 'bstri.a11y';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; }

  // "Pause animations" also stops / restarts the hero slider
  const sliders = (pause) => {
    if (!window.HomeLogic) return;
    if (pause) HomeLogic.cleanup && HomeLogic.cleanup();
    else if ($('.hero-slide')) HomeLogic.initHeroSlider();
  };

  function apply() {
    $$('.a11y-card[data-key]').forEach((card) => {
      const { key, levels } = card.dataset, list = levels && levels.split('|');
      const value = list ? Math.min(saved[key] | 0, list.length - 1) : !!saved[key];
      const attr = 'a11y' + key[0].toUpperCase() + key.slice(1);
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
    if (saved.pauseAnimations) sliders(true);
  }

  const toggle = () => { const d = $('.a11y-drawer'); if (d) d.open ? d.close() : d.showModal(); };

  document.addEventListener('click', (e) => {
    const t = e.target, drawer = $('.a11y-drawer'), card = t.closest('.a11y-card[data-key]');
    if (t.closest('.a11y-open')) { e.preventDefault(); toggle(); }
    else if (drawer && t === drawer) drawer.close();                       // click on the dimmed backdrop
    else if (card || t.closest('.a11y-reset')) {
      if (card) {
        const { key, levels } = card.dataset;
        const next = levels ? ((saved[key] | 0) + 1) % levels.split('|').length : !saved[key];
        if (next) saved[key] = next; else delete saved[key];
        if (key === 'pauseAnimations') sliders(!!next);
      } else { if (saved.pauseAnimations) sliders(false); saved = {}; }
      if (Object.keys(saved).length) localStorage.setItem(KEY, JSON.stringify(saved)); else localStorage.removeItem(KEY);
      apply();
    }
  });
  addEventListener('keydown', (e) => { if (e.ctrlKey && e.key.toLowerCase() === 'u') { e.preventDefault(); toggle(); } });
  addEventListener('pointermove', (e) => { const g = $('.a11y-guide'); if (saved.readingGuide && g) g.style.top = e.clientY + 'px'; });

  window.A11y = { apply };
})();
