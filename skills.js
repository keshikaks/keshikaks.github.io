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
    const crt = root.querySelector('.sk-crt');
    const screen = root.querySelector('.sk-screen');
    const screenBody = root.querySelector('.sk-screen-body');
    const screenHead = root.querySelector('.sk-screen-head');
    const screenList = root.querySelector('.sk-screen-list');
    const powerBtn = root.querySelector('.sk-power');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const hasGsap = () => typeof window.gsap !== 'undefined';

    let activeKey = 'frontend';
    let powered = true;
    let booted = false;
    let audioCtx = null;
    let noiseBuffer = null;
    let lastSoundTime = 0;

    function getAudioContext() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) {
            audioCtx = new Ctx();
        }
        return audioCtx;
    }

    function getNoiseBuffer(ctx) {
        if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
            return noiseBuffer;
        }
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.06));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noiseBuffer = buffer;
        return noiseBuffer;
    }

    function scheduleSwitchSound(ctx, isPower) {
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.2, now);
        master.connect(ctx.destination);

        // 1. Crisp filtered noise burst (plastic tactile snap)
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isPower ? 1250 : 2550, now);
        bp.Q.setValueAtTime(isPower ? 1.35 : 1.85, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.001, now);
        noiseGain.gain.linearRampToValueAtTime(isPower ? 0.85 : 0.95, now + 0.002);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (isPower ? 0.036 : 0.022));

        noise.connect(bp);
        bp.connect(noiseGain);
        noiseGain.connect(master);
        noise.start(now);
        noise.stop(now + 0.045);

        // 2. Mechanical body impact thump (deeper for power rocker switch)
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isPower ? 140 : 210, now);
        osc.frequency.exponentialRampToValueAtTime(isPower ? 46 : 78, now + (isPower ? 0.045 : 0.026));

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isPower ? 620 : 950, now);

        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(0.001, now);
        oscGain.gain.linearRampToValueAtTime(isPower ? 0.9 : 0.6, now + 0.002);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isPower ? 0.05 : 0.03));

        osc.connect(lp);
        lp.connect(oscGain);
        oscGain.connect(master);
        osc.start(now);
        osc.stop(now + 0.055);

        // 3. Subtle tactile micro-snap for vintage mechanical keycap feel
        if (!isPower) {
            const tick = ctx.createBufferSource();
            tick.buffer = getNoiseBuffer(ctx);

            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(3400, now + 0.012);

            const tickGain = ctx.createGain();
            tickGain.gain.setValueAtTime(0.001, now + 0.012);
            tickGain.gain.linearRampToValueAtTime(0.32, now + 0.014);
            tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);

            tick.connect(hp);
            hp.connect(tickGain);
            tickGain.connect(master);
            tick.start(now + 0.012);
            tick.stop(now + 0.032);
        }
    }

    function playSound(kind) {
        const nowMs = performance.now();
        if (nowMs - lastSoundTime < 35) return;
        lastSoundTime = nowMs;

        try {
            const ctx = getAudioContext();
            if (!ctx) return;
            const isPower = kind === 'power';
            if (ctx.state === 'suspended') {
                ctx.resume().then(() => scheduleSwitchSound(ctx, isPower)).catch(() => {});
            } else {
                scheduleSwitchSound(ctx, isPower);
            }
        } catch {
            // Ignore audio playback errors in restricted environments
        }
    }

    function runScanSweep() {
        if (!screen || reducedMotion.matches || !hasGsap()) return;
        window.gsap.killTweensOf(screen);
        window.gsap.fromTo(
            screen,
            { '--scan-y': '-120%', '--scan-o': 1 },
            {
                '--scan-y': '540%',
                '--scan-o': 0,
                duration: 0.42,
                ease: 'power1.inOut'
            }
        );
    }

    function animateKeyPress(btn) {
        if (reducedMotion.matches || !hasGsap()) return;
        const top = btn?.querySelector('.sk-key-top');
        if (!top) return;
        window.gsap.killTweensOf(top);
        window.gsap.fromTo(
            top,
            { y: 5 },
            { y: btn.classList.contains('is-active') ? 4 : 0, duration: 0.16, ease: 'back.out(2.2)', clearProps: 'transform' }
        );
    }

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
            if (hasGsap()) {
                const items = Array.from(screenList.children);
                window.gsap.killTweensOf([screenBody, screenHead, items]);
                window.gsap.fromTo(
                    screenHead,
                    { opacity: 0.25, y: 2 },
                    { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out', clearProps: 'transform,opacity' }
                );
                window.gsap.fromTo(
                    items,
                    { opacity: 0, y: 4 },
                    {
                        opacity: 1,
                        y: 0,
                        duration: 0.22,
                        stagger: 0.025,
                        ease: 'power2.out',
                        clearProps: 'transform,opacity'
                    }
                );
                runScanSweep();
            } else {
                screenBody.classList.remove('is-swap');
                void screenBody.offsetWidth;
                screenBody.classList.add('is-swap');
            }
        }
    }

    function selectKey(keyId) {
        if (!categories[keyId]) return;
        const changed = activeKey !== keyId;
        activeKey = keyId;
        booted = true;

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
        const prev = powered;
        powered = Boolean(nextState);
        booted = true;
        crt.classList.toggle('is-off', !powered);
        powerBtn.setAttribute('aria-pressed', String(powered));
        powerBtn.setAttribute('aria-label', powered ? 'Turn monitor off' : 'Turn monitor on');
        screenBody.setAttribute('aria-hidden', String(!powered));

        if (prev === powered || reducedMotion.matches || !hasGsap()) {
            if (hasGsap()) {
                window.gsap.set(screenBody, { clearProps: 'transform,opacity' });
            }
            return;
        }

        window.gsap.killTweensOf(screenBody);
        if (!powered) {
            // Classic CRT horizontal-line collapse
            window.gsap.timeline()
                .to(screenBody, {
                    scaleY: 0.025,
                    scaleX: 1.04,
                    opacity: 0.95,
                    duration: 0.14,
                    ease: 'power2.in',
                    transformOrigin: '50% 50%'
                })
                .to(screenBody, {
                    scaleX: 0,
                    opacity: 0,
                    duration: 0.14,
                    ease: 'power3.in'
                });
        } else {
            // Classic CRT warm-up
            window.gsap.fromTo(
                screenBody,
                { scaleX: 0.25, scaleY: 0.03, opacity: 0, transformOrigin: '50% 50%' },
                {
                    scaleX: 1,
                    scaleY: 1,
                    opacity: 1,
                    duration: 0.34,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    onComplete: runScanSweep
                }
            );
        }
    }

    root.__skPrepBoot = () => {
        if (booted || reducedMotion.matches || !hasGsap()) return;
        window.gsap.set(screenBody, {
            scaleX: 0.35,
            scaleY: 0.025,
            opacity: 0,
            transformOrigin: '50% 50%'
        });
    };

    root.__skBoot = () => {
        if (booted || !powered) return;
        booted = true;
        if (reducedMotion.matches || !hasGsap()) {
            if (hasGsap()) window.gsap.set(screenBody, { clearProps: 'transform,opacity' });
            return;
        }
        window.gsap.killTweensOf(screenBody);
        window.gsap.timeline()
            .to(screenBody, {
                scaleX: 1,
                opacity: 0.85,
                duration: 0.16,
                ease: 'power2.out'
            })
            .to(screenBody, {
                scaleY: 1,
                opacity: 1,
                duration: 0.28,
                ease: 'power3.out',
                clearProps: 'transform,opacity'
            })
            .call(runScanSweep, null, '-=0.1');
    };

    keys.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            playSound('key');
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

    powerBtn.addEventListener('click', () => {
        playSound('power');
        setPower(!powered);
    });

    renderCategory(activeKey, false);
})();
