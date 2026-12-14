/* Inner-page logic: notices/publication lists, gallery lightbox, contact form, sitemap, search, language toggle */
window.PageLogic = (function () {
  const D = () => window.BSTRI_DATA;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = id => document.getElementById(id);
  const fmt = d => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

  function renderDocs(items, listEl, countEl) {
    countEl.textContent = items.length ? items.length + ' item(s) found' : '';
    if (!items.length) { listEl.innerHTML = '<li class="empty-state">No records found.</li>'; return; }
    listEl.innerHTML = items.map(n => {
      const meta = [n.category, fmt(n.date)].filter(Boolean).map(esc).join(' &middot; ');
      const t = n.file ? `<a href="${esc(n.file)}" target="_blank" rel="noopener" download>${esc(n.title)} <i class="fas fa-download"></i></a>` : `<span>${esc(n.title)}</span>`;
      return `<li><i class="fas fa-file-alt"></i><div>${t}<small>${meta}</small></div></li>`;
    }).join('');
  }

  function initNotices() {
    const root = $('noticeApp'); if (!root) return;
    const all = D().notices.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const year = new Date().getFullYear();
    const isArch = n => n.archived || (n.date && new Date(n.date).getFullYear() < year);
    const ys = [...new Set(all.filter(n => n.date).map(n => n.date.slice(0, 4)))].sort().reverse();
    $('nyear').innerHTML += ys.map(y => `<option>${y}</option>`).join('');
    if (root.dataset.cat) $('ncat').value = root.dataset.cat;
    if (root.dataset.status) $('nstat').value = root.dataset.status;
    const run = () => {
      const q = $('nq').value.trim().toLowerCase(), c = $('ncat').value, y = $('nyear').value, s = $('nstat').value;
      renderDocs(all.filter(n => (!q || n.title.toLowerCase().includes(q)) && (!c || n.category === c) && (!y || (n.date || '').startsWith(y)) &&
        (!s || (s === 'archive') === !!isArch(n))), $('nList'), $('nCount'));
    };
    root.addEventListener('input', run); root.addEventListener('change', run);
    $('noticeFilter').addEventListener('submit', e => e.preventDefault());
    $('nreset').onclick = () => { $('nq').value = ''; $('ncat').value = root.dataset.cat || ''; $('nyear').value = ''; $('nstat').value = root.dataset.status || ''; run(); };
    run();
  }

  function initPubs() {
    const root = $('pubApp'); if (!root) return;
    const all = D().publications;
    if (root.dataset.cat) $('pcat').value = root.dataset.cat;
    const run = () => {
      const q = $('pq').value.trim().toLowerCase(), c = $('pcat').value;
      renderDocs(all.filter(n => (!q || n.title.toLowerCase().includes(q)) && (!c || n.category === c)), $('pList'), $('pCount'));
    };
    root.addEventListener('input', run); root.addEventListener('change', run);
    $('pubFilter').addEventListener('submit', e => e.preventDefault());
    $('preset').onclick = () => { $('pq').value = ''; $('pcat').value = root.dataset.cat || ''; run(); };
    run();
  }

  function initGallery() {
    const grid = $('photoGrid'), lb = $('lightbox'); if (!grid || !lb) return;
    const items = [...grid.querySelectorAll('.photo-item')], img = lb.querySelector('img'); let i = 0;
    const show = n => { i = (n + items.length) % items.length; img.src = items[i].href; img.alt = items[i].querySelector('img').alt; };
    const close = () => { lb.hidden = true; items[i].focus(); };
    items.forEach((a, n) => a.addEventListener('click', e => { e.preventDefault(); show(n); lb.hidden = false; lb.querySelector('.lb-close').focus(); }));
    lb.querySelector('.lb-close').onclick = close;
    lb.querySelector('.lb-prev').onclick = () => show(i - 1);
    lb.querySelector('.lb-next').onclick = () => show(i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  }

  function initContact() {
    const f = $('contactForm'); if (!f) return;
    const rules = {
      cname: v => v.trim() ? '' : 'Please enter your name.',
      cemail: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please enter a valid email address.',
      cphone: v => !v || /^[0-9+\-\s]{7,15}$/.test(v) ? '' : 'Please enter a valid phone number.',
      csub: v => v.trim() ? '' : 'Please enter a subject.',
      cmsg: v => v.trim().length >= 10 ? '' : 'Please enter a message (at least 10 characters).'
    };
    const check = id => { const el = $(id), m = rules[id](el.value), e = f.querySelector(`[data-for="${id}"]`); e.textContent = m; el.setAttribute('aria-invalid', m ? 'true' : 'false'); if (m) el.setAttribute('aria-describedby', e.id = 'err-' + id); return !m; };
    Object.keys(rules).forEach(id => $(id).addEventListener('blur', () => check(id)));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const bad = Object.keys(rules).filter(id => !check(id));
      const st = $('cStatus'); st.className = 'form-status';
      if (bad.length) { $(bad[0]).focus(); st.textContent = 'Please correct the highlighted fields.'; st.classList.add('error'); return; }
      st.textContent = 'Form validated. Submission is not yet connected: the portal backend (secure storage with IP logging) is required to receive feedback.';
      st.classList.add('warn');
    });
  }

  function initSitemap() {
    const el = $('sitemapApp'); if (!el) return;
    const groups = {}; D().pages.forEach(p => (groups[p[2]] = groups[p[2]] || []).push(p));
    el.innerHTML = '<div class="sm-group"><h2>Main</h2><ul><li><a href="#home">Home</a></li></ul></div>' + Object.keys(groups).map(g =>
      `<div class="sm-group"><h2>${esc(g)}</h2><ul>${groups[g].map(p => `<li><a href="#${p[0]}">${esc(p[1])}</a></li>`).join('')}</ul></div>`).join('');
  }

  function initSearch(query) {
    const form = $('searchForm'); if (!form) return;
    const run = q => {
      q = q.trim().toLowerCase(); const out = $('sList'), cnt = $('sCount');
      if (!q) { out.innerHTML = ''; cnt.textContent = 'Enter a keyword to search.'; return; }
      const hits = [];
      D().pages.forEach(p => { if ((p[1] + ' ' + p[2] + ' ' + p[3]).toLowerCase().includes(q)) hits.push({ t: p[1], h: '#' + p[0], c: p[2] }); });
      D().notices.concat(D().publications).forEach(n => { if (n.title.toLowerCase().includes(q)) hits.push({ t: n.title, h: '#notices', c: n.category }); });
      cnt.textContent = hits.length + ' result(s) for "' + q + '"';
      out.innerHTML = hits.length ? hits.map(h => `<li><i class="fas fa-file-alt"></i><div><a href="${h.h}">${esc(h.t)}</a><small>${esc(h.c)}</small></div></li>`).join('') : '<li class="empty-state">No results found.</li>';
    };
    form.addEventListener('submit', e => { e.preventDefault(); const q = $('sq').value; history.replaceState(null, '', '#search?q=' + encodeURIComponent(q)); run(q); });
    $('sq').value = query || ''; run(query || '');
  }

  const HI = { 'Home': 'मुख्य पृष्ठ', 'Institute': 'संस्थान', 'Offerings': 'कार्यक्रम', 'Documents': 'दस्तावेज़', 'Media': 'मीडिया', 'Connect': 'संपर्क',
    'About BSTRI': 'बी.एस.टी.आर.आई. के बारे में', 'Vision & Mission': 'दृष्टि एवं लक्ष्य', 'Organisational Structure': 'संगठनात्मक संरचना', 'Director History': 'निदेशक इतिहास', 'Staff Directory': 'कर्मचारी निर्देशिका',
    'Research Programmes': 'शोध कार्यक्रम', 'Training Programmes': 'प्रशिक्षण कार्यक्रम', 'Achievements': 'उपलब्धियाँ', "What's New": 'नया क्या है', 'Student Corner': 'छात्र कोना',
    'Notices & Circulars': 'सूचनाएँ एवं परिपत्र', 'Notices': 'सूचनाएँ', 'Tenders': 'निविदाएँ', 'Notice Archive': 'सूचना संग्रह', 'Publications & Reports': 'प्रकाशन एवं रिपोर्ट', 'Publications': 'प्रकाशन', 'Research Material': 'शोध सामग्री', 'Document Repository': 'दस्तावेज़ भंडार',
    'Photo Gallery': 'फोटो गैलरी', 'Video Gallery': 'वीडियो गैलरी', 'Contact Us': 'संपर्क करें', 'Feedback': 'प्रतिक्रिया', 'Important Links': 'महत्वपूर्ण लिंक', 'Related Websites': 'संबंधित वेबसाइट', 'Skip to main content': 'मुख्य सामग्री पर जाएं', 'Screen Reader': 'स्क्रीन रीडर', 'Web Information Manager': 'वेब सूचना प्रबंधक', 'Sitemap': 'साइटमैप',
    'Privacy Policy': 'गोपनीयता नीति', 'Copyright Policy': 'कॉपीराइट नीति', 'Hyperlinking Policy': 'हाइपरलिंकिंग नीति', 'Terms of Use': 'उपयोग की शर्तें', 'Accessibility Statement': 'सुगम्यता वक्तव्य', 'Disclaimer': 'अस्वीकरण', 'Help': 'सहायता' };

  function applyLang(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('header .nav-menu a, header .top-bar-right a:not(.a11y-open), footer .footer-links a, .footer-policies a').forEach(a => {
      if (!a.dataset.en) a.dataset.en = a.textContent.trim();
      a.textContent = lang === 'hi' && HI[a.dataset.en] ? HI[a.dataset.en] : a.dataset.en;
    });
    document.querySelectorAll('.lang-toggle button').forEach(b => { const on = b.dataset.lang === lang; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    try { localStorage.setItem('bstri.lang', lang); } catch (e) { }
  }

  function initChrome() {
    const vc = $('visitorCount'); if (vc) { const BASE = 4250; try { let raw = parseInt(localStorage.getItem('bstri.visits') || '0', 10); let n = Math.max(raw, BASE) + (sessionStorage.getItem('bstri.counted') ? 0 : 1); sessionStorage.setItem('bstri.counted', '1'); localStorage.setItem('bstri.visits', n); vc.textContent = n.toLocaleString('en-IN'); } catch (e) { vc.textContent = (BASE + 1).toLocaleString('en-IN'); } }
    const lu = $('lastUpdated'); if (lu) lu.textContent = fmt(document.lastModified && new Date(document.lastModified).toString() !== 'Invalid Date' ? new Date(document.lastModified) : new Date());
    document.querySelectorAll('.lang-toggle button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
    const f = $('headerSearchForm');
    if (f) f.addEventListener('submit', e => { e.preventDefault(); const q = $('headerSearchInput').value; $('searchOverlay').classList.remove('active'); location.hash = '#search?q=' + encodeURIComponent(q); });
    let l = 'en'; try { l = localStorage.getItem('bstri.lang') || 'en'; } catch (e) { }
    if (l === 'hi') applyLang('hi');
  }

  function init(route, query) { initNotices(); initPubs(); initGallery(); initContact(); initSitemap(); initSearch(query); }
  return { init, initChrome };
})();
