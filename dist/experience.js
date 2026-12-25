(() => {
    const group = document.querySelector('[data-folder-group]');
    if (!group) return;

    const tabs = Array.from(group.querySelectorAll('[data-folder-tab]'));
    const panels = Array.from(group.querySelectorAll('[data-folder]'));
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const hasGsap = () => typeof window.gsap !== 'undefined';

    function openFolder(folderId, animate) {
        tabs.forEach((tab) => {
            const active = tab.dataset.folderTab === folderId;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });

        panels.forEach((panel) => {
            const active = panel.dataset.folder === folderId;
            panel.classList.toggle('is-active', active);
            panel.hidden = !active;
            if (active && animate && !reducedMotion.matches && hasGsap()) {
                const items = Array.from(panel.querySelectorAll('.exp-entry'));
                window.gsap.killTweensOf(items);
                window.gsap.fromTo(
                    items,
                    { opacity: 0, y: 12 },
                    { opacity: 1, y: 0, duration: 0.34, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
                );
            }
        });
    }

    tabs.forEach((tab, idx) => {
        tab.addEventListener('click', () => {
            openFolder(tab.dataset.folderTab, true);
        });

        tab.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const dir = e.key === 'ArrowRight' ? 1 : -1;
            const next = tabs[(idx + dir + tabs.length) % tabs.length];
            next.focus();
            openFolder(next.dataset.folderTab, true);
        });
    });
})();
