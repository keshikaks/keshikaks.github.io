(() => {
    // External writing portfolio URL — update here if the publication URL changes
    const WRITING_PORTFOLIO_URL = 'https://keshikaks.github.io/herthoughtsbykesh/';

    const stage = document.querySelector('[data-book-stage]');
    if (!stage) return;

    const book = stage.querySelector('[data-book]');
    const cover = stage.querySelector('[data-book-cover]');
    const bookmark = stage.querySelector('[data-writing-link]');
    const toggleBtn = stage.querySelector('[data-book-toggle]');
    const rightContent = stage.querySelector('.bc-right-content');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const hasGsap = () => typeof window.gsap !== 'undefined';

    if (bookmark) {
        bookmark.setAttribute('href', WRITING_PORTFOLIO_URL);
        bookmark.setAttribute('target', '_blank');
        bookmark.setAttribute('rel', 'noopener noreferrer');
    }

    let isOpen = true;

    function applyOpenState(open, animate) {
        isOpen = open;
        if (toggleBtn) {
            toggleBtn.textContent = open ? 'Close book' : 'Open book';
            toggleBtn.setAttribute('aria-pressed', String(open));
        }

        if (reducedMotion.matches || !hasGsap()) {
            book?.classList.toggle('is-open', open);
            return;
        }

        const gsap = window.gsap;
        const desktop = window.innerWidth > 820;

        if (!animate) {
            gsap.set(cover, { rotateY: open ? (desktop ? -168 : -180) : 0 });
            if (!desktop && cover) gsap.set(cover, { opacity: open ? 0 : 1 });
            book?.classList.toggle('is-open', open);
            return;
        }

        const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
        book?.classList.toggle('is-open', open);

        if (open) {
            tl.to(cover, {
                rotateY: desktop ? -168 : -180,
                opacity: desktop ? 1 : 0,
                duration: 0.95
            }, 0);

            if (rightContent) {
                tl.fromTo(
                    rightContent,
                    { opacity: 0.25, y: 10 },
                    { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out', clearProps: 'transform,opacity' },
                    0.42
                );
            }

            if (bookmark) {
                tl.fromTo(
                    bookmark,
                    { y: -16, opacity: 0 },
                    { y: 0, opacity: 1, duration: 0.48, ease: 'power2.out', clearProps: 'transform,opacity' },
                    0.56
                );
            }
        } else {
            tl.to(cover, {
                rotateY: 0,
                opacity: 1,
                duration: 0.78
            }, 0);
        }
    }

    if (reducedMotion.matches || !hasGsap()) {
        book?.classList.add('is-open');
        return;
    }

    const gsap = window.gsap;
    const desktop = window.innerWidth > 820;

    // Initial closed book entry, then smooth opening spread + bookmark reveal
    gsap.set(book, { opacity: 0, y: 30, scale: 0.94 });
    gsap.set(cover, { rotateY: 0, opacity: 1 });
    if (rightContent) gsap.set(rightContent, { opacity: 0 });
    if (bookmark) gsap.set(bookmark, { opacity: 0, y: -14 });

    const introTl = gsap.timeline({ delay: 0.08 });
    introTl
        .to(book, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            ease: 'power3.out',
            clearProps: 'y,scale,opacity'
        })
        .add(() => book?.classList.add('is-open'), '+=0.08')
        .to(cover, {
            rotateY: desktop ? -168 : -180,
            opacity: desktop ? 1 : 0,
            duration: 0.82,
            ease: 'power3.inOut'
        }, '+=0.02')
        .to(rightContent, {
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
            clearProps: 'opacity'
        }, '-=0.4')
        .to(bookmark, {
            opacity: 1,
            y: 0,
            duration: 0.42,
            ease: 'back.out(1.6)',
            clearProps: 'transform,opacity'
        }, '-=0.25');

    toggleBtn?.addEventListener('click', () => {
        applyOpenState(!isOpen, true);
    });
})();
