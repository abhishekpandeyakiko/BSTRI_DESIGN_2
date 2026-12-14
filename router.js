/**
 * Simple Vanilla JS Router and Component Loader
 * Handles loading header, footer, and page content via Fetch API
 */

const app = {
    // Configuration
    // Home is home.html; every other known slug is served from pages/<slug>.html
    pages: (window.BSTRI_DATA ? window.BSTRI_DATA.pages.map(p => p[0]) : []).concat(['login']),

    container: document.getElementById('main-content'),

    init: async function () {
        // Load Static Components (Header & Footer)
        await this.loadComponent('header.html', 'header-container');
        await this.loadComponent('footer.html', 'footer-container');
        await this.loadComponent('accessibility.html', 'a11y-container');
        if (window.PageLogic) window.PageLogic.initChrome();

        // Handle Routing
        window.addEventListener('hashchange', () => this.handleRoute());
        await this.handleRoute(); // Initial load - Await this to ensure content is loaded

        // Initialize interactive elements after loading
        this.setupHeaderInteractions();
        if (window.A11y) window.A11y.apply();
        const sk = document.querySelectorAll('.skip-link, .skip-main');
        sk.forEach(s => s.addEventListener('click', e => {
            e.preventDefault();
            // Home: skip past the slider; inner pages: skip past the breadcrumb/title banner
            const hero = this.container.querySelector('.hero-section');
            const target = (hero && hero.nextElementSibling) || this.container.querySelector('.page-body') || this.container;
            this.container.focus({ preventScroll: true });
            const hdr = document.getElementById('header-container');
            const tb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-height')) || 0;
            const offset = hdr ? hdr.offsetHeight - tb : 0; // sticky header height once the top bar has scrolled away
            window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset), behavior: 'auto' });
        }));
    },

    /**
     * Loads a generic HTML component into a target element
     */
    loadComponent: async function (file, targetId) {
        try {
            const response = await fetch(file);
            if (!response.ok) throw new Error(`Failed to load ${file}`);
            const html = await response.text();
            document.getElementById(targetId).innerHTML = html;
        } catch (error) {
            console.error(error);
            document.getElementById(targetId).innerHTML = `<div class="error">Error loading component: ${file}</div>`;
        }
    },

    /**
     * Handles the current hash route
     */
    handleRoute: async function () {
        // Get hash without the '#' and remove query params if any
        const rawHash = window.location.hash.slice(1);
        let hash = rawHash.split('?')[0];
        const query = new URLSearchParams(rawHash.split('?')[1] || '').get('q') || '';
        if (hash === 'search' && !this.pages.includes('search')) this.pages.push('search');

        // Default route
        if (!hash) hash = 'home';

        // Resolve file from route map
        const isPage = this.pages.includes(hash);
        const file = isPage ? 'pages/' + hash + '.html' : 'home.html';
        if (!isPage) hash = 'home';

        try {
            const response = await fetch(file);
            if (!response.ok) throw new Error(`Failed to load page ${file}`);
            const html = await response.text();
            this.container.innerHTML = html;

            // Scroll to top and set a meaningful title
            window.scrollTo(0, 0);
            const h1 = this.container.querySelector('h1');
            const base = 'Bihar Scheduled Tribes Research Institute (BSTRI), Patna';
            document.title = (isPage && h1) ? h1.textContent.trim() + ' | BSTRI' : base;
            if (window.PageLogic) window.PageLogic.init(hash, query);

            // Update active state in nav (if applicable)
            this.updateActiveNav(hash);

            // Initialize Hero Slider if on home page
            if (hash === 'home' || hash === '') {
                if (window.HomeLogic) {
                    window.HomeLogic.initHeroSlider();
                }
            } else {
                // Cleanup if leaving home (optional, but good practice)
                if (window.HomeLogic) {
                    window.HomeLogic.cleanup();
                }
            }

        } catch (error) {
            console.error(error);
            this.container.innerHTML = `
                <div class="container" style="padding: 100px 0; text-align: center;">
                    <h2>404 - Page Not Found</h2>
                    <p>The requested content could not be loaded.</p>
                    <a href="#" class="btn" style="margin-top: 20px;">Return Home</a>
                </div>
            `;
        }
    },

    /**
     * Adds interactivity to the header (mobile toggle, etc.)
     * Since header is loaded dynamically, we must do this after injection
     */
    setupHeaderInteractions: function () {
        // Dropdown hover logic is handled by CSS primarily

        // Search Overlay Logic
        const searchBtn = document.getElementById('searchBtn');
        const searchOverlay = document.getElementById('searchOverlay');
        const searchClose = document.getElementById('searchClose');

        if (searchBtn && searchOverlay && searchClose) {
            searchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                searchOverlay.classList.add('active');
            });

            searchClose.addEventListener('click', () => {
                searchOverlay.classList.remove('active');
            });

            // Close when clicking outside the box
            document.addEventListener('click', (e) => {
                if (searchOverlay.classList.contains('active') && !searchOverlay.contains(e.target) && !searchBtn.contains(e.target)) {
                    searchOverlay.classList.remove('active');
                }
            });

            // Focus the input when opened
            searchBtn.addEventListener('click', () => {
                const inp = searchOverlay.querySelector('input');
                if (inp) setTimeout(() => inp.focus(), 50);
            });

            // Close on escape key
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && searchOverlay.classList.contains('active')) {
                    searchOverlay.classList.remove('active');
                }
            });
        }

        // Mobile Nav Logic
        const mobileToggle = document.getElementById('mobileToggle');
        const navMenu = document.querySelector('.nav-menu');
        const navOverlay = document.getElementById('navOverlay');

        if (mobileToggle && navMenu && navOverlay) {
            // Toggle Menu
            mobileToggle.addEventListener('click', () => {
                navMenu.classList.toggle('active');
                navOverlay.classList.toggle('active');
            });

            // Close when clicking overlay
            navOverlay.addEventListener('click', () => {
                navMenu.classList.remove('active');
                navOverlay.classList.remove('active');
            });

            // Mobile Menu Close Button
            const mobileClose = document.getElementById('mobileClose');
            if (mobileClose) {
                mobileClose.addEventListener('click', () => {
                    navMenu.classList.remove('active');
                    navOverlay.classList.remove('active');
                });
            }

            // Accordion Logic for Mobile Big Nav
            const hasChildLinks = document.querySelectorAll('.has-child > a');
            hasChildLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    // Only apply on mobile (window width < 991px)
                    if (window.innerWidth <= 991) {
                        e.preventDefault();
                        const parent = link.parentElement;
                        const subMenu = parent.querySelector('.big-nav') || parent.querySelector('.dropdown');

                        if (subMenu) {
                            // Toggle current
                            if (subMenu.classList.contains('show')) {
                                subMenu.classList.remove('show');
                                subMenu.style.display = 'none';
                            } else {
                                // Close others (optional, keep false for multiple open)
                                document.querySelectorAll('.big-nav, .dropdown').forEach(el => {
                                    el.classList.remove('show');
                                    el.style.display = ''; // Reset to css default
                                });

                                subMenu.classList.add('show');
                                subMenu.style.display = 'block';
                            }
                        }
                    }
                });
            });
        }
    },

    updateActiveNav: function (hash) {
        // Remove active class from all
        document.querySelectorAll('.nav-menu a').forEach(a => a.classList.remove('active'));

        // Add to current
        // Simple matching logic
        const cur = document.querySelector('.nav-menu a[href="#' + hash + '"]');
        if (cur) cur.classList.add('active');
    }
};

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
