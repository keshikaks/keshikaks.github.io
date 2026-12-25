(() => {
    const hasGsap = typeof window.gsap !== 'undefined';
    const hasST = typeof window.ScrollTrigger !== 'undefined';
    const hasFlip = typeof window.Flip !== 'undefined';
    const hasLenis = typeof window.Lenis !== 'undefined';

    if (hasGsap) {
        const plugins = [];
        if (hasST) plugins.push(window.ScrollTrigger);
        if (hasFlip) plugins.push(window.Flip);
        if (plugins.length) window.gsap.registerPlugin(...plugins);
    }

    const q = (s, ctx = document) => ctx.querySelector(s);
    const qa = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const smooth = (t) => t * t * (3 - 2 * t);
    const pop = (u) => {
        const c1 = 1.35;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    };
    const easeOut = (u) => 1 - Math.pow(1 - u, 3);

    // -------------------------------------------------------------------------
    // Torn-paper polygon geometry (always required regardless of motion pref)
    // -------------------------------------------------------------------------
    const stage = q('.band-stage');
    const band = q('.band');

    if (band) {
        const edge = (b) =>
            Array.from({ length: 501 }, (_, i) => {
                const x = b ? 500 - i : i;
                return (
                    x / 5 +
                    '% ' +
                    ((b ? 95 : 6) +
                        3 * Math.sin(x * 0.026 + b) +
                        1.2 * Math.sin(x * 0.098) +
                        Math.sin(x * 0.22) +
                        Math.sin(x * x * 19) * 0.38) +
                    '%'
                );
            }).join(',');

        band.style.setProperty('--tear', 'polygon(' + edge(0) + ',' + edge(1) + ')');

        const rip = Array.from({ length: 161 }, (_, i) => {
            const x = i / 1.6;
            const y =
                50 +
                3.6 * Math.sin(x * 0.045 + 0.7) +
                2.2 * Math.cos(x * 0.11) +
                1.5 * Math.sin(x * 0.37 + 1.4) +
                Math.sin(x * 0.83) +
                0.85 * Math.sin(x * 2.1 + x * x * 0.13);
            return [x.toFixed(2) + '%', y.toFixed(2)];
        });

        band.style.setProperty(
            '--rip-t',
            'polygon(0% 0%,100% 0%,' +
                rip
                    .slice()
                    .reverse()
                    .map(([x, y]) => x + ' ' + (+y + 0.4).toFixed(2) + '%')
                    .join(',') +
                ')'
        );

        band.style.setProperty(
            '--rip-b',
            'polygon(' +
                rip.map(([x, y]) => x + ' ' + (+y - 0.4).toFixed(2) + '%').join(',') +
                ',100% 100%,0% 100%)'
        );
    }

    function applyReducedBand() {
        if (!band) return;
        band.style.setProperty('--tear-p', 1);
        band.style.setProperty('--shade', 0);
        band.style.setProperty('--name-o', 1);
        band.style.setProperty('--name-s', 1);
        band.style.setProperty('--name-y', '0px');
        band.style.setProperty('--img-o', 1);
        band.style.setProperty('--img-s', 1);
        band.style.setProperty('--img-y', '0px');
        band.style.setProperty('--lift', '0%');
    }

    // -------------------------------------------------------------------------
    // Navigation shell & page identity (shared across motion modes)
    // -------------------------------------------------------------------------
    const nav = q('.folio-nav');
    const navToggle = nav ? q('button', nav) : null;
    const navLinksWrap = nav ? q('.folio-links', nav) : null;
    const navLinks = nav ? qa('.folio-links a', nav) : [];
    const currentPage = document.body?.dataset.page || 'home';
    const isHomePage = currentPage === 'home';
    const heroEl = q('.v2-hero');
    const heroLettering = heroEl ? q('svg g[font-size="150"]', heroEl) : null;
    const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const navBreakpoint = 1080;

    // Resolve each nav link to its homepage target element (null for external/subpage links)
    const navTargets = navLinks.map((link) => {
        if (!isHomePage) return null;
        if (link.hasAttribute('data-nav-home')) return heroEl;
        const hash = link.getAttribute('href') || '';
        return hash.startsWith('#') && hash.length > 1 ? q(hash) : null;
    });

    const workLayersEl = q('.v2-work-layers');
    const midSurfaceEl = q('.v2-mid-surface');

    function updateMidStickyTop() {
        if (!midSurfaceEl) return;
        const topVal = Math.min(0, Math.round(window.innerHeight - midSurfaceEl.offsetHeight));
        midSurfaceEl.style.setProperty('--mid-sticky-top', topVal + 'px');
    }

    function getScrollTargetY(el) {
        if (!el || el === heroEl) return 0;
        if (workLayersEl && midSurfaceEl && midSurfaceEl.contains(el)) {
            const layersTop = workLayersEl.getBoundingClientRect().top + window.scrollY;
            const relTop = el.getBoundingClientRect().top - midSurfaceEl.getBoundingClientRect().top;
            return Math.max(0, Math.round(layersTop + relTop));
        }
        return Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
    }

    let indicator = null;
    if (navLinksWrap) {
        indicator = document.createElement('span');
        indicator.className = 'folio-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        navLinksWrap.append(indicator);
    }

    function setMenuOpen(open) {
        if (!nav || !navToggle) return;
        nav.classList.toggle('open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }

    if (navToggle) {
        navToggle.addEventListener('click', () => {
            setMenuOpen(!nav.classList.contains('open'));
        });
    }

    document.addEventListener('click', (e) => {
        if (!nav) return;
        if (!nav.contains(e.target) || e.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('focusin', (e) => {
        if (nav && !nav.contains(e.target)) setMenuOpen(false);
    });

    document.addEventListener('keydown', (e) => {
        if (nav && e.key === 'Escape' && nav.classList.contains('open')) {
            setMenuOpen(false);
            navToggle?.focus();
        }
    });

    let activeNavIndex = -1;
    let navShown = false;

    function moveIndicator(index, immediate) {
        if (!navLinksWrap || !indicator || index < 0 || !navLinks[index]) return;
        const desktopNav = window.innerWidth > navBreakpoint;
        navLinksWrap.classList.toggle('has-indicator', desktopNav && hasGsap);
        if (!desktopNav || !hasGsap) {
            indicator.style.opacity = '0';
            return;
        }
        const link = navLinks[index];
        const x = link.offsetLeft;
        const w = link.offsetWidth;
        if (immediate || parseFloat(getComputedStyle(indicator).opacity) === 0) {
            window.gsap.set(indicator, { x, width: w, opacity: 1 });
        } else {
            window.gsap.to(indicator, {
                x,
                width: w,
                opacity: 1,
                duration: 0.3,
                ease: 'power3.out',
                overwrite: 'auto'
            });
        }
    }

    function updateActiveNav(immediate) {
        if (!nav || !navLinks.length) return;
        if (!isHomePage) {
            const pageIdx = navLinks.findIndex((l) => l.getAttribute('aria-current') === 'page');
            if (pageIdx >= 0) {
                activeNavIndex = pageIdx;
                if (navShown) moveIndicator(pageIdx, immediate);
            }
            return;
        }

        const y = window.scrollY + 124;
        let active = 0;
        navTargets.forEach((sec, i) => {
            if (!sec) return;
            const docTop = getScrollTargetY(sec);
            if (y >= docTop) active = i;
        });
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
            const contactIdx = navLinks.findIndex((l) => l.getAttribute('href') === '#contact');
            if (contactIdx >= 0) active = contactIdx;
        }
        if (active !== activeNavIndex || immediate) {
            activeNavIndex = active;
            navLinks.forEach((link, i) => {
                if (i === active) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
            if (navShown) moveIndicator(active, immediate);
        }
    }

    function setNavVisibility(visible, animate) {
        if (!nav) return;
        if (visible === navShown) return;
        navShown = visible;
        nav.inert = !visible;
        nav.classList.toggle('shown', visible);
        if (!visible) setMenuOpen(false);

        if (hasGsap && animate) {
            window.gsap.killTweensOf(nav);
            if (visible) {
                window.gsap.fromTo(
                    nav,
                    { yPercent: -102 },
                    {
                        yPercent: 0,
                        duration: 0.32,
                        ease: 'power3.out',
                        clearProps: 'transform'
                    }
                );
                updateActiveNav(true);
            } else {
                window.gsap.to(nav, {
                    yPercent: -102,
                    duration: 0.24,
                    ease: 'power2.in',
                    onComplete: () => {
                        if (!navShown) window.gsap.set(nav, { clearProps: 'transform' });
                    }
                });
            }
        } else if (visible) {
            updateActiveNav(true);
        }
    }

    // -------------------------------------------------------------------------
    // Pixelmorphic Page Transition Curtain
    // -------------------------------------------------------------------------
    const curtainEl = q('.px-curtain');
    let curtainTiles = [];
    const PT_STORAGE_KEY = 'v2_pt';

    function buildCurtainTiles() {
        if (!curtainEl || curtainTiles.length) return curtainTiles;
        const frag = document.createDocumentFragment();
        const total = 40;
        const maroonSpots = new Set([6, 13, 27, 34]);
        for (let i = 0; i < total; i++) {
            const tile = document.createElement('span');
            tile.className = 'px-tile' + (maroonSpots.has(i) ? ' is-maroon' : i % 3 === 0 ? ' is-soft' : '');
            frag.append(tile);
        }
        curtainEl.append(frag);
        curtainTiles = qa('.px-tile', curtainEl);
        return curtainTiles;
    }

    function clearCurtainImmediate() {
        if (!curtainEl) return;
        curtainEl.classList.remove('is-active');
        if (hasGsap && curtainTiles.length) {
            window.gsap.killTweensOf(curtainTiles);
            window.gsap.set(curtainTiles, { scale: 0, opacity: 0, clearProps: 'transform,opacity' });
        }
    }

    function runPageEnterTransition() {
        if (!curtainEl || reducedMotionQuery.matches || !hasGsap) {
            try { sessionStorage.removeItem(PT_STORAGE_KEY); } catch {}
            return;
        }
        let pending = false;
        try {
            pending = sessionStorage.getItem(PT_STORAGE_KEY) === '1';
            sessionStorage.removeItem(PT_STORAGE_KEY);
        } catch {}
        if (!pending) return;

        const tiles = buildCurtainTiles();
        const cols = window.innerWidth <= 720 ? 5 : 8;
        const rows = window.innerWidth <= 720 ? 8 : 5;
        curtainEl.classList.add('is-active');
        window.gsap.set(tiles, { scale: 1.04, opacity: 1 });
        window.gsap.to(tiles, {
            scale: 0,
            opacity: 0,
            duration: 0.34,
            ease: 'power2.inOut',
            stagger: {
                grid: [rows, cols],
                from: 'center',
                amount: 0.24
            },
            onComplete: clearCurtainImmediate
        });
    }

    let isNavigating = false;
    function navigateWithTransition(url) {
        if (isNavigating) return;
        if (!curtainEl || reducedMotionQuery.matches || !hasGsap) {
            location.href = url;
            return;
        }
        isNavigating = true;
        window.__folioLenis?.stop();
        try { sessionStorage.setItem(PT_STORAGE_KEY, '1'); } catch {}

        const tiles = buildCurtainTiles();
        const cols = window.innerWidth <= 720 ? 5 : 8;
        const rows = window.innerWidth <= 720 ? 8 : 5;
        curtainEl.classList.add('is-active');
        window.gsap.killTweensOf(tiles);
        window.gsap.set(tiles, { scale: 0, opacity: 0.9 });
        window.gsap.to(tiles, {
            scale: 1.04,
            opacity: 1,
            duration: 0.28,
            ease: 'power2.in',
            stagger: {
                grid: [rows, cols],
                from: 'edges',
                amount: 0.2
            },
            onComplete: () => {
                location.href = url;
            }
        });
    }

    addEventListener('pageshow', () => {
        isNavigating = false;
        window.__folioLenis?.start();
        clearCurtainImmediate();
    });

    // Attach smooth page transition to internal navigation links
    document.addEventListener('click', (e) => {
        const anchor = e.target.closest('a[href]');
        if (!anchor) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || anchor.target === '_blank' || anchor.hasAttribute('download')) return;

        const rawHref = anchor.getAttribute('href') || '';
        if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

        let parsed;
        try {
            parsed = new URL(anchor.href, location.href);
        } catch {
            return;
        }
        if (parsed.origin !== location.origin) return;

        // If on homepage clicking Home ("./"), smooth scroll to top instead of page reload
        const normPath = (p) => p.replace(/index\.html$/, '');
        if (isHomePage && normPath(parsed.pathname) === normPath(location.pathname) && (!parsed.hash || parsed.hash === '#top')) {
            e.preventDefault();
            setMenuOpen(false);
            if (window.__folioLenis) {
                window.__folioLenis.scrollTo(0, { duration: 1.0 });
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
        }

        e.preventDefault();
        setMenuOpen(false);
        navigateWithTransition(anchor.href);
    });

    runPageEnterTransition();

    const heroCoverTriggerEl = q('#about');
    const shouldShowHomeNav = () => {
        if (!isHomePage) return true;
        if (heroCoverTriggerEl) {
            return heroCoverTriggerEl.getBoundingClientRect().top <= Math.round(window.innerHeight * 0.42) && window.scrollY > 40;
        }
        return heroLettering ? heroLettering.getBoundingClientRect().bottom <= 58 && window.scrollY > 0 : false;
    };

    // -------------------------------------------------------------------------
    // If GSAP is unavailable, keep reduced/static fallback functional
    // -------------------------------------------------------------------------
    if (!hasGsap) {
        applyReducedBand();
        updateMidStickyTop();
        const fallbackUpdate = () => {
            const visible = shouldShowHomeNav();
            setNavVisibility(visible, false);
            if (visible) updateActiveNav(true);
        };
        addEventListener('scroll', fallbackUpdate, { passive: true });
        addEventListener('resize', () => {
            updateMidStickyTop();
            fallbackUpdate();
        }, { passive: true });
        fallbackUpdate();
        return;
    }

    // -------------------------------------------------------------------------
    // GSAP MatchMedia orchestration
    // -------------------------------------------------------------------------
    const mm = window.gsap.matchMedia();

    // Reduced-motion branch: instant states, no Lenis, accessible static fallbacks
    mm.add('(prefers-reduced-motion: reduce)', () => {
        document.documentElement.classList.remove('js-motion');
        applyReducedBand();
        updateMidStickyTop();

        const onScrollReduced = () => {
            const visible = shouldShowHomeNav();
            setNavVisibility(visible, false);
            if (visible) updateActiveNav(true);
        };
        const onResizeReduced = () => {
            setMenuOpen(false);
            updateMidStickyTop();
            onScrollReduced();
        };
        addEventListener('scroll', onScrollReduced, { passive: true });
        addEventListener('resize', onResizeReduced, { passive: true });
        onScrollReduced();

        return () => {
            removeEventListener('scroll', onScrollReduced);
            removeEventListener('resize', onResizeReduced);
        };
    });

    // Full-motion branch
    mm.add('(prefers-reduced-motion: no-preference)', () => {
        const gsap = window.gsap;
        const ScrollTrigger = window.ScrollTrigger;
        document.documentElement.classList.add('js-motion');
        updateMidStickyTop();

        // Lenis + GSAP Ticker + ScrollTrigger integration
        let lenis = null;
        let tickFn = null;
        if (hasLenis) {
            lenis = new window.Lenis({
                lerp: 0.1,
                smoothWheel: true,
                syncTouch: false
            });
            window.__folioLenis = lenis;
            if (hasST) lenis.on('scroll', ScrollTrigger.update);
            tickFn = (time) => lenis.raf(time * 1000);
            gsap.ticker.add(tickFn);
            gsap.ticker.lagSmoothing(0);
        }

        // Smooth anchor scrolling & Back to Top via Lenis
        const anchorLinks = [
            ...navLinks.filter((l) => (l.getAttribute('href') || '').startsWith('#')),
            isHomePage ? q('.folio-brand') : null,
            q('.footer-bar a[href="#"]')
        ].filter(Boolean);

        const onAnchorClick = (e) => {
            const link = e.currentTarget;
            const href = link.getAttribute('href') || '';
            if (href === './') return;
            if (!href.startsWith('#')) return;
            const el = href === '#' ? null : q(href);
            if (href !== '#' && !el) return;
            e.preventDefault();
            setMenuOpen(false);
            const targetY = href === '#' ? 0 : getScrollTargetY(el);
            if (lenis) {
                lenis.scrollTo(targetY, {
                    offset: href === '#' ? 0 : -64,
                    duration: href === '#' ? 1.05 : 0.95
                });
            } else if (href === '#') {
                window.scrollTo(0, 0);
            } else {
                window.scrollTo({ top: Math.max(0, targetY - 64), behavior: 'smooth' });
            }
            if (href !== '#') {
                history.replaceState(null, '', href);
            }
        };
        anchorLinks.forEach((a) => a.addEventListener('click', onAnchorClick));

        // ---------------------------------------------------------------------
        // 1. Continuous Opening Animation: centered face -> PORTFOLIO assembly
        // ---------------------------------------------------------------------
        const heroSvg = heroEl ? q('svg', heroEl) : null;
        const heroTopL = heroEl ? q('.hero-top-l', heroEl) : null;
        const heroTopR = heroEl ? q('.hero-top-r', heroEl) : null;
        const heroPortf = heroEl ? q('.hero-portf', heroEl) : null;
        const heroLio = heroEl ? q('.hero-lio', heroEl) : null;
        const heroFace = heroEl ? q('.hero-face', heroEl) : null;
        const heroArrow = heroEl ? q('.hero-arrow', heroEl) : null;
        const heroNote = heroEl ? q('.hero-note', heroEl) : null;
        const socialIcons = heroEl ? qa('.top-social a', heroEl) : [];

        if (isHomePage && heroSvg && heroFace) {
            const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

            // SVG <image x="607" y="-11" width="220" height="220"> center is (717, 99);
            // SVG viewBox="0 0 1120 300" center is (560, 150) => delta (-157, +51)
            if (heroPortf) gsap.set(heroPortf, { y: 128, x: -16, opacity: 0 });
            if (heroLio) gsap.set(heroLio, { y: 128, x: 16, opacity: 0 });
            if (heroTopL && heroTopR) gsap.set([heroTopL, heroTopR], { opacity: 0, y: 10 });
            if (heroNote) gsap.set(heroNote, { opacity: 0, y: 8 });
            if (socialIcons.length) gsap.set(socialIcons, { opacity: 0, y: -8 });
            if (heroArrow) {
                const arrowLen = heroArrow.getTotalLength();
                gsap.set(heroArrow, { strokeDasharray: arrowLen, strokeDashoffset: arrowLen });
            }

            // Step 1-2: Face enters smoothly at screen center
            gsap.set(heroFace, {
                x: -157,
                y: 51,
                scale: 1.02,
                opacity: 0,
                svgOrigin: '717 99'
            });

            heroTl
                .to(heroFace, {
                    opacity: 1,
                    scale: 1.24,
                    duration: 0.36,
                    ease: 'power2.out'
                }, 0.04)
                // Step 3: Face glides smoothly into its O slot in PORTFOLIO
                .to(heroFace, {
                    x: 0,
                    y: 0,
                    scale: 1,
                    duration: 0.56,
                    ease: 'power3.inOut',
                    clearProps: 'transform,opacity,svgOrigin'
                }, 0.44)
                // Step 4: PORTF and LIO assemble cleanly around the face
                .to([heroPortf, heroLio].filter(Boolean), {
                    x: 0,
                    y: 0,
                    opacity: 1,
                    duration: 0.52,
                    stagger: 0.05,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity'
                }, 0.62);

            // Step 5: Draw handwritten arrow after PORTFOLIO is assembled
            if (heroArrow) {
                heroTl.to(heroArrow, {
                    strokeDashoffset: 0,
                    duration: 0.38,
                    ease: 'power2.inOut',
                    clearProps: 'strokeDasharray,strokeDashoffset'
                }, 0.98);
            }

            // Step 6: Reveal "that's me!"
            if (heroNote) {
                heroTl.to(heroNote, {
                    opacity: 1,
                    y: 0,
                    duration: 0.32,
                    ease: 'power2.out',
                    clearProps: 'transform,opacity'
                }, 1.14);
            }

            // Step 7: Reveal Developer & Creator, 2026 and social icons
            if (heroTopL && heroTopR) {
                heroTl.to([heroTopL, heroTopR], {
                    opacity: 1,
                    y: 0,
                    duration: 0.34,
                    stagger: 0.04,
                    clearProps: 'transform,opacity'
                }, 1.16);
            }

            if (socialIcons.length) {
                heroTl.to(socialIcons, {
                    opacity: 1,
                    y: 0,
                    duration: 0.32,
                    stagger: 0.06,
                    clearProps: 'transform,opacity'
                }, 1.2);
            }
        }

        // ---------------------------------------------------------------------
        // 2. About Full-Screen Scroll-Over & Masked Heading Reveal
        // ---------------------------------------------------------------------
        const aboutEl = q('#about');
        const aboutTitle = aboutEl ? q('.anim-mask-in', aboutEl) : null;
        const aboutHey = aboutEl ? q('.bio-hey', aboutEl) : null;
        const aboutIdentity = aboutEl ? q('.identity', aboutEl) : null;

        if (heroEl && aboutEl && hasST) {
            gsap.to(heroEl, {
                scale: 0.96,
                opacity: 0.32,
                ease: 'none',
                scrollTrigger: {
                    trigger: aboutEl,
                    start: 'top bottom',
                    end: 'top top',
                    scrub: true,
                    onLeave: () => { heroEl.style.visibility = 'hidden'; },
                    onEnterBack: () => { heroEl.style.visibility = 'visible'; }
                }
            });
        }

        if (aboutEl && hasST) {
            if (aboutHey) gsap.set(aboutHey, { opacity: 0, y: 12 });
            if (aboutTitle) gsap.set(aboutTitle, { yPercent: 108 });
            if (aboutIdentity) gsap.set(aboutIdentity, { opacity: 0, y: 10 });

            ScrollTrigger.create({
                trigger: aboutEl,
                start: 'top 64%',
                once: true,
                onEnter: () => {
                    if (aboutHey) {
                        gsap.to(aboutHey, {
                            opacity: 1,
                            y: 0,
                            duration: 0.45,
                            ease: 'power2.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                    if (aboutTitle) {
                        gsap.to(aboutTitle, {
                            yPercent: 0,
                            duration: 0.72,
                            delay: 0.06,
                            ease: 'power3.out',
                            clearProps: 'transform'
                        });
                    }
                    if (aboutIdentity) {
                        gsap.to(aboutIdentity, {
                            opacity: 1,
                            y: 0,
                            duration: 0.5,
                            delay: 0.2,
                            ease: 'power2.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                }
            });
        }

        // ---------------------------------------------------------------------
        // 3. Torn-Paper KESHIKA Reveal via ScrollTrigger + Depth
        // ---------------------------------------------------------------------
        let bandMetrics = { stickyTop: 0 };
        const cacheBandMetrics = () => {
            if (!band) return;
            bandMetrics.stickyTop = parseFloat(getComputedStyle(band).top) || 0;
        };

        const updateBand = () => {
            if (!band || !stage) return;
            const r = band.getBoundingClientRect();
            const sr = stage.getBoundingClientRect();

            band.style.setProperty('--grid-y', (-(r.top + window.scrollY)).toFixed(2) + 'px');

            if (r.bottom > 0 && r.top < window.innerHeight) {
                band.style.setProperty(
                    '--lift',
                    Math.min(2, Math.max(0, (r.top / window.innerHeight) * 2)) + '%'
                );
            }

            const start = Math.min(sr.top + window.scrollY, window.innerHeight * 0.88);
            const end = bandMetrics.stickyTop - (sr.height - r.height);
            const p = clamp((start - sr.top) / Math.max(1, start - end));

            const tear = smooth(clamp(p / 0.38));
            const uName = clamp((p - 0.32) / 0.25);
            const uImg = clamp((p - 0.53) / 0.28);

            band.style.setProperty('--tear-p', tear.toFixed(4));
            band.style.setProperty('--shade', Math.min(1, tear * 6).toFixed(3));
            band.style.setProperty('--name-o', clamp(uName * 1.45).toFixed(3));
            band.style.setProperty('--name-s', (0.84 + 0.16 * pop(uName)).toFixed(4));
            // Subtle depth separation between background KESHIKA lettering and foreground portrait
            band.style.setProperty('--name-y', ((0.55 - p) * 14).toFixed(2) + 'px');
            band.style.setProperty('--img-o', clamp(uImg * 1.45).toFixed(3));
            band.style.setProperty('--img-s', (0.84 + 0.16 * pop(uImg)).toFixed(4));
            band.style.setProperty('--img-y', ((1 - easeOut(uImg)) * 18 - p * 4).toFixed(2) + 'px');
        };

        if (band && stage && hasST) {
            cacheBandMetrics();
            updateBand();
            ScrollTrigger.create({
                trigger: stage,
                start: 'top bottom',
                end: 'bottom top',
                onRefresh: () => {
                    cacheBandMetrics();
                    updateBand();
                },
                onUpdate: updateBand
            });
        }

        // ---------------------------------------------------------------------
        // 4. Skills & Tools Modern Laptop Entrance
        // ---------------------------------------------------------------------
        const skRoot = q('#skills [data-sk-root]');
        if (skRoot && hasST) {
            const skHead = q('.sk-head', skRoot);
            const skKeys = qa('.sk-key', skRoot);
            const skLaptop = q('.sk-laptop-body', skRoot);

            if (skHead) gsap.set(skHead, { opacity: 0, y: 18 });
            if (skKeys.length) gsap.set(skKeys, { opacity: 0, y: 14 });
            if (skLaptop) gsap.set(skLaptop, { opacity: 0, y: 28, scale: 0.96 });

            ScrollTrigger.create({
                trigger: skRoot,
                start: 'top 76%',
                once: true,
                onEnter: () => {
                    if (skHead) {
                        gsap.to(skHead, {
                            opacity: 1,
                            y: 0,
                            duration: 0.5,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                    if (skKeys.length) {
                        gsap.to(skKeys, {
                            opacity: 1,
                            y: 0,
                            duration: 0.42,
                            stagger: 0.045,
                            delay: 0.08,
                            ease: 'power2.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                    if (skLaptop) {
                        gsap.to(skLaptop, {
                            opacity: 1,
                            y: 0,
                            scale: 1,
                            duration: 0.72,
                            delay: 0.14,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                }
            });
        }

        // ---------------------------------------------------------------------
        // 5. LeetCode Reveal Trigger
        // ---------------------------------------------------------------------
        const practiceEl = q('.practice');
        if (practiceEl && hasST) {
            ScrollTrigger.create({
                trigger: practiceEl,
                start: 'top 82%',
                once: true,
                onEnter: () => practiceEl.__animateStats?.()
            });
        }

        // ---------------------------------------------------------------------
        // 6. Selected Work Scroll-Over & Composition Entrance
        // ---------------------------------------------------------------------
        const workSection = q('#projects');
        const workHeading = q('#projects h2');
        const workActions = q('#projects .actions');
        const workBoard = q('.work .board');
        const cards = qa('.work .board .print');
        const cardAngles = [-10, 6, -5, 9];

        if (midSurfaceEl && workSection && hasST) {
            gsap.to(midSurfaceEl, {
                scale: 0.975,
                opacity: 0.42,
                ease: 'none',
                scrollTrigger: {
                    trigger: workSection,
                    start: 'top bottom',
                    end: 'top top',
                    scrub: true
                }
            });
        }

        if (workSection && hasST) {
            if (workHeading) gsap.set(workHeading, { opacity: 0, y: 24 });
            if (workActions) gsap.set(workActions, { opacity: 0, y: 12 });
            if (cards.length) {
                gsap.set(cards, {
                    opacity: 0,
                    y: (i) => (i % 2 ? 28 : 20),
                    rotation: (i) => cardAngles[i] + (i % 2 ? 4 : -4)
                });
            }

            ScrollTrigger.create({
                trigger: workSection,
                start: 'top 74%',
                once: true,
                onEnter: () => {
                    if (workHeading) {
                        gsap.to(workHeading, {
                            opacity: 1,
                            y: 0,
                            duration: 0.58,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                    if (workActions) {
                        gsap.to(workActions, {
                            opacity: 1,
                            y: 0,
                            duration: 0.46,
                            delay: 0.1,
                            ease: 'power2.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                    if (workBoard && cards.length) {
                        const untouched = cards.filter((c) => c.dataset.moved !== '1');
                        if (!untouched.length) {
                            gsap.set(cards, { clearProps: 'opacity,transform' });
                            return;
                        }
                        gsap.to(untouched, {
                            opacity: 1,
                            y: 0,
                            rotation: (i, el) => cardAngles[cards.indexOf(el)] || 0,
                            duration: 0.62,
                            stagger: 0.08,
                            delay: 0.14,
                            ease: 'power3.out',
                            clearProps: 'opacity,transform'
                        });
                    }
                }
            });
        }

        // ---------------------------------------------------------------------
        // 10. Navbar entrance + active-link indicator synced with ScrollTrigger
        // ---------------------------------------------------------------------
        const syncNavState = () => {
            const visible = shouldShowHomeNav();
            setNavVisibility(visible, !isHomePage ? false : true);
            if (visible) updateActiveNav(!isHomePage);
        };

        if (lenis) {
            lenis.on('scroll', syncNavState);
        } else {
            addEventListener('scroll', syncNavState, { passive: true });
        }

        const onResize = () => {
            setMenuOpen(false);
            updateMidStickyTop();
            cacheBandMetrics();
            updateBand();
            syncNavState();
            if (navShown) moveIndicator(Math.max(0, activeNavIndex), true);
            if (hasST) ScrollTrigger.refresh();
        };

        const onLoadOrFonts = () => {
            updateMidStickyTop();
            cacheBandMetrics();
            updateBand();
            syncNavState();
            if (hasST) ScrollTrigger.refresh();
        };

        addEventListener('resize', onResize, { passive: true });
        addEventListener('load', onLoadOrFonts, { passive: true });
        document.fonts?.ready.then(onLoadOrFonts);
        syncNavState();

        return () => {
            document.documentElement.classList.remove('js-motion');
            anchorLinks.forEach((a) => a.removeEventListener('click', onAnchorClick));
            if (tickFn) gsap.ticker.remove(tickFn);
            if (lenis) {
                lenis.destroy();
                delete window.__folioLenis;
            } else {
                removeEventListener('scroll', syncNavState);
            }
            removeEventListener('resize', onResize);
            removeEventListener('load', onLoadOrFonts);
        };
    });
})();
