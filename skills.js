(() => {
    const root = document.querySelector('#skills [data-sk-root]');
    if (!root) return;

    const categories = {
        frontend: {
            title: '01 / FRONTEND',
            items: [
                'HTML',
                'CSS',
                'JavaScript',
                'TypeScript',
                'React',
                'Next.js',
                'Tailwind CSS'
            ]
        },
        backend: {
            title: '02 / BACKEND',
            items: [
                'Node.js',
                'Spring Boot',
                'Flask'
            ]
        },
        database: {
            title: '03 / DATABASE & ORM',
            items: [
                'PostgreSQL',
                'Prisma'
            ]
        },
        languages: {
            title: '04 / LANGUAGES',
            items: [
                'C',
                'C++',
                'Java',
                'Python (fundamentals)'
            ]
        },
        devtools: {
            title: '05 / DEV TOOLS',
            items: [
                'Git',
                'GitHub',
                'VS Code',
                'Docker',
                'Google Antigravity'
            ]
        },
        design: {
            title: '06 / DESIGN & 3D',
            items: [
                'Figma',
                'Canva',
                'Blender'
            ]
        }
    };

    const keys = Array.from(root.querySelectorAll('.sk-key'));
    const crt = root.querySelector('.sk-crt');
    const screenBody = root.querySelector('.sk-screen-body');
    const screenHead = root.querySelector('.sk-screen-head');
    const screenList = root.querySelector('.sk-screen-list');
    const powerBtn = root.querySelector('.sk-power');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    let activeKey = 'frontend';
    let powered = true;

    function renderCategory(keyId, animate) {
        const data = categories[keyId];
        if (!data) return;

        screenHead.textContent = data.title;
        screenList.replaceChildren();

        data.items.forEach((label, idx) => {
            const li = document.createElement('li');
            li.textContent = label;
            if (idx === data.items.length - 1) {
                const cursor = document.createElement('span');
                cursor.className = 'sk-cursor';
                cursor.setAttribute('aria-hidden', 'true');
                li.append(cursor);
            }
            screenList.append(li);
        });

        if (animate && !reducedMotion.matches) {
            screenBody.classList.remove('is-swap');
            void screenBody.offsetWidth;
            screenBody.classList.add('is-swap');
        }
    }

    function selectKey(keyId) {
        if (!categories[keyId]) return;
        const changed = activeKey !== keyId;
        activeKey = keyId;

        keys.forEach((btn) => {
            const selected = btn.dataset.skKey === keyId;
            btn.classList.toggle('is-active', selected);
            btn.setAttribute('aria-pressed', String(selected));
        });

        if (!powered) {
            setPower(true);
            renderCategory(keyId, true);
        } else if (changed) {
            renderCategory(keyId, true);
        }
    }

    function setPower(nextState) {
        powered = Boolean(nextState);
        crt.classList.toggle('is-off', !powered);
        powerBtn.setAttribute('aria-pressed', String(powered));
        powerBtn.setAttribute('aria-label', powered ? 'Turn monitor off' : 'Turn monitor on');
        screenBody.setAttribute('aria-hidden', String(!powered));
    }

    keys.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            selectKey(btn.dataset.skKey);
        });

        btn.addEventListener('keydown', (e) => {
            const step = {
                ArrowRight: 1,
                ArrowLeft: -1,
                ArrowDown: 2,
                ArrowUp: -2
            }[e.key];
            if (step === undefined) return;
            e.preventDefault();
            const next = keys[(idx + step + keys.length) % keys.length];
            next.focus();
        });
    });

    powerBtn.addEventListener('click', () => {
        setPower(!powered);
    });

    renderCategory(activeKey, false);
})();
