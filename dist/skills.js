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
                'Python'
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
    const screenHead = root.querySelector('.sk-screen-head');
    const screenList = root.querySelector('.sk-screen-list');
    const screenCount = root.querySelector('.sk-screen-count');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const hasGsap = () => typeof window.gsap !== 'undefined';

    let activeKey = 'frontend';
    let audioCtx = null;
    let noiseBuffer = null;
    let lastSoundTime = 0;

    function getAudioContext() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) audioCtx = new Ctx();
        return audioCtx;
    }

    function getNoiseBuffer(ctx) {
        if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
            return noiseBuffer;
        }
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noiseBuffer = buffer;
        return noiseBuffer;
    }

    function scheduleKeyClick(ctx) {
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.2, now);
        master.connect(ctx.destination);

        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2450, now);
        bp.Q.setValueAtTime(1.8, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.001, now);
        noiseGain.gain.linearRampToValueAtTime(0.95, now + 0.002);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

        noise.connect(bp);
        bp.connect(noiseGain);
        noiseGain.connect(master);
        noise.start(now);
        noise.stop(now + 0.04);

        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(205, now);
        osc.frequency.exponentialRampToValueAtTime(76, now + 0.025);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(920, now);

        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(0.001, now);
        oscGain.gain.linearRampToValueAtTime(0.58, now + 0.002);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

        osc.connect(lp);
        lp.connect(oscGain);
        oscGain.connect(master);
        osc.start(now);
        osc.stop(now + 0.045);
    }

    function playClick() {
        const nowMs = performance.now();
        if (nowMs - lastSoundTime < 35) return;
        lastSoundTime = nowMs;
        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            if (ctx.state === 'suspended') {
                ctx.resume().then(() => scheduleKeyClick(ctx)).catch(() => {});
            } else {
                scheduleKeyClick(ctx);
            }
        } catch {
            // Ignore audio playback errors in restricted contexts
        }
    }

    function animateKeyPress(btn) {
        if (reducedMotion.matches || !hasGsap()) return;
        window.gsap.killTweensOf(btn);
        window.gsap.fromTo(
            btn,
            { scale: 0.975 },
            { scale: 1, duration: 0.18, ease: 'back.out(2.4)', clearProps: 'scale' }
        );
    }

    function renderCategory(keyId, animate) {
        const data = categories[keyId];
        if (!data) return;

        screenHead.textContent = data.title;
        if (screenCount) {
            screenCount.textContent = `${data.items.length} ITEMS`;
        }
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

        if (animate && !reducedMotion.matches && hasGsap()) {
            const items = Array.from(screenList.children);
            window.gsap.killTweensOf([screenHead, items]);
            window.gsap.fromTo(
                screenHead,
                { opacity: 0.3, y: 3 },
                { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' }
            );
            window.gsap.fromTo(
                items,
                { opacity: 0, y: 6 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.24,
                    stagger: 0.03,
                    ease: 'power2.out',
                    clearProps: 'transform,opacity'
                }
            );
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

        if (changed) {
            renderCategory(keyId, true);
        }
    }

    keys.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            playClick();
            selectKey(btn.dataset.skKey);
            animateKeyPress(btn);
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

    renderCategory(activeKey, false);
})();
