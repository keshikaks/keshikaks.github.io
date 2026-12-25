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
    // Navigation shell (shared across motion & reduced-motion modes)
    // -------------------------------------------------------------------------
    const nav = q('.folio-nav');
    const navToggle = nav ? q('button', nav) : null;
    const navLinksWrap = nav ? q('.folio-links', nav) : null;
    const navLinks = nav ? qa('.folio-links a', nav) : [];
    const navSections = navLinks.map((link) => q(link.hash));
    const heroLettering = q('header.wrap > svg g[font-size="150"]');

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
        if (!navLinksWrap || !indicator || !navLinks[index]) return;
        const desktopNav = window.innerWidth > 960;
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
        if (!nav || !navSections.length) return;
        let active = 0;
        navSections.forEach((sec, i) => {
            if (sec && sec.getBoundingClientRect().top <= 116) active = i;
        });
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
            active = location.hash === '#blog' ? 4 : 5;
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
    // If GSAP is unavailable, keep reduced/static fallback functional
    // -------------------------------------------------------------------------
    if (!hasGsap) {
        applyReducedBand();
        const fallbackUpdate = () => {
            const visible = heroLettering ? heroLettering.getBoundingClientRect().bottom <= 58 && window.scrollY > 0 : false;
            setNavVisibility(visible, false);
            if (visible) updateActiveNav(true);
        };
        addEventListener('scroll', fallbackUpdate, { passive: true });
        addEventListener('resize', fallbackUpdate, { passive: true });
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

        const onScrollReduced = () => {
            const visible = heroLettering
                ? heroLettering.getBoundingClientRect().bottom <= 58 && window.scrollY > 0
                : false;
            setNavVisibility(visible, false);
            if (visible) updateActiveNav(true);
        };
        addEventListener('scroll', onScrollReduced, { passive: true });
        addEventListener('resize', () => {
            setMenuOpen(false);
            onScrollReduced();
        }, { passive: true });
        onScrollReduced();

        return () => {
            removeEventListener('scroll', onScrollReduced);
        };
    });

    // Full-motion branch
    mm.add('(prefers-reduced-motion: no-preference)', () => {
        const gsap = window.gsap;
        const ScrollTrigger = window.ScrollTrigger;
        document.documentElement.classList.add('js-motion');

        // 10. Lenis + GSAP Ticker + ScrollTrigger integration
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
            ...navLinks,
            q('.folio-brand'),
            q('.footer-bar a[href="#"]')
        ].filter(Boolean);

        const onAnchorClick = (e) => {
            const link = e.currentTarget;
            const href = link.getAttribute('href');
            if (!href || !href.startsWith('#')) return;
            const target = href === '#' ? 0 : q(href);
            if (href !== '#' && !target) return;
            e.preventDefault();
            setMenuOpen(false);
            if (lenis) {
                lenis.scrollTo(target, {
                    offset: href === '#' ? 0 : -80,
                    duration: href === '#' ? 1.15 : 0.95
                });
            } else if (href === '#') {
                window.scrollTo(0, 0);
            } else {
                target.scrollIntoView();
            }
            if (href !== '#') {
                history.replaceState(null, '', href);
            }
        };
        anchorLinks.forEach((a) => a.addEventListener('click', onAnchorClick));

        // ---------------------------------------------------------------------
        // 1. Landing Page Entrance Timeline (<= 1.3s)
        // ---------------------------------------------------------------------
        const heroTopL = q('.hero-top-l');
        const heroTopR = q('.hero-top-r');
        const heroPortf = q('.hero-portf');
        const heroLio = q('.hero-lio');
        const heroFace = q('.hero-face');
        const heroArrow = q('.hero-arrow');
        const heroNote = q('.hero-note');
        const socialIcons = qa('.top-social a');

        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        if (heroPortf && heroLio) {
            gsap.set([heroPortf, heroLio], { y: 126 });
            heroTl.to(
                [heroPortf, heroLio],
                {
                    y: 0,
                    duration: 0.54,
                    stagger: 0.06,
                    clearProps: 'transform'
                },
                0
            );
        }

        if (heroTopL && heroTopR) {
            gsap.set([heroTopL, heroTopR], { opacity: 0, y: 10 });
            heroTl.to(
                [heroTopL, heroTopR],
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.36,
                    stagger: 0.05,
                    clearProps: 'transform,opacity'
                },
                0.04
            );
        }

        if (heroFace) {
            gsap.set(heroFace, {
                opacity: 0,
                scale: 0.78,
                rotation: -8,
                transformOrigin: '50% 50%'
            });
            heroTl.to(
                heroFace,
                {
                    opacity: 1,
                    scale: 1,
                    rotation: 0,
                    duration: 0.54,
                    ease: 'back.out(1.35)',
                    clearProps: 'transform,opacity'
                },
                0.2
            );
        }

        if (heroArrow) {
            const arrowLen = heroArrow.getTotalLength();
            gsap.set(heroArrow, {
                strokeDasharray: arrowLen,
                strokeDashoffset: arrowLen
            });
            heroTl.to(
                heroArrow,
                {
                    strokeDashoffset: 0,
                    duration: 0.42,
                    ease: 'power2.inOut',
                    clearProps: 'strokeDasharray,strokeDashoffset'
                },
                0.48
            );
        }

        if (heroNote) {
            gsap.set(heroNote, { opacity: 0, y: 10 });
            heroTl.to(
                heroNote,
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.36,
                    ease: 'power2.out',
                    clearProps: 'transform,opacity'
                },
                0.68
            );
        }

        if (socialIcons.length) {
            gsap.set(socialIcons, { opacity: 0, y: -8 });
            heroTl.to(
                socialIcons,
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.34,
                    stagger: 0.08,
                    ease: 'power2.out',
                    clearProps: 'transform,opacity'
                },
                0.58
            );
        }

        // ---------------------------------------------------------------------
        // 2. About Section (diagonal clip reveal, KESHIKA. mask, desktop parallax)
        // ---------------------------------------------------------------------
        const aboutEl = q('#about');
        const bioFigure = q('#about .figure');
        const aboutTitle = q('#about .anim-mask-in');

        if (aboutEl && hasST) {
            if (bioFigure) {
                gsap.fromTo(
                    bioFigure,
                    { clipPath: 'polygon(-25% -55%, -25% -55%, -65% 120%, -65% 120%)' },
                    {
                        clipPath: 'polygon(-25% -55%, 165% -55%, 125% 120%, -65% 120%)',
                        duration: 0.85,
                        ease: 'power3.out',
                        clearProps: 'clipPath',
                        scrollTrigger: {
                            trigger: aboutEl,
                            start: 'top 78%',
                            once: true
                        }
                    }
                );
            }

            if (aboutTitle) {
                gsap.from(aboutTitle, {
                    yPercent: 105,
                    duration: 0.68,
                    ease: 'power3.out',
                    clearProps: 'transform',
                    scrollTrigger: {
                        trigger: aboutEl,
                        start: 'top 78%',
                        once: true
                    }
                });
            }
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
        // 4. Skills & Tools CRT Boot-Up Trigger
        // ---------------------------------------------------------------------
        const skRoot = q('#skills [data-sk-root]');
        if (skRoot && hasST) {
            skRoot.__skPrepBoot?.();
            ScrollTrigger.create({
                trigger: q('.sk-crt', skRoot) || skRoot,
                start: 'top 78%',
                once: true,
                onEnter: () => skRoot.__skBoot?.()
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
        // 6. Selected Work Polaroid Individual Entrance
        // ---------------------------------------------------------------------
        const workBoard = q('.work .board');
        const cards = qa('.work .board .print');
        const cardAngles = [-10, 6, -5, 9];
        if (workBoard && cards.length && hasST) {
            gsap.set(cards, {
                opacity: 0,
                y: (i) => (i % 2 ? 28 : 20),
                rotation: (i) => cardAngles[i] + (i % 2 ? 4 : -4)
            });

            ScrollTrigger.create({
                trigger: workBoard,
                start: 'top 80%',
                once: true,
                onEnter: () => {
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
                        stagger: 0.09,
                        ease: 'power3.out',
                        clearProps: 'opacity,transform'
                    });
                }
            });
        }

        // ---------------------------------------------------------------------
        // 7. Experience & Achievements
        // ---------------------------------------------------------------------
        const historyEl = q('#experience');
        if (historyEl && hasST) {
            const entries = qa('.entry', historyEl);
            const dates = qa('.entry > span', historyEl);
            const titles = qa('.entry h3', historyEl);

            gsap.set(entries, { '--line-s': 0 });
            gsap.set(dates, { opacity: 0, x: -12 });
            gsap.set(titles, { clipPath: 'inset(0 100% 0 0)' });

            ScrollTrigger.create({
                trigger: historyEl,
                start: 'top 76%',
                once: true,
                onEnter: () => {
                    gsap.to(entries, {
                        '--line-s': 1,
                        duration: 0.65,
                        stagger: 0.09,
                        ease: 'power2.out'
                    });
                    gsap.to(dates, {
                        opacity: 1,
                        x: 0,
                        duration: 0.48,
                        stagger: 0.09,
                        delay: 0.08,
                        ease: 'power2.out',
                        clearProps: 'transform,opacity'
                    });
                    gsap.to(titles, {
                        clipPath: 'inset(0 0% 0 0)',
                        duration: 0.56,
                        stagger: 0.07,
                        delay: 0.12,
                        ease: 'power2.out',
                        clearProps: 'clipPath'
                    });
                }
            });
        }

        // ---------------------------------------------------------------------
        // 8. Beyond Code
        // ---------------------------------------------------------------------
        const blogEl = q('#blog');
        if (blogEl && hasST) {
            const blogHeading = q('h3', blogEl);
            gsap.set(blogEl, { '--line-s': 0 });
            if (blogHeading) {
                gsap.set(blogHeading, { clipPath: 'inset(0 100% -14% 0)' });
            }
            ScrollTrigger.create({
                trigger: blogEl,
                start: 'top 80%',
                once: true,
                onEnter: () => {
                    gsap.to(blogEl, {
                        '--line-s': 1,
                        duration: 0.7,
                        ease: 'power2.out'
                    });
                    if (blogHeading) {
                        gsap.to(blogHeading, {
                            clipPath: 'inset(0 0% -14% 0)',
                            duration: 0.78,
                            delay: 0.12,
                            ease: 'power2.out',
                            clearProps: 'clipPath'
                        });
                    }
                }
            });
        }

        // ---------------------------------------------------------------------
        // 9. Contact (word mask reveal + tagline ink wipe + divider)
        // ---------------------------------------------------------------------
        const footerEl = q('#contact');
        if (footerEl && hasST) {
            const footerWords = qa('h2 .anim-word-in', footerEl);
            const tagline = q('.tagline', footerEl);

            gsap.set(footerEl, { '--line-s': 0 });
            if (footerWords.length) gsap.set(footerWords, { yPercent: 108 });
            if (tagline) gsap.set(tagline, { clipPath: 'inset(0 100% -14% 0)' });

            ScrollTrigger.create({
                trigger: footerEl,
                start: 'top 82%',
                once: true,
                onEnter: () => {
                    gsap.to(footerEl, {
                        '--line-s': 1,
                        duration: 0.7,
                        ease: 'power2.out'
                    });
                    if (footerWords.length) {
                        gsap.to(footerWords, {
                            yPercent: 0,
                            duration: 0.62,
                            stagger: 0.08,
                            delay: 0.06,
                            ease: 'power3.out',
                            clearProps: 'transform'
                        });
                    }
                    if (tagline) {
                        gsap.to(tagline, {
                            clipPath: 'inset(0 0% -14% 0)',
                            duration: 0.75,
                            delay: 0.25,
                            ease: 'power2.out',
                            clearProps: 'clipPath'
                        });
                    }
                }
            });
        }

        // ---------------------------------------------------------------------
        // Desktop non-touch effects (About parallax & Contact magnetic email)
        // ---------------------------------------------------------------------
        const desktopPointer = matchMedia('(hover: hover) and (pointer: fine)');
        let emailCleanup = null;

        if (desktopPointer.matches) {
            if (bioFigure && aboutEl && hasST) {
                gsap.fromTo(
                    bioFigure,
                    { y: 18 },
                    {
                        y: -18,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: aboutEl,
                            start: 'top bottom',
                            end: 'bottom top',
                            scrub: true
                        }
                    }
                );
            }

            const emailEl = q('.contact-email');
            if (emailEl) {
                const qx = gsap.quickTo(emailEl, 'x', { duration: 0.35, ease: 'power3.out' });
                const qy = gsap.quickTo(emailEl, 'y', { duration: 0.35, ease: 'power3.out' });
                const onMove = (e) => {
                    const r = emailEl.getBoundingClientRect();
                    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
                    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
                    qx(clamp(dx, -1, 1) * 7);
                    qy(clamp(dy, -1, 1) * 5);
                };
                const onLeave = () => {
                    qx(0);
                    qy(0);
                };
                emailEl.addEventListener('mousemove', onMove);
                emailEl.addEventListener('mouseleave', onLeave);
                emailCleanup = () => {
                    emailEl.removeEventListener('mousemove', onMove);
                    emailEl.removeEventListener('mouseleave', onLeave);
                    gsap.set(emailEl, { clearProps: 'transform' });
                };
            }
        }

        // ---------------------------------------------------------------------
        // 10. Navbar entrance + active-link indicator synced with ScrollTrigger
        // ---------------------------------------------------------------------
        const syncNavState = () => {
            const visible = heroLettering
                ? heroLettering.getBoundingClientRect().bottom <= 58 && window.scrollY > 0
                : false;
            setNavVisibility(visible, true);
            if (visible) updateActiveNav(false);
        };

        if (lenis) {
            lenis.on('scroll', syncNavState);
        } else {
            addEventListener('scroll', syncNavState, { passive: true });
        }

        const onResize = () => {
            setMenuOpen(false);
            cacheBandMetrics();
            updateBand();
            syncNavState();
            if (navShown) moveIndicator(Math.max(0, activeNavIndex), true);
            if (hasST) ScrollTrigger.refresh();
        };

        const onLoadOrFonts = () => {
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
            emailCleanup?.();
        };
    });
})();
