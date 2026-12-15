(() => {
    'use strict';

    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (edge0, edge1, x) => {
        const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    };

    // =========================================================
    // 1. HEADER & MOBILE NAV
    // =========================================================
    const header = document.getElementById('siteHeader');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));

    mobileMenuBtn?.addEventListener('click', () => {
        const isOpen = mobileNav.classList.toggle('is-open');
        mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
        link.addEventListener('click', () => {
            mobileNav.classList.remove('is-open');
            mobileMenuBtn.setAttribute('aria-expanded', 'false');
        });
    });

    // =========================================================
    // 2. HERO & ESTATE SCROLL CHOREOGRAPHY
    // =========================================================
    const heroTrack = document.getElementById('home');
    const heroEstateImg = document.getElementById('heroEstateImg');
    const heroEmblem = document.getElementById('heroEmblem');
    const heroTerracottaLayer = document.getElementById('heroTerracottaLayer');
    const dripPath = document.getElementById('dripPath');
    const displayLeft = document.getElementById('displayLeft');
    const displayRight = document.getElementById('displayRight');
    const heroBrassCenter = document.getElementById('heroBrassCenter');

    const estateTrack = document.getElementById('estate');
    const estatePortal = document.getElementById('estatePortal');
    const estateMainImg = document.getElementById('estateMainImg');
    const estateInsetCard = document.getElementById('estateInsetCard');
    const estateBeats = Array.from(document.querySelectorAll('.estate-beat'));

    function getTrackProgress(el) {
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        const scrollable = el.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return 0;
        return clamp(-rect.top / scrollable, 0, 1);
    }

    function updateHero(p) {
        // Estate zoom & fade out
        const estateZoom = lerp(1.06, 1.2, smoothstep(0, 0.55, p));
        if (heroEstateImg) {
            heroEstateImg.style.transform = `scale(${estateZoom.toFixed(4)})`;
        }
        if (heroEmblem) {
            const emblemFade = 1 - smoothstep(0.05, 0.35, p);
            heroEmblem.style.opacity = emblemFade.toFixed(3);
            heroEmblem.style.transform = `translateY(${lerp(0, -48, smoothstep(0, 0.35, p)).toFixed(1)}px)`;
        }

        // Terracotta curtain wipe with dynamic coffee drip waves
        const wipe = smoothstep(0.14, 0.62, p);
        if (heroTerracottaLayer) {
            heroTerracottaLayer.style.transform = `translateY(${((1 - wipe) * 100).toFixed(2)}%)`;
        }

        if (dripPath) {
            // Stretch drips during transition, then gently retract
            const dripStretch = Math.sin(wipe * Math.PI) * 110;
            const d1 = 240 + dripStretch;
            const d2 = 275 + dripStretch * 1.15;
            const d3 = 230 + dripStretch * 0.9;
            const d4 = 285 + dripStretch * 1.2;
            const d5 = 245 + dripStretch;
            dripPath.setAttribute(
                'd',
                `M0,0 L1440,0 L1440,70 C1380,105 1350,${d1} 1310,${d1} C1270,${d1} 1255,95 1190,95 C1125,95 1110,${d2} 1060,${d2} C1010,${d2} 990,85 920,85 C850,85 835,${d3} 785,${d3} C735,${d3} 715,75 645,75 C575,75 565,${d4} 510,${d4} C455,${d4} 430,90 360,90 C290,90 275,${d5} 225,${d5} C175,${d5} 150,80 85,80 C35,80 15,155 0,130 Z`
            );
        }

        // Split display typography settles around brass cup
        const studioIn = smoothstep(0.45, 0.88, p);
        if (displayLeft && displayRight && heroBrassCenter) {
            displayLeft.style.transform = `translateX(${lerp(-40, 0, studioIn).toFixed(1)}px)`;
            displayLeft.style.opacity = studioIn.toFixed(3);
            displayRight.style.transform = `translateX(${lerp(40, 0, studioIn).toFixed(1)}px)`;
            displayRight.style.opacity = studioIn.toFixed(3);
            heroBrassCenter.style.transform = `scale(${lerp(0.84, 1, studioIn).toFixed(3)})`;
        }
    }

    function updateEstate(p) {
        // Expand portal from circle(22%) -> circle(85%)
        const radius = lerp(22, 85, smoothstep(0.05, 0.58, p));
        if (estatePortal) {
            estatePortal.style.clipPath = `circle(${radius.toFixed(1)}% at 50% 50%)`;
        }
        if (estateMainImg) {
            estateMainImg.style.transform = `scale(${lerp(1.14, 1.0, smoothstep(0, 0.85, p)).toFixed(4)})`;
        }

        const beatIdx = p < 0.48 ? 0 : 1;
        estateBeats.forEach((beat, idx) => {
            beat.classList.toggle('is-active', idx === beatIdx);
        });

        if (estateInsetCard) {
            const cardIn = smoothstep(0.42, 0.72, p);
            estateInsetCard.style.opacity = cardIn.toFixed(3);
            estateInsetCard.style.transform = `translate(-50%, ${lerp(-35, -50, cardIn).toFixed(1)}%) scale(${lerp(0.88, 1, cardIn).toFixed(3)})`;
        }
    }

    // =========================================================
    // 3. FLOATING COFFEE BEANS PARALLAX ("THE PACK")
    // =========================================================
    const packStage = document.getElementById('packStage');
    const beansOrbit = document.getElementById('beansOrbit');
    const pouchPedestal = document.getElementById('pouchPedestal');

    const beanConfigs = [
        { x: -310, y: -135, size: 58, rot: -28, depth: 1.15, blur: true },
        { x: -235, y: -35,  size: 46, rot: 35,  depth: 0.9,  blur: false },
        { x: -340, y: 85,   size: 62, rot: 72,  depth: 1.25, blur: true },
        { x: -190, y: 125,  size: 44, rot: -54, depth: 0.85, blur: false },
        { x: -265, y: 185,  size: 52, rot: 14,  depth: 1.0,  blur: false },
        { x: -135, y: -165, size: 40, rot: 48,  depth: 0.75, blur: true },
        { x: 145,  y: -155, size: 42, rot: -40, depth: 0.8,  blur: true },
        { x: 255,  y: -115, size: 56, rot: 24,  depth: 1.1,  blur: false },
        { x: 335,  y: -25,  size: 64, rot: -65, depth: 1.3,  blur: true },
        { x: 215,  y: 55,   size: 48, rot: 44,  depth: 0.95, blur: false },
        { x: 310,  y: 130,  size: 54, rot: -15, depth: 1.15, blur: false },
        { x: 185,  y: 165,  size: 44, rot: 82,  depth: 0.85, blur: true },
        { x: -95,  y: 175,  size: 38, rot: -82, depth: 0.75, blur: false },
        { x: 95,   y: -185, size: 36, rot: 18,  depth: 0.7,  blur: false }
    ];

    function createBeanSVG(uid) {
        return `
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
            <defs>
                <radialGradient id="beanGrad${uid}" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#8b4d2b"/>
                    <stop offset="55%" stop-color="#4e2714"/>
                    <stop offset="100%" stop-color="#241007"/>
                </radialGradient>
            </defs>
            <ellipse cx="50" cy="50" rx="34" ry="44" fill="url(#beanGrad${uid})"/>
            <path d="M51,10 C42,30 60,52 49,90" fill="none" stroke="#180904" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M48,14 C39,32 56,52 46,87" fill="none" stroke="#a6643d" stroke-width="1.4" stroke-opacity="0.45" stroke-linecap="round"/>
        </svg>`;
    }

    const beanElements = [];
    if (beansOrbit) {
        beanConfigs.forEach((cfg, idx) => {
            const el = document.createElement('div');
            el.className = `floating-bean${cfg.blur ? ' is-blur' : ''}`;
            el.style.setProperty('--size', `${cfg.size}px`);
            el.innerHTML = createBeanSVG(idx);
            beansOrbit.appendChild(el);
            beanElements.push({ el, cfg });
        });
    }

    function updatePackParallax() {
        if (!packStage) return;
        const rect = packStage.getBoundingClientRect();
        const vh = window.innerHeight;
        // -1 (below viewport) to +1 (above viewport), 0 at center
        const centerOffset = clamp((vh * 0.5 - (rect.top + rect.height * 0.5)) / vh, -1, 1);
        const spread = 1 + Math.abs(centerOffset) * 0.24;
        const narrowFactor = window.innerWidth < 720 ? 0.52 : 1;

        beanElements.forEach(({ el, cfg }) => {
            const tx = cfg.x * narrowFactor * spread;
            const ty = cfg.y * narrowFactor * spread + centerOffset * -75 * cfg.depth;
            const rot = cfg.rot + centerOffset * 48 * cfg.depth;
            el.style.transform = `translate(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px)) rotate(${rot.toFixed(1)}deg)`;
        });

        if (pouchPedestal) {
            pouchPedestal.style.transform = `translateY(${(centerOffset * -16).toFixed(1)}px)`;
        }
    }

    // =========================================================
    // 4. INTERACTIVE BRASS POURING SIMULATOR (CANVAS + SLIDER)
    // =========================================================
    const ritualTrack = document.getElementById('ritual');
    const ritualRange = document.getElementById('ritualRange');
    const sliderFill = document.getElementById('sliderFill');
    const ritualPct = document.getElementById('ritualPct');
    const ritualAutoPlayBtn = document.getElementById('ritualAutoPlay');
    const playIconPath = document.getElementById('playIconPath');
    const stepPills = Array.from(document.querySelectorAll('.step-pill'));
    const ritualChapters = Array.from(document.querySelectorAll('.ritual-chapter'));
    const pourCanvas = document.getElementById('pourCanvas');
    const canvasCaption = document.getElementById('canvasCaption');
    const ctx = pourCanvas ? pourCanvas.getContext('2d') : null;

    let manualOverride = false;
    let manualTimestamp = 0;
    let autoPlaying = false;
    let ritualProgress = 0; // 0..1
    let targetRitualProgress = 0;
    let timeCounter = 0;

    // Bubble particles for froth crown
    const frothBubbles = Array.from({ length: 28 }, (_, i) => ({
        angle: (i / 28) * Math.PI * 2,
        radRatio: 0.15 + ((i * 37) % 75) / 100,
        size: 2.2 + ((i * 19) % 5),
        phase: i * 0.7
    }));

    // Steam wisps
    const steamParticles = Array.from({ length: 10 }, (_, i) => ({
        xOffset: (i - 4.5) * 14,
        speed: 0.4 + (i % 4) * 0.15,
        phase: i * 0.9
    }));

    function setActiveRitualStep(p) {
        let step = 0;
        if (p >= 0.75) step = 3;
        else if (p >= 0.48) step = 2;
        else if (p >= 0.22) step = 1;

        ritualChapters.forEach((ch, idx) => ch.classList.toggle('is-active', idx === step));
        stepPills.forEach((pill, idx) => pill.classList.toggle('is-active', idx === step));

        if (canvasCaption) {
            const labels = [
                'Stage 01 · Nested in brushed brass',
                'Stage 02 · Slow elevation & tilt',
                'Stage 03 · The unbroken metre pour',
                'Stage 04 · Hazelnut froth settles'
            ];
            canvasCaption.textContent = labels[step];
        }
    }

    function syncRitualUI(p) {
        const pct = Math.round(p * 100);
        if (ritualRange && document.activeElement !== ritualRange) {
            ritualRange.value = (p * 100).toFixed(1);
        }
        if (sliderFill) sliderFill.style.width = `${(p * 100).toFixed(1)}%`;
        if (ritualPct) ritualPct.textContent = `${pct}%`;
        setActiveRitualStep(p);
    }

    ritualRange?.addEventListener('input', (e) => {
        manualOverride = true;
        manualTimestamp = performance.now();
        autoPlaying = false;
        updatePlayIcon();
        targetRitualProgress = clamp(parseFloat(e.target.value) / 100, 0, 1);
    });

    stepPills.forEach((pill) => {
        pill.addEventListener('click', () => {
            manualOverride = true;
            manualTimestamp = performance.now();
            autoPlaying = false;
            updatePlayIcon();
            targetRitualProgress = parseFloat(pill.dataset.target || '0');
        });
    });

    function updatePlayIcon() {
        if (!playIconPath) return;
        playIconPath.setAttribute(
            'd',
            autoPlaying ? 'M3 2.2h3v9.6H3zM8 2.2h3v9.6H8z' : 'M3 2.2v9.6l8-4.8z'
        );
    }

    ritualAutoPlayBtn?.addEventListener('click', () => {
        ensureSoundActiveOnGesture();
        autoPlaying = !autoPlaying;
        manualOverride = autoPlaying;
        if (autoPlaying && targetRitualProgress >= 0.96) {
            targetRitualProgress = 0;
            ritualProgress = 0;
        }
        updatePlayIcon();
    });

    // Helper: draw polished brushed brass gradient
    function makeBrassGradient(x0, y0, x1, y1) {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0.0, '#7b5218');
        g.addColorStop(0.18, '#c89340');
        g.addColorStop(0.36, '#f6dfa6');
        g.addColorStop(0.52, '#d59d46');
        g.addColorStop(0.76, '#8b5d1e');
        g.addColorStop(1.0, '#bd893b');
        return g;
    }

    function drawBrassDabara(cx, cy, liquidLevel, frothAmount, pourHitX, pourActive, t) {
        const topRx = 148;
        const topRy = 34;
        const botRx = 112;
        const botRy = 26;
        const height = 108;

        // Soft table shadow
        ctx.save();
        const shadowGrad = ctx.createRadialGradient(cx, cy + height + 10, 20, cx, cy + height + 10, 180);
        shadowGrad.addColorStop(0, 'rgba(18, 6, 2, 0.55)');
        shadowGrad.addColorStop(1, 'rgba(18, 6, 2, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy + height + 10, 180, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer Dabara body
        ctx.fillStyle = makeBrassGradient(cx - topRx, cy, cx + topRx, cy);
        ctx.beginPath();
        ctx.moveTo(cx - topRx + 10, cy + 4);
        ctx.quadraticCurveTo(cx - topRx + 14, cy + height * 0.72, cx - botRx, cy + height - 4);
        ctx.ellipse(cx, cy + height - 4, botRx, botRy, 0, Math.PI, 0, true);
        ctx.quadraticCurveTo(cx + topRx - 14, cy + height * 0.72, cx + topRx - 10, cy + 4);
        ctx.closePath();
        ctx.fill();

        // Subtle metallic specular sheen band
        ctx.fillStyle = 'rgba(255, 245, 212, 0.16)';
        ctx.beginPath();
        ctx.ellipse(cx - 46, cy + height * 0.54, 22, 42, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Flared Dabara rim
        const rimGrad = makeBrassGradient(cx - topRx - 18, cy, cx + topRx + 18, cy);
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, topRx + 18, topRy + 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Inner dabara cavity
        const innerGrad = ctx.createLinearGradient(cx, cy - topRy, cx, cy + topRy + 24);
        innerGrad.addColorStop(0, '#4f2f0d');
        innerGrad.addColorStop(0.55, '#8c5e22');
        innerGrad.addColorStop(1, '#3b2108');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2, topRx - 4, topRy - 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Coffee surface rising inside dabara
        if (liquidLevel > 0.02) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, cy + 3, topRx - 7, topRy - 4, 0, 0, Math.PI * 2);
            ctx.clip();

            const surfaceY = lerp(cy + 26, cy + 2, liquidLevel);
            const liqRx = lerp(topRx * 0.76, topRx - 7, liquidLevel);
            const liqRy = lerp(topRy * 0.65, topRy - 4, liquidLevel);

            const coffeeGrad = ctx.createRadialGradient(cx, surfaceY, 10, cx, surfaceY, liqRx);
            coffeeGrad.addColorStop(0, lerpColor('#6f2e10', '#d69755', frothAmount));
            coffeeGrad.addColorStop(0.65, lerpColor('#4c1d09', '#b87638', frothAmount));
            coffeeGrad.addColorStop(1, '#3b1607');

            ctx.fillStyle = coffeeGrad;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, liqRx, liqRy, 0, 0, Math.PI * 2);
            ctx.fill();

            // Ripples when stream hits
            if (pourActive) {
                for (let r = 0; r < 3; r++) {
                    const wave = ((t * 1.6 + r * 0.33) % 1);
                    ctx.strokeStyle = `rgba(255, 228, 181, ${(1 - wave) * 0.45})`;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.ellipse(pourHitX, surfaceY, 10 + wave * 64, 3 + wave * 15, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }

            // Froth bubbles crown
            if (frothAmount > 0.1) {
                frothBubbles.forEach((b) => {
                    const bx = cx + Math.cos(b.angle + t * 0.12) * (liqRx * 0.85 * b.radRatio);
                    const by = surfaceY + Math.sin(b.angle + t * 0.12) * (liqRy * 0.78 * b.radRatio);
                    const alpha = frothAmount * (0.35 + 0.35 * Math.sin(t * 2 + b.phase));
                    ctx.fillStyle = `rgba(255, 236, 204, ${alpha.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(bx, by, b.size * (0.6 + 0.4 * frothAmount), 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            ctx.restore();
        }

        // Front lip highlight
        ctx.strokeStyle = 'rgba(255, 244, 214, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, topRx + 17, topRy + 5, 0, 0.08, Math.PI - 0.08);
        ctx.stroke();

        ctx.restore();
    }

    function drawBrassTumbler(tx, ty, tiltRad, coffeeInTumbler) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(tiltRad);

        const topRx = 82;
        const topRy = 18;
        const botRx = 62;
        const botRy = 15;
        const h = 152;

        // Tumbler body
        ctx.fillStyle = makeBrassGradient(-topRx, 0, topRx, 0);
        ctx.beginPath();
        ctx.moveTo(-topRx + 4, 4);
        ctx.lineTo(-botRx, h);
        ctx.ellipse(0, h, botRx, botRy, 0, Math.PI, 0, true);
        ctx.lineTo(topRx - 4, 4);
        ctx.closePath();
        ctx.fill();

        // Highlight strip
        ctx.fillStyle = 'rgba(255, 247, 224, 0.24)';
        ctx.beginPath();
        ctx.moveTo(-28, 8);
        ctx.lineTo(-22, h);
        ctx.lineTo(-4, h + 2);
        ctx.lineTo(-6, 8);
        ctx.closePath();
        ctx.fill();

        // Rim
        ctx.fillStyle = makeBrassGradient(-topRx - 10, 0, topRx + 10, 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, topRx + 10, topRy + 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tumbler interior & coffee level
        ctx.fillStyle = '#3d2208';
        ctx.beginPath();
        ctx.ellipse(0, 2, topRx - 4, topRy - 2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (coffeeInTumbler > 0.05) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 2, topRx - 5, topRy - 2, 0, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = '#a8652d';
            ctx.beginPath();
            ctx.ellipse(-12 * Math.sin(tiltRad), 4, topRx - 8, topRy - 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Front lip shine
        ctx.strokeStyle = 'rgba(255, 245, 218, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, topRx + 9, topRy + 3, 0, 0.1, Math.PI - 0.1);
        ctx.stroke();

        ctx.restore();

        // Return world coordinates of pouring lip (left side of tumbler rim)
        const lipLocalX = -topRx - 4;
        const lipLocalY = 2;
        return {
            x: tx + lipLocalX * Math.cos(tiltRad) - lipLocalY * Math.sin(tiltRad),
            y: ty + lipLocalX * Math.sin(tiltRad) + lipLocalY * Math.cos(tiltRad)
        };
    }

    function lerpColor(hexA, hexB, t) {
        const a = parseInt(hexA.slice(1), 16);
        const b = parseInt(hexB.slice(1), 16);
        const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
        const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
        const bl = Math.round(lerp(a & 255, b & 255, t));
        return `rgb(${r}, ${g}, ${bl})`;
    }

    function renderPourScene(p, t) {
        if (!ctx || !pourCanvas) return;
        const w = pourCanvas.width;
        const h = pourCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const dabaraX = w * 0.48;
        const dabaraY = h * 0.72;

        // Tumbler trajectory across 4 stages
        const lift = smoothstep(0.04, 0.32, p);
        const tiltStage = smoothstep(0.24, 0.65, p);
        const settleBack = smoothstep(0.78, 0.98, p);

        const tumblerX = lerp(dabaraX, dabaraX + 145, lift) - settleBack * 25;
        const tumblerY = lerp(dabaraY - 120, 175, lift) + settleBack * 72;
        const tiltDeg = lerp(0, -56, tiltStage) + settleBack * 38;
        const tiltRad = (tiltDeg * Math.PI) / 180;

        // Liquid levels
        const pourProgress = smoothstep(0.32, 0.80, p);
        const dabaraLiquid = lerp(0.18, 0.96, pourProgress);
        const tumblerCoffee = lerp(0.95, 0.22, pourProgress);
        const frothAmount = smoothstep(0.62, 0.96, p);
        const isPouring = p > 0.30 && p < 0.80;

        // Draw dabara back + body first when tumbler is lifted
        const pourHitX = dabaraX - 8;
        const pourHitY = dabaraY + 6;

        // Ambient warm glow behind brass
        const aura = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 320);
        aura.addColorStop(0, 'rgba(255, 212, 138, 0.16)');
        aura.addColorStop(1, 'rgba(255, 212, 138, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, h);

        drawBrassDabara(dabaraX, dabaraY, dabaraLiquid, frothAmount, pourHitX, isPouring, t);

        // Draw tumbler
        const lipPos = drawBrassTumbler(tumblerX, tumblerY, tiltRad, tumblerCoffee);

        // Draw unbroken parabolic coffee ribbon stream!
        if (isPouring) {
            const streamStrength = Math.sin(smoothstep(0.30, 0.80, p) * Math.PI);
            const streamWidth = 6 + streamStrength * 8;

            ctx.save();
            const streamGrad = ctx.createLinearGradient(lipPos.x, lipPos.y, pourHitX, pourHitY);
            streamGrad.addColorStop(0, '#5a2209');
            streamGrad.addColorStop(0.45, '#9d4c1c');
            streamGrad.addColorStop(0.85, '#c67d3c');
            streamGrad.addColorStop(1, '#f0c482');

            ctx.strokeStyle = streamGrad;
            ctx.lineWidth = streamWidth;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(lipPos.x + 2, lipPos.y + 2);
            const ctrlX = lerp(lipPos.x, pourHitX, 0.48) - 24;
            const ctrlY = lerp(lipPos.y, pourHitY, 0.32);
            ctx.quadraticCurveTo(ctrlX, ctrlY, pourHitX, pourHitY);
            ctx.stroke();

            // Inner bright specular core in stream
            ctx.strokeStyle = `rgba(255, 224, 174, ${(0.45 * streamStrength).toFixed(2)})`;
            ctx.lineWidth = streamWidth * 0.28;
            ctx.beginPath();
            ctx.moveTo(lipPos.x + 1, lipPos.y + 4);
            ctx.quadraticCurveTo(ctrlX + 2, ctrlY, pourHitX + 1, pourHitY);
            ctx.stroke();

            // Micro splash droplets near impact
            for (let d = 0; d < 6; d++) {
                const dp = ((t * 2.8 + d * 0.17) % 1);
                const sx = pourHitX + Math.sin(d * 2.1) * dp * 38;
                const sy = pourHitY - Math.sin(dp * Math.PI) * 28;
                ctx.fillStyle = `rgba(243, 198, 133, ${(1 - dp) * 0.7})`;
                ctx.beginPath();
                ctx.arc(sx, sy, 2.5 * (1 - dp * 0.5), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Rising gentle steam curls above dabara & tumbler
        ctx.save();
        steamParticles.forEach((sp) => {
            const prog = (t * sp.speed + sp.phase) % 1;
            const sx = dabaraX + sp.xOffset + Math.sin(prog * 5 + sp.phase) * 14;
            const sy = dabaraY - 22 - prog * 150;
            const alpha = Math.sin(prog * Math.PI) * 0.14;
            ctx.fillStyle = `rgba(255, 245, 232, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 10 + prog * 18, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    // =========================================================
    // 5. MAIN ANIMATION LOOP
    // =========================================================
    let lastTime = performance.now();

    function tick(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        timeCounter += dt;

        // Header scroll state & adaptive transparent light/dark contrast
        if (header) {
            header.classList.toggle('is-scrolled', window.scrollY > 40);
            const lightIds = ['pack', 'menu', 'testimonials'];
            const probeY = 34;
            const onLight = lightIds.some((id) => {
                const el = document.getElementById(id);
                if (!el) return false;
                const r = el.getBoundingClientRect();
                return r.top <= probeY && r.bottom > probeY;
            });
            header.classList.toggle('is-light-nav', onLight);
        }

        // Hero & Estate tracks
        updateHero(getTrackProgress(heroTrack));
        updateEstate(getTrackProgress(estateTrack));
        updatePackParallax();

        // Ritual progress
        const scrollRitual = getTrackProgress(ritualTrack);
        if (autoPlaying) {
            targetRitualProgress += dt * 0.14;
            if (targetRitualProgress >= 1) {
                targetRitualProgress = 1;
                autoPlaying = false;
                updatePlayIcon();
            }
        } else if (!manualOverride) {
            targetRitualProgress = scrollRitual;
        }

        // Reset manual override smoothly when user scrolls inside ritual
        const scrollDelta = Math.abs(window.scrollY - lastScrollY);
        if (manualOverride && !autoPlaying && ritualTrack && (now - manualTimestamp > 900) && scrollDelta > 2) {
            const r = ritualTrack.getBoundingClientRect();
            if (r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4) {
                manualOverride = false;
            }
        }

        // Anatomy Pour + Split on Scroll
        if (typeof updateAnatomyScroll === 'function') {
            updateAnatomyScroll(scrollDelta, now);
        }
        if (typeof updateMorphScroll === 'function') {
            updateMorphScroll(scrollDelta, now);
        }
        lastScrollY = window.scrollY;

        ritualProgress = lerp(ritualProgress, targetRitualProgress, 0.14);
        syncRitualUI(ritualProgress);
        renderPourScene(ritualProgress, timeCounter);

        if (typeof renderAnatomyScene === 'function') {
            renderAnatomyScene(timeCounter, dt);
        }
        if (typeof renderMorphScene === 'function') {
            renderMorphScene(timeCounter);
        }
        if (typeof updateRealisticPourAudio === 'function') {
            updateRealisticPourAudio(dt);
        }

        requestAnimationFrame(tick);
    }

    let lastScrollY = window.scrollY;
    requestAnimationFrame(tick);

    // Highlight active section in transparent navbar
    const sections = ['home', 'ritual', 'pack', 'estate', 'menu', 'anatomy', 'contact']
        .map((id) => document.getElementById(id))
        .filter(Boolean);

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    navLinks.forEach((link) => {
                        link.classList.toggle('is-active', link.dataset.section === entry.target.id);
                    });
                }
            });
        },
        { threshold: 0.25 }
    );
    sections.forEach((sec) => observer.observe(sec));

    // =========================================================
    // 6. REALISTIC COFFEE POURING ASMR AUDIO (WEB AUDIO API)
    // =========================================================
    const soundToggle = document.getElementById('soundToggle');
    let audioCtx = null;
    let streamGain = null;
    let streamFilter = null;
    let frothGain = null;
    let soundOn = false;
    let userMuted = false;
    let bubbleTimer = 0;

    function initAudioEngine() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;

        if (!audioCtx) {
            audioCtx = new AudioContextClass();

            // Pink-ish noise buffer for realistic pouring liquid texture
            const bufferSize = audioCtx.sampleRate * 3;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
                b6 = white * 0.115926;
            }

            const streamSrc = audioCtx.createBufferSource();
            streamSrc.buffer = buffer;
            streamSrc.loop = true;

            streamFilter = audioCtx.createBiquadFilter();
            streamFilter.type = 'bandpass';
            streamFilter.frequency.value = 540;
            streamFilter.Q.value = 1.6;

            streamGain = audioCtx.createGain();
            streamGain.gain.value = 0;

            streamSrc.connect(streamFilter);
            streamFilter.connect(streamGain);
            streamGain.connect(audioCtx.destination);
            streamSrc.start();

            // Subtle high-frequency froth/crema fizz layer
            const frothSrc = audioCtx.createBufferSource();
            frothSrc.buffer = buffer;
            frothSrc.loop = true;
            const frothFilter = audioCtx.createBiquadFilter();
            frothFilter.type = 'highpass';
            frothFilter.frequency.value = 2600;
            frothGain = audioCtx.createGain();
            frothGain.gain.value = 0;

            frothSrc.connect(frothFilter);
            frothFilter.connect(frothGain);
            frothGain.connect(audioCtx.destination);
            frothSrc.start();
        } else if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return true;
    }

    function playBubblePop(isIceClink) {
        if (!audioCtx || !soundOn || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        if (isIceClink) {
            osc.type = 'sine';
            const base = 2300 + Math.random() * 1400;
            osc.frequency.setValueAtTime(base, now);
            osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.09);
            g.gain.setValueAtTime(0.018, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            osc.connect(g);
            g.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.12);
        } else {
            osc.type = 'sine';
            const f = 680 + Math.random() * 1200;
            osc.frequency.setValueAtTime(f, now);
            osc.frequency.exponentialRampToValueAtTime(f * 1.65, now + 0.035);
            g.gain.setValueAtTime(0.014, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
            osc.connect(g);
            g.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.045);
        }
    }

    function ensureSoundActiveOnGesture() {
        if (userMuted || soundOn) return;
        if (initAudioEngine()) {
            soundOn = true;
            soundToggle?.classList.add('is-on');
            soundToggle?.setAttribute('aria-pressed', 'true');
        }
    }

    function updateRealisticPourAudio(dt) {
        if (!soundOn || !audioCtx || !streamGain || !streamFilter || !frothGain) return;

        // Detect live pouring intensity across Ritual, Anatomy, and Morph stages
        const ritualPour = ritualProgress > 0.28 && ritualProgress < 0.82
            ? Math.sin(smoothstep(0.28, 0.82, ritualProgress) * Math.PI)
            : 0;
        const morphInView = takeawayMorphEl
            ? (() => {
                const r = takeawayMorphEl.getBoundingClientRect();
                return r.top < window.innerHeight * 0.85 && r.bottom > window.innerHeight * 0.15;
            })()
            : false;
        const morphPour = (morphInView || morphAutoPlaying) && currentMorph < 0.92 ? 0.65 : 0;
        const pourIntensity = Math.max(ritualPour, anatomyPourActive, morphPour);

        // Ambient gentle cafe simmer even when idle (very low), swells on active pour
        const targetVol = 0.025 + pourIntensity * 0.22;
        const fillPitch = lerp(420, 1060, Math.max(ritualProgress, currentFill, currentMorph));
        streamGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.08);
        streamFilter.frequency.setTargetAtTime(fillPitch, audioCtx.currentTime, 0.09);
        frothGain.gain.setTargetAtTime(pourIntensity * 0.045, audioCtx.currentTime, 0.08);

        if (pourIntensity > 0.12) {
            bubbleTimer -= dt;
            if (bubbleTimer <= 0) {
                const icy = (activeBrewKey === 'cold' && anatomyPourActive > 0.1) || (morphPour > 0.1 && currentMorph < 0.45);
                playBubblePop(icy && Math.random() < 0.38);
                bubbleTimer = 0.05 + Math.random() * 0.11;
            }
        }
    }

    function toggleSound() {
        if (!soundOn) {
            if (!initAudioEngine()) return;
            soundOn = true;
            userMuted = false;
        } else {
            if (streamGain && frothGain && audioCtx) {
                streamGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.12);
                frothGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.12);
            }
            soundOn = false;
            userMuted = true;
        }
        soundToggle?.classList.toggle('is-on', soundOn);
        soundToggle?.setAttribute('aria-pressed', String(soundOn));
    }

    soundToggle?.addEventListener('click', toggleSound);

    // =========================================================
    // 7. WEIGHT SELECTION, MENU FILTERS & ORDER TRAY DRAWER
    // =========================================================
    const weightPills = Array.from(document.querySelectorAll('.weight-pill'));
    const buyPackBtn = document.getElementById('buyPackBtn');
    let selectedPack = { weight: '250g', price: 11.0 };

    weightPills.forEach((pill) => {
        pill.addEventListener('click', () => {
            weightPills.forEach((p) => p.classList.remove('is-active'));
            pill.classList.add('is-active');
            selectedPack = {
                weight: pill.dataset.weight || '250g',
                price: parseFloat(pill.dataset.price || '11')
            };
        });
    });

    // Order Tray State
    const trayDrawer = document.getElementById('trayDrawer');
    const trayBackdrop = document.getElementById('trayBackdrop');
    const openTrayBtn = document.getElementById('openTrayBtn');
    const closeTrayBtn = document.getElementById('closeTrayBtn');
    const trayItemsEl = document.getElementById('trayItems');
    const trayCountEl = document.getElementById('trayCount');
    const traySubtotalEl = document.getElementById('traySubtotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const trayStatus = document.getElementById('trayStatus');

    const tray = new Map();

    function openTray() {
        if (!trayDrawer) return;
        trayDrawer.hidden = false;
        trayDrawer.setAttribute('aria-hidden', 'false');
    }

    function closeTray() {
        if (!trayDrawer) return;
        trayDrawer.hidden = true;
        trayDrawer.setAttribute('aria-hidden', 'true');
    }

    openTrayBtn?.addEventListener('click', openTray);
    closeTrayBtn?.addEventListener('click', closeTray);
    trayBackdrop?.addEventListener('click', closeTray);

    function renderTray() {
        let totalQty = 0;
        let subtotal = 0;
        tray.forEach((item) => {
            totalQty += item.qty;
            subtotal += item.qty * item.price;
        });

        if (trayCountEl) trayCountEl.textContent = String(totalQty);
        if (traySubtotalEl) traySubtotalEl.textContent = `$${subtotal.toFixed(2)}`;
        if (!trayItemsEl) return;

        if (tray.size === 0) {
            trayItemsEl.innerHTML = '<p class="tray-empty">Your tray is empty. Add a brass filter brew or roast pack to begin.</p>';
            return;
        }

        trayItemsEl.innerHTML = '';
        tray.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'tray-item';
            row.innerHTML = `
                <img src="${item.img}" alt="${item.name}">
                <div>
                    <h4>${item.name}</h4>
                    <span>$${(item.price * item.qty).toFixed(2)}</span>
                </div>
                <div class="qty-controls">
                    <button type="button" class="qty-btn" data-act="dec" aria-label="Decrease quantity">-</button>
                    <span>${item.qty}</span>
                    <button type="button" class="qty-btn" data-act="inc" aria-label="Increase quantity">+</button>
                </div>
            `;
            row.querySelector('[data-act="dec"]').addEventListener('click', () => {
                if (item.qty > 1) item.qty -= 1;
                else tray.delete(item.id);
                renderTray();
            });
            row.querySelector('[data-act="inc"]').addEventListener('click', () => {
                item.qty += 1;
                renderTray();
            });
            trayItemsEl.appendChild(row);
        });
    }

    function addToTray(item) {
        const existing = tray.get(item.id);
        if (existing) existing.qty += 1;
        else tray.set(item.id, { ...item, qty: 1 });
        if (trayStatus) trayStatus.textContent = '';
        renderTray();
    }

    buyPackBtn?.addEventListener('click', () => {
        addToTray({
            id: `pack-${selectedPack.weight}`,
            name: `Nithya's Filter Coffee (${selectedPack.weight})`,
            price: selectedPack.price,
            img: './assets/coffee-pouch.jpg'
        });
        openTray();
    });

    checkoutBtn?.addEventListener('click', () => {
        if (tray.size === 0) {
            if (trayStatus) trayStatus.textContent = 'Add at least one item before placing an order.';
            return;
        }
        tray.clear();
        renderTray();
        if (trayStatus) {
            trayStatus.textContent = 'Order received! Fresh decoction is brewing — thank you for choosing Nithya\'s.';
        }
    });

    // =========================================================
    // 8. BREW FILM MODAL & CONTACT FORM
    // =========================================================
    const reelModal = document.getElementById('reelModal');
    const reelVideo = document.getElementById('reelVideo');
    const openReelBtn = document.getElementById('openReelBtn');
    const closeReelBtn = document.getElementById('closeReelBtn');

    function closeReel() {
        if (!reelModal) return;
        reelModal.hidden = true;
        reelModal.setAttribute('aria-hidden', 'true');
        reelVideo?.pause();
    }

    openReelBtn?.addEventListener('click', () => {
        if (!reelModal) return;
        reelModal.hidden = false;
        reelModal.setAttribute('aria-hidden', 'false');
        if (reelVideo) {
            reelVideo.muted = false;
            reelVideo.play().catch(() => {});
        }
        ensureSoundActiveOnGesture();
    });

    closeReelBtn?.addEventListener('click', closeReel);
    reelModal?.addEventListener('click', (e) => {
        if (e.target === reelModal) closeReel();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeReel();
            closeTray();
        }
    });

    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    contactForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('cName')?.value.trim() || 'Friend';
        if (formStatus) {
            formStatus.textContent = `Thank you, ${name}! Your note has been sent to Nithya's CoffeeHub.`;
        }
        contactForm.reset();
    });

    // =========================================================
    // 9. INTERACTIVE BREW COMPONENT SPLITTER ("#anatomy")
    // =========================================================
    const brewData = {
        filter: {
            id: 'filter-coffee',
            name: 'South Indian Filter Coffee',
            shortName: 'Filter Coffee',
            origin: 'COORG 80:20 · BRASS DABARA',
            price: 11.0,
            img: './coffee5.png',
            vessel: 'brass',
            splashColor: 'rgba(247, 224, 186, 0.34)',
            layers: [
                {
                    name: 'Coorg Roast + Chicory Blend',
                    ratio: '18 g · 80:20',
                    color: '#2d160a',
                    topColor: '#4c2613',
                    height: 22,
                    desc: 'Shade-grown Western Ghats Arabica paired with 20% slow-roasted chicory for deep body.'
                },
                {
                    name: 'First-Press Brass Decoction',
                    ratio: '45 ml · 92°C',
                    color: '#4e1f0a',
                    topColor: '#753314',
                    height: 36,
                    desc: 'Slow 12-minute gravity drip yielding syrupy, aromatic coffee concentrate.'
                },
                {
                    name: 'Farm-Fresh Boiled Milk',
                    ratio: '115 ml · Rich',
                    color: '#e5bf8d',
                    topColor: '#f5d9b2',
                    height: 52,
                    desc: 'Full-cream milk brought to a rolling boil to lock in caramelized sweetness.'
                },
                {
                    name: 'Metre-Pour Hazelnut Froth',
                    ratio: '18 mm · Foam',
                    color: '#f5dcb6',
                    topColor: '#fff3e0',
                    height: 24,
                    desc: 'Aerated between tumbler and dabara for a silky golden crema crown.'
                }
            ]
        },
        espresso: {
            id: 'espresso',
            name: 'Single-Origin Espresso',
            shortName: 'Espresso',
            origin: '9-BAR EXTRACTION · BOLD',
            price: 4.0,
            img: './coffee1.jpg',
            vessel: 'glass',
            splashColor: 'rgba(207, 141, 70, 0.32)',
            layers: [
                {
                    name: 'Fine-Ground Dark Roast',
                    ratio: '18 g · Fine',
                    color: '#231006',
                    topColor: '#3f1e0d',
                    height: 22,
                    desc: 'Precision-tamped Coorg peaberry grounds calibrated for a 27-second pull.'
                },
                {
                    name: 'Espresso Heart & Body',
                    ratio: '24 ml · 9 Bar',
                    color: '#3e1708',
                    topColor: '#662910',
                    height: 40,
                    desc: 'Concentrated aromatic oils with dark cocoa, roasted walnut, and spice.'
                },
                {
                    name: 'Caramelized Sweet Core',
                    ratio: '8 ml · Balance',
                    color: '#864219',
                    topColor: '#ab5a27',
                    height: 24,
                    desc: 'Natural coffee sugars suspended in dense liquid emulsion.'
                },
                {
                    name: 'Golden Tiger-Stripe Crema',
                    ratio: '6 mm · Crema',
                    color: '#cf8d46',
                    topColor: '#ecc083',
                    height: 18,
                    desc: 'Velvety micro-foam cap that holds the volatile espresso aromatics.'
                }
            ]
        },
        latte: {
            id: 'latte',
            name: 'Velvet Café Latte',
            shortName: 'Latte',
            origin: 'ESPRESSO + SILKY MILK',
            price: 6.0,
            img: './coffee2.jpg',
            vessel: 'glass',
            splashColor: 'rgba(255, 245, 232, 0.38)',
            layers: [
                {
                    name: 'Double Espresso Foundation',
                    ratio: '60 ml · Bold',
                    color: '#431b0a',
                    topColor: '#6b2e13',
                    height: 30,
                    desc: 'A rich double shot anchoring the cup with toasted cocoa warmth.'
                },
                {
                    name: 'Espresso-Milk Fold',
                    ratio: '45 ml · Swirl',
                    color: '#b87a49',
                    topColor: '#d29564',
                    height: 34,
                    desc: 'Where steamed milk seamlessly integrates with sweet caramelized crema.'
                },
                {
                    name: 'Steamed Whole Milk',
                    ratio: '150 ml · 63°C',
                    color: '#efe0c8',
                    topColor: '#fbf2e4',
                    height: 52,
                    desc: 'Gently textured milk heated to peak natural lactose sweetness.'
                },
                {
                    name: 'Glossy Micro-Foam Crown',
                    ratio: '10 mm · Art',
                    color: '#fbf3e6',
                    topColor: '#ffffff',
                    height: 18,
                    desc: 'Pourable wet micro-foam finished with delicate rosetta latte art.'
                }
            ]
        },
        cappuccino: {
            id: 'cappuccino',
            name: 'Artisan Cappuccino',
            shortName: 'Cappuccino',
            origin: '1:1:1 CLASSIC RATIO',
            price: 7.4,
            img: './coffee3.jpg',
            vessel: 'glass',
            splashColor: 'rgba(255, 244, 228, 0.35)',
            layers: [
                {
                    name: 'Double Ristretto Shot',
                    ratio: '45 ml · 1/3',
                    color: '#3c1607',
                    topColor: '#642810',
                    height: 32,
                    desc: 'Short, concentrated extraction delivering punchy sweetness without bitterness.'
                },
                {
                    name: 'Velvet Steamed Milk',
                    ratio: '75 ml · 1/3',
                    color: '#e8cfa9',
                    topColor: '#f6e4c8',
                    height: 38,
                    desc: 'Warm creamy mid-layer bridging intense espresso and airy foam.'
                },
                {
                    name: 'Thick Cloud Milk Foam',
                    ratio: '35 mm · 1/3',
                    color: '#fdf5e9',
                    topColor: '#ffffff',
                    height: 40,
                    desc: 'Dense, pillowy dry foam dome that insulates heat in every sip.'
                },
                {
                    name: 'Dark Cacao Dusting',
                    ratio: 'Pinch · Finish',
                    color: '#6b361a',
                    topColor: '#8d4c29',
                    height: 14,
                    desc: 'Fine artisanal cocoa finish enhancing roasted dark-chocolate notes.'
                }
            ]
        },
        americano: {
            id: 'americano',
            name: 'Estate Americano',
            shortName: 'Americano',
            origin: 'HOT SPRING EXTRACTION',
            price: 4.5,
            img: './americano.jpg',
            vessel: 'glass',
            splashColor: 'rgba(182, 114, 58, 0.30)',
            layers: [
                {
                    name: 'Double Espresso Base',
                    ratio: '60 ml · Bold',
                    color: '#280e05',
                    topColor: '#4c1e0c',
                    height: 30,
                    desc: 'Two fresh Coorg espresso shots pulled directly over hot spring water.'
                },
                {
                    name: 'Pure Spring Water',
                    ratio: '140 ml · 90°C',
                    color: '#3c1808',
                    topColor: '#5e2910',
                    height: 54,
                    desc: 'Soft mineral-balanced water opening up bright citrus and roasted almond notes.'
                },
                {
                    name: 'Aromatic Oil Body',
                    ratio: '12 ml · Depth',
                    color: '#6e3214',
                    topColor: '#944a22',
                    height: 24,
                    desc: 'Smooth, clean body without milk that highlights single-origin terroir.'
                },
                {
                    name: 'Thin Golden Crema',
                    ratio: '4 mm · Satin',
                    color: '#bf7c3a',
                    topColor: '#e2ab6d',
                    height: 14,
                    desc: 'Delicate marbled crema ring floating cleanly across the dark surface.'
                }
            ]
        },
        cold: {
            id: 'cold-coffee',
            name: 'Chilled Cold Coffee',
            shortName: 'Cold Coffee',
            origin: 'SLOW STEEP · OVER CRYSTAL ICE',
            price: 6.5,
            img: './coldcoffee.jpg',
            vessel: 'iced',
            splashColor: 'rgba(232, 198, 152, 0.36)',
            layers: [
                {
                    name: 'Hand-Cut Crystal Ice',
                    ratio: '4 Cubes · -4°C',
                    color: '#cbdbe3',
                    topColor: '#f4fbff',
                    height: 30,
                    desc: 'Slow-melting crystal clear ice cubes chilling the brew without diluting flavor.'
                },
                {
                    name: '16-Hour Cold Decoction',
                    ratio: '75 ml · Intense',
                    color: '#321306',
                    topColor: '#57240d',
                    height: 40,
                    desc: 'Cold-steeped Coorg Arabica & chicory extract with zero harsh acidity.'
                },
                {
                    name: 'Chilled Velvet Cream',
                    ratio: '110 ml · Swirl',
                    color: '#dfc097',
                    topColor: '#f6dfc0',
                    height: 44,
                    desc: 'Silky cold cream cascading through dark espresso ribbons.'
                },
                {
                    name: 'Whipped Cold Foam',
                    ratio: '15 mm · Cloud',
                    color: '#f9ebd7',
                    topColor: '#ffffff',
                    height: 20,
                    desc: 'Aeration-whipped sweet cold foam capping the tall crystal glass.'
                }
            ]
        },
        matcha: {
            id: 'matcha',
            name: 'Ceremonial Matcha Latte',
            shortName: 'Matcha',
            origin: 'FIRST-HARVEST STONE GROUND',
            price: 7.0,
            img: './matcha.jpg',
            vessel: 'glass',
            splashColor: 'rgba(138, 189, 86, 0.36)',
            layers: [
                {
                    name: 'Warm Oat & Whole Milk',
                    ratio: '150 ml · 60°C',
                    color: '#ebe0cc',
                    topColor: '#fbf5ea',
                    height: 46,
                    desc: 'Creamy lightly steamed milk base balancing umami richness.'
                },
                {
                    name: 'Bamboo-Whisked Matcha',
                    ratio: '4 g · 75°C',
                    color: '#3f6c22',
                    topColor: '#5d9335',
                    height: 42,
                    desc: 'Vibrant emerald first-harvest Uji matcha whisked in a traditional chawan.'
                },
                {
                    name: 'Creamy Jade Fold',
                    ratio: '35 ml · Blend',
                    color: '#78ab4d',
                    topColor: '#98c96b',
                    height: 28,
                    desc: 'Sweet grassy emerald swirl marrying velvety milk with pure green tea.'
                },
                {
                    name: 'Emerald Micro-Foam',
                    ratio: '12 mm · Whisk',
                    color: '#9fd073',
                    topColor: '#c3ea9e',
                    height: 18,
                    desc: 'Fine bamboo-whisked jade micro-bubbles topped with delicate leaf art.'
                }
            ]
        }
    };

    const anatomyTrack = document.getElementById('anatomy');
    const anatomyScrollTag = document.getElementById('anatomyScrollTag');
    const anatomyCanvas = document.getElementById('anatomyCanvas');
    const aCtx = anatomyCanvas ? anatomyCanvas.getContext('2d') : null;
    const brewTabs = Array.from(document.querySelectorAll('.brew-tab'));
    const menuCardsClickable = Array.from(document.querySelectorAll('.menu-item[data-brew]'));
    const splitRange = document.getElementById('splitRange');
    const splitPct = document.getElementById('splitPct');
    const splitToggleBtn = document.getElementById('splitToggleBtn');
    const componentListEl = document.getElementById('componentList');
    const brewOriginTag = document.getElementById('brewOriginTag');
    const brewActiveTitle = document.getElementById('brewActiveTitle');
    const brewActivePrice = document.getElementById('brewActivePrice');
    const addBrewToTrayBtn = document.getElementById('addBrewToTrayBtn');

    let activeBrewKey = 'filter';
    let targetSplit = 0;
    let currentSplit = 0;
    let targetFill = 1;
    let currentFill = 1;
    let anatomyPourActive = 0;
    let anatomyManualOverride = false;
    let anatomyManualTime = 0;
    let anatomyIntroAnim = 0; // >0 plays Pour -> Split sequence when touching a brew
    let highlightedLayer = -1;

    function updateAnatomyScroll(scrollDelta, now) {
        if (!anatomyTrack) return;

        if (anatomyIntroAnim > 0) {
            // Live 1.8s Pour -> Split showcase when clicking/touching a drink!
            return;
        }

        const rect = anatomyTrack.getBoundingClientRect();
        const scrollable = anatomyTrack.offsetHeight - window.innerHeight;
        // Fallback for compact/mobile non-sticky mode
        if (scrollable <= 20) {
            if (!anatomyManualOverride) {
                targetFill = 1;
                targetSplit = 0.82;
                anatomyPourActive = 0;
                syncSplitUI(targetSplit);
            }
            return;
        }

        const p = clamp(-rect.top / scrollable, 0, 1);

        if (anatomyManualOverride && (now - anatomyManualTime > 1200) && scrollDelta > 2) {
            if (rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.4) {
                anatomyManualOverride = false;
            }
        }

        if (!anatomyManualOverride) {
            // 0..0.44 => Pouring stream fills cup layers; 0.44..0.92 => Layers split open
            targetFill = smoothstep(0.03, 0.44, p);
            anatomyPourActive = p > 0.03 && p < 0.44 ? Math.sin(smoothstep(0.03, 0.44, p) * Math.PI) : 0;
            targetSplit = smoothstep(0.44, 0.90, p);
            syncSplitUI(targetSplit);

            if (anatomyScrollTag) {
                if (p < 0.04) anatomyScrollTag.textContent = 'SCROLL TO POUR & SPLIT · LAYER BY LAYER';
                else if (p < 0.44) anatomyScrollTag.textContent = 'POURING INTO VESSEL · WATCH LAYERS BUILD';
                else anatomyScrollTag.textContent = 'SPLITTING COMPONENTS · LAYER BY LAYER';
            }
        }
    }

    const floatingBeans = [
        { angle: -2.4, rx: 210, ry: 130, size: 17, speed: 0.45 },
        { angle: -0.7, rx: 225, ry: 145, size: 15, speed: 0.35 },
        { angle: 0.5,  rx: 235, ry: 120, size: 19, speed: 0.5 },
        { angle: 2.3,  rx: 205, ry: 140, size: 14, speed: 0.4 },
        { angle: 3.1,  rx: 240, ry: 150, size: 16, speed: 0.32 }
    ];

    function syncSplitUI(val01) {
        const pct = Math.round(val01 * 100);
        if (splitRange && document.activeElement !== splitRange) {
            splitRange.value = String(pct);
        }
        if (splitPct) splitPct.textContent = `${pct}%`;
        if (splitToggleBtn) {
            splitToggleBtn.textContent = val01 > 0.35 ? 'Assemble Cup' : 'Split Components';
        }
    }

    function renderComponentCards() {
        const brew = brewData[activeBrewKey];
        if (!brew) return;

        if (brewOriginTag) brewOriginTag.textContent = brew.origin;
        if (brewActiveTitle) brewActiveTitle.textContent = brew.name;
        if (brewActivePrice) brewActivePrice.textContent = `$${brew.price.toFixed(2)}`;
        if (addBrewToTrayBtn) {
            addBrewToTrayBtn.textContent = `Add ${brew.shortName} to Tray`;
        }

        if (!componentListEl) return;
        componentListEl.innerHTML = '';

        // Display top-to-bottom visually matching the stacked/exploded layers
        [...brew.layers].reverse().forEach((layer, revIdx) => {
            const actualIdx = brew.layers.length - 1 - revIdx;
            const card = document.createElement('div');
            card.className = `component-card${highlightedLayer === actualIdx ? ' is-highlighted' : ''}`;
            card.style.animationDelay = `${revIdx * 85}ms`;
            card.innerHTML = `
                <div class="component-card-top">
                    <div class="component-name-wrap">
                        <span class="component-swatch" style="background:${layer.topColor}"></span>
                        <h4>${layer.name}</h4>
                    </div>
                    <span class="component-ratio">${layer.ratio}</span>
                </div>
                <p>${layer.desc}</p>
            `;
            card.addEventListener('mouseenter', () => {
                highlightedLayer = actualIdx;
                card.classList.add('is-highlighted');
            });
            card.addEventListener('mouseleave', () => {
                highlightedLayer = -1;
                card.classList.remove('is-highlighted');
            });
            card.addEventListener('click', () => {
                highlightedLayer = highlightedLayer === actualIdx ? -1 : actualIdx;
                if (targetSplit < 0.5) {
                    targetSplit = 0.85;
                    syncSplitUI(targetSplit);
                }
                renderComponentCards();
            });
            componentListEl.appendChild(card);
        });
    }

    function triggerBrewPourSplitAnim() {
        anatomyManualOverride = true;
        anatomyManualTime = performance.now();
        anatomyIntroAnim = 0.001;
        currentFill = 0.04;
        currentSplit = 0;
        targetFill = 0.04;
        targetSplit = 0;
        syncSplitUI(0);
    }

    function selectBrew(key, playAnim = false) {
        if (!brewData[key]) return;
        activeBrewKey = key;
        highlightedLayer = -1;
        brewTabs.forEach((tab) => {
            const active = tab.dataset.brew === key;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });
        renderComponentCards();
        if (playAnim) {
            triggerBrewPourSplitAnim();
        }
    }

    brewTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            ensureSoundActiveOnGesture();
            selectBrew(tab.dataset.brew, true);
        });
    });

    menuCardsClickable.forEach((card) => {
        card.addEventListener('click', () => {
            ensureSoundActiveOnGesture();
            const key = card.dataset.brew;
            selectBrew(key, true);
            document.getElementById('anatomy')?.scrollIntoView({ behavior: 'smooth' });
        });
    });

    splitRange?.addEventListener('input', (e) => {
        anatomyManualOverride = true;
        anatomyManualTime = performance.now();
        targetFill = 1;
        anatomyPourActive = 0;
        targetSplit = clamp(parseFloat(e.target.value) / 100, 0, 1);
        syncSplitUI(targetSplit);
    });

    splitToggleBtn?.addEventListener('click', () => {
        anatomyManualOverride = true;
        anatomyManualTime = performance.now();
        targetFill = 1;
        anatomyPourActive = 0;
        targetSplit = targetSplit > 0.35 ? 0 : 0.88;
        syncSplitUI(targetSplit);
    });

    addBrewToTrayBtn?.addEventListener('click', () => {
        const brew = brewData[activeBrewKey];
        if (!brew) return;
        addToTray({
            id: brew.id,
            name: brew.name,
            price: brew.price,
            img: brew.img
        });
        openTray();
    });

    function drawPodiumDisc(cx, cy, rx, ry, thickness) {
        const sideGrad = aCtx.createLinearGradient(cx - rx, cy, cx + rx, cy);
        sideGrad.addColorStop(0, '#745132');
        sideGrad.addColorStop(0.3, '#c89e71');
        sideGrad.addColorStop(0.55, '#ebd0ac');
        sideGrad.addColorStop(0.85, '#9d7047');
        sideGrad.addColorStop(1, '#68462a');

        aCtx.fillStyle = sideGrad;
        aCtx.beginPath();
        aCtx.moveTo(cx - rx, cy);
        aCtx.lineTo(cx - rx, cy + thickness);
        aCtx.ellipse(cx, cy + thickness, rx, ry, 0, Math.PI, 0, true);
        aCtx.lineTo(cx + rx, cy);
        aCtx.closePath();
        aCtx.fill();

        const topGrad = aCtx.createRadialGradient(cx - rx * 0.2, cy - ry * 0.2, 10, cx, cy, rx);
        topGrad.addColorStop(0, '#f4dfc1');
        topGrad.addColorStop(0.6, '#d3ab7e');
        topGrad.addColorStop(1, '#9f7349');

        aCtx.fillStyle = topGrad;
        aCtx.beginPath();
        aCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        aCtx.fill();
    }

    function drawCylinderLayer(cx, bottomY, rxBot, rxTop, h, color, topColor, isHighlighted) {
        const ryBot = rxBot * 0.24;
        const ryTop = rxTop * 0.24;
        const topY = bottomY - h;

        aCtx.save();
        if (isHighlighted) {
            aCtx.shadowColor = 'rgba(243, 215, 158, 0.85)';
            aCtx.shadowBlur = 24;
        } else {
            aCtx.shadowColor = 'rgba(10, 5, 2, 0.35)';
            aCtx.shadowBlur = 12;
        }

        const bodyGrad = aCtx.createLinearGradient(cx - rxTop, topY, cx + rxTop, topY);
        bodyGrad.addColorStop(0, color);
        bodyGrad.addColorStop(0.32, topColor);
        bodyGrad.addColorStop(0.75, color);
        bodyGrad.addColorStop(1, color);

        aCtx.fillStyle = bodyGrad;
        aCtx.beginPath();
        aCtx.moveTo(cx - rxTop, topY);
        aCtx.lineTo(cx - rxBot, bottomY);
        aCtx.ellipse(cx, bottomY, rxBot, ryBot, 0, Math.PI, 0, true);
        aCtx.lineTo(cx + rxTop, topY);
        aCtx.closePath();
        aCtx.fill();

        // Top ellipse surface
        aCtx.shadowBlur = 0;
        aCtx.fillStyle = topColor;
        aCtx.beginPath();
        aCtx.ellipse(cx, topY, rxTop, ryTop, 0, 0, Math.PI * 2);
        aCtx.fill();

        if (isHighlighted) {
            aCtx.strokeStyle = '#fff3d6';
            aCtx.lineWidth = 2.2;
            aCtx.stroke();
        } else {
            aCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            aCtx.lineWidth = 1;
            aCtx.stroke();
        }
        aCtx.restore();

        return topY;
    }

    function drawBeanOnCanvas(x, y, size, angle) {
        aCtx.save();
        aCtx.translate(x, y);
        aCtx.rotate(angle);
        const bg = aCtx.createRadialGradient(-size * 0.2, -size * 0.2, 2, 0, 0, size);
        bg.addColorStop(0, '#8e512d');
        bg.addColorStop(0.6, '#4f2713');
        bg.addColorStop(1, '#220e05');
        aCtx.fillStyle = bg;
        aCtx.beginPath();
        aCtx.ellipse(0, 0, size * 0.72, size, 0, 0, Math.PI * 2);
        aCtx.fill();

        aCtx.strokeStyle = '#140703';
        aCtx.lineWidth = 2;
        aCtx.beginPath();
        aCtx.moveTo(0, -size * 0.78);
        aCtx.quadraticCurveTo(size * 0.25, 0, 0, size * 0.78);
        aCtx.stroke();
        aCtx.restore();
    }

    function renderAnatomyScene(t, dt = 0.016) {
        if (!aCtx || !anatomyCanvas) return;

        if (anatomyIntroAnim > 0) {
            anatomyIntroAnim += dt * 0.58;
            if (anatomyIntroAnim >= 1) {
                anatomyIntroAnim = 0;
                targetFill = 1;
                targetSplit = 0.86;
                anatomyPourActive = 0;
                syncSplitUI(targetSplit);
                if (anatomyScrollTag) {
                    anatomyScrollTag.textContent = 'SPLITTING COMPONENTS · LAYER BY LAYER';
                }
            } else {
                const p = anatomyIntroAnim;
                targetFill = smoothstep(0.02, 0.48, p);
                anatomyPourActive = p < 0.48 ? Math.sin(smoothstep(0.02, 0.48, p) * Math.PI) : 0;
                targetSplit = smoothstep(0.46, 0.96, p) * 0.86;
                syncSplitUI(targetSplit);
                if (anatomyScrollTag) {
                    anatomyScrollTag.textContent = p < 0.48
                        ? 'POURING INTO VESSEL · WATCH LAYERS BUILD'
                        : 'SPLITTING COMPONENTS · LAYER BY LAYER';
                }
            }
        }

        currentSplit = lerp(currentSplit, targetSplit, 0.14);
        currentFill = lerp(currentFill, targetFill, 0.14);

        const brew = brewData[activeBrewKey];
        const w = anatomyCanvas.width;
        const h = anatomyCanvas.height;
        aCtx.clearRect(0, 0, w, h);

        const cx = w * 0.48;
        const baseCupY = h * 0.72;

        // 1. Sculpted Champagne-Gold 3D Podium Discs
        drawPodiumDisc(cx, baseCupY + 52, 225, 42, 24);
        drawPodiumDisc(cx, baseCupY + 28, 172, 32, 20);

        // 2. Dynamic Milk/Crema/Matcha Splash Swirl Arc Behind Cup
        aCtx.save();
        aCtx.strokeStyle = brew.splashColor;
        aCtx.lineWidth = 24 + currentSplit * 8 + anatomyPourActive * 6;
        aCtx.lineCap = 'round';
        aCtx.beginPath();
        aCtx.moveTo(cx - 160, baseCupY - 10);
        aCtx.bezierCurveTo(
            cx - 190,
            baseCupY - 190 - currentSplit * 40,
            cx + 185,
            baseCupY - 240 - currentSplit * 55,
            cx + 170,
            baseCupY - 40
        );
        aCtx.stroke();
        aCtx.restore();

        // 3. Orbiting 3D Roasted Coffee Beans (or Ice Crystals for Cold Coffee / Tea Leaves for Matcha)
        floatingBeans.forEach((b, idx) => {
            const ang = b.angle + t * b.speed * 0.45;
            const bx = cx + Math.cos(ang) * (b.rx + currentSplit * 28);
            const by = baseCupY - 135 - currentSplit * 45 + Math.sin(ang * 1.4 + idx) * (b.ry * 0.55);
            if (brew.vessel === 'iced' && idx % 2 === 0) {
                drawFloatingIceCube(aCtx, bx, by, b.size * 1.5, ang * 0.4);
            } else {
                drawBeanOnCanvas(bx, by, b.size, ang + idx);
            }
        });

        // 4. Translucent Vessel Outer Silhouette with Realistic Fresnel Glass Reflections
        const cupAlpha = lerp(0.88, 0.28, currentSplit);
        aCtx.save();
        aCtx.strokeStyle = brew.vessel === 'brass'
            ? `rgba(240, 205, 134, ${cupAlpha})`
            : `rgba(255, 248, 238, ${cupAlpha})`;
        aCtx.lineWidth = 2.8;
        aCtx.beginPath();
        aCtx.moveTo(cx - 108, baseCupY - 172);
        aCtx.lineTo(cx - 86, baseCupY);
        aCtx.ellipse(cx, baseCupY, 86, 20, 0, Math.PI, 0, true);
        aCtx.lineTo(cx + 108, baseCupY - 172);
        aCtx.stroke();
        aCtx.beginPath();
        aCtx.ellipse(cx, baseCupY - 172, 108, 25, 0, 0, Math.PI * 2);
        aCtx.stroke();

        // Vertical glass specular highlight streak
        aCtx.strokeStyle = `rgba(255, 255, 255, ${(cupAlpha * 0.35).toFixed(2)})`;
        aCtx.lineWidth = 4;
        aCtx.beginPath();
        aCtx.moveTo(cx - 94, baseCupY - 154);
        aCtx.lineTo(cx - 76, baseCupY - 18);
        aCtx.stroke();
        aCtx.restore();

        // 5. Exploded / Stacked Liquid & Ingredient Layers (Fill sequentially on Pour Scroll)
        let cursorY = baseCupY - 6;
        const gapPerLayer = currentSplit * 58;
        let topSurfaceY = baseCupY - 12;

        brew.layers.forEach((layer, idx) => {
            const layerStart = idx * 0.22;
            const layerFill = clamp((currentFill - layerStart) / 0.34, 0, 1);
            if (layerFill <= 0.02) return;

            const activeHeight = layer.height * layerFill;
            const progressRatio = idx / Math.max(1, brew.layers.length - 1);
            const rxBot = lerp(82, 98, progressRatio);
            const rxTop = lerp(87, 104, progressRatio);
            const floatBob = currentSplit * Math.sin(t * 2.1 + idx * 1.1) * 4;
            const layerBottom = cursorY - idx * gapPerLayer + floatBob;
            const isHi = highlightedLayer === idx;

            const topY = drawCylinderLayer(
                cx,
                layerBottom,
                rxBot,
                rxTop,
                activeHeight,
                layer.color,
                layer.topColor,
                isHi
            );
            topSurfaceY = topY;

            // Micro-foam texture dots on top crema/matcha layer
            if (idx === brew.layers.length - 1 && layerFill > 0.5) {
                aCtx.save();
                for (let f = 0; f < 14; f++) {
                    const fa = (f / 14) * Math.PI * 2 + t * 0.15;
                    const fr = (0.2 + ((f * 29) % 65) / 100) * rxTop * 0.8;
                    const fx = cx + Math.cos(fa) * fr;
                    const fy = topY + Math.sin(fa) * fr * 0.24;
                    aCtx.fillStyle = 'rgba(255, 250, 240, 0.38)';
                    aCtx.beginPath();
                    aCtx.arc(fx, fy, 1.8 + (f % 3), 0, Math.PI * 2);
                    aCtx.fill();
                }
                aCtx.restore();
            }

            // Leader callout pill when split or highlighted
            if (currentSplit > 0.28 || isHi) {
                const alpha = isHi ? 1 : smoothstep(0.28, 0.65, currentSplit) * 0.86;
                const side = idx % 2 === 0 ? 1 : -1;
                const lineStartX = cx + side * (rxTop + 6);
                const lineY = topY + activeHeight * 0.45;
                const lineEndX = cx + side * (rxTop + 54);

                aCtx.save();
                aCtx.globalAlpha = alpha;
                aCtx.strokeStyle = isHi ? '#f6dfa6' : 'rgba(240, 211, 153, 0.55)';
                aCtx.lineWidth = isHi ? 2 : 1.2;
                aCtx.setLineDash([4, 4]);
                aCtx.beginPath();
                aCtx.moveTo(lineStartX, lineY);
                aCtx.lineTo(lineEndX, lineY);
                aCtx.stroke();
                aCtx.setLineDash([]);

                aCtx.fillStyle = isHi ? '#f3d79e' : 'rgba(24, 14, 9, 0.84)';
                aCtx.font = '600 12px Inter, sans-serif';
                const labelText = layer.ratio;
                const tw = aCtx.measureText(labelText).width + 18;
                const boxX = side > 0 ? lineEndX : lineEndX - tw;
                aCtx.beginPath();
                aCtx.roundRect(boxX, lineY - 13, tw, 26, 13);
                aCtx.fill();
                aCtx.strokeStyle = 'rgba(240, 211, 153, 0.45)';
                aCtx.stroke();

                aCtx.fillStyle = isHi ? '#1a0e08' : '#f3d79e';
                aCtx.textAlign = 'center';
                aCtx.textBaseline = 'middle';
                aCtx.fillText(labelText, boxX + tw / 2, lineY);
                aCtx.restore();
            }

            cursorY -= activeHeight;
        });

        // 6. Realistic Tapered Pouring Stream (Phase 1 of Anatomy Pour Scroll / Touch)
        if (anatomyPourActive > 0.04) {
            const pourStartX = cx + 108;
            const pourStartY = 26;
            const pourHitX = cx + 4;
            const pourHitY = topSurfaceY;
            const wobble = Math.sin(t * 8) * 2.5;
            const topLayer = brew.layers[brew.layers.length - 1];

            aCtx.save();
            const streamGrad = aCtx.createLinearGradient(pourStartX, pourStartY, pourHitX, pourHitY);
            streamGrad.addColorStop(0, brew.layers[0].color);
            streamGrad.addColorStop(0.55, topLayer.color);
            streamGrad.addColorStop(1, topLayer.topColor);

            aCtx.strokeStyle = streamGrad;
            aCtx.lineWidth = 6 + anatomyPourActive * 9;
            aCtx.lineCap = 'round';
            aCtx.beginPath();
            aCtx.moveTo(pourStartX, pourStartY);
            aCtx.quadraticCurveTo(cx + 34 + wobble, lerp(pourStartY, pourHitY, 0.42), pourHitX, pourHitY);
            aCtx.stroke();

            // Specular highlight ribbon
            aCtx.strokeStyle = `rgba(255, 245, 224, ${(0.55 * anatomyPourActive).toFixed(2)})`;
            aCtx.lineWidth = 2.6;
            aCtx.beginPath();
            aCtx.moveTo(pourStartX - 2, pourStartY);
            aCtx.quadraticCurveTo(cx + 31 + wobble, lerp(pourStartY, pourHitY, 0.42), pourHitX - 1, pourHitY);
            aCtx.stroke();

            // Impact splash ripples & droplets inside the cup
            for (let r = 0; r < 3; r++) {
                const wave = (t * 2.3 + r * 0.33) % 1;
                aCtx.strokeStyle = `rgba(255, 236, 204, ${((1 - wave) * 0.6 * anatomyPourActive).toFixed(2)})`;
                aCtx.lineWidth = 1.6;
                aCtx.beginPath();
                aCtx.ellipse(pourHitX, pourHitY, 8 + wave * 44, 3 + wave * 11, 0, 0, Math.PI * 2);
                aCtx.stroke();
            }
            aCtx.restore();
        }
    }

    function drawFloatingIceCube(targetCtx, x, y, size, angle) {
        targetCtx.save();
        targetCtx.translate(x, y);
        targetCtx.rotate(angle);
        const half = size * 0.5;
        const g = targetCtx.createLinearGradient(-half, -half, half, half);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        g.addColorStop(0.5, 'rgba(216, 236, 244, 0.45)');
        g.addColorStop(1, 'rgba(182, 214, 228, 0.72)');
        targetCtx.fillStyle = g;
        targetCtx.beginPath();
        targetCtx.roundRect(-half, -half, size, size, size * 0.22);
        targetCtx.fill();
        targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        targetCtx.lineWidth = 1.5;
        targetCtx.stroke();
        // Internal diagonal crystal fracture
        targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        targetCtx.lineWidth = 1;
        targetCtx.beginPath();
        targetCtx.moveTo(-half * 0.5, -half * 0.2);
        targetCtx.lineTo(half * 0.4, half * 0.5);
        targetCtx.stroke();
        targetCtx.restore();
    }

    selectBrew('filter');
    syncSplitUI(targetSplit);

    // =========================================================
    // 10. TAKEAWAY POUR & MORPH (ICE -> CRYSTAL GLASS -> CUP)
    // =========================================================
    const takeawayMorphEl = document.getElementById('takeawayMorph');
    const morphCanvas = document.getElementById('morphCanvas');
    const mCtx = morphCanvas ? morphCanvas.getContext('2d') : null;
    const morphRange = document.getElementById('morphRange');
    const morphAutoBtn = document.getElementById('morphAutoBtn');
    const morphPlayIcon = document.getElementById('morphPlayIcon');
    const morphDots = Array.from(document.querySelectorAll('.morph-dot'));
    const morphStageBadge = document.getElementById('morphStageBadge');
    const takeawayOpts = Array.from(document.querySelectorAll('.takeaway-opt'));
    const shopTakeawayBtn = document.getElementById('shopTakeawayBtn');

    let targetMorph = 0.12;
    let currentMorph = 0.12;
    let morphManual = false;
    let morphManualTime = 0;
    let morphAutoPlaying = false;
    let selectedTakeaway = {
        id: 'iced-crystal',
        name: 'Iced Crystal Espresso',
        price: 6.5,
        img: './coldcoffee.jpg'
    };

    function syncMorphUI(val01) {
        if (morphRange && document.activeElement !== morphRange) {
            morphRange.value = (val01 * 100).toFixed(1);
        }
        let stage = 0;
        if (val01 >= 0.68) stage = 2;
        else if (val01 >= 0.36) stage = 1;

        morphDots.forEach((dot, idx) => dot.classList.toggle('is-active', idx === stage));
        if (morphStageBadge) {
            const labels = [
                '01 · ESPRESSO OVER CRYSTAL ICE',
                '02 · CRYSTAL GLASS EXTRACTION',
                '03 · SIGNATURE TAKEAWAY CUP'
            ];
            morphStageBadge.textContent = labels[stage];
        }
    }

    function updateMorphPlayIcon() {
        if (!morphPlayIcon) return;
        morphPlayIcon.setAttribute(
            'd',
            morphAutoPlaying ? 'M3 2.2h3v9.6H3zM8 2.2h3v9.6H8z' : 'M3 2.2v9.6l8-4.8z'
        );
    }

    function updateMorphScroll(scrollDelta, now) {
        if (!takeawayMorphEl) return;

        if (morphAutoPlaying) {
            targetMorph += 0.0045;
            if (targetMorph >= 1) {
                targetMorph = 1;
                morphAutoPlaying = false;
                updateMorphPlayIcon();
            }
            syncMorphUI(targetMorph);
            return;
        }

        if (morphManual && (now - morphManualTime > 950) && scrollDelta > 2) {
            const r = takeawayMorphEl.getBoundingClientRect();
            if (r.top < window.innerHeight * 0.85 && r.bottom > window.innerHeight * 0.15) {
                morphManual = false;
            }
        }

        if (!morphManual) {
            const rect = takeawayMorphEl.getBoundingClientRect();
            const vh = window.innerHeight;
            const p = clamp((vh * 0.82 - rect.top) / (vh * 0.68 + rect.height * 0.45), 0, 1);
            targetMorph = p;
            syncMorphUI(targetMorph);
        }
    }

    morphRange?.addEventListener('input', (e) => {
        morphManual = true;
        morphManualTime = performance.now();
        morphAutoPlaying = false;
        updateMorphPlayIcon();
        targetMorph = clamp(parseFloat(e.target.value) / 100, 0, 1);
        syncMorphUI(targetMorph);
    });

    morphDots.forEach((dot) => {
        dot.addEventListener('click', () => {
            morphManual = true;
            morphManualTime = performance.now();
            morphAutoPlaying = false;
            updateMorphPlayIcon();
            targetMorph = parseFloat(dot.dataset.target || '0');
            syncMorphUI(targetMorph);
        });
    });

    morphAutoBtn?.addEventListener('click', () => {
        ensureSoundActiveOnGesture();
        morphAutoPlaying = !morphAutoPlaying;
        morphManual = morphAutoPlaying;
        if (morphAutoPlaying && targetMorph >= 0.96) {
            targetMorph = 0;
            currentMorph = 0;
        }
        updateMorphPlayIcon();
    });

    takeawayOpts.forEach((opt) => {
        opt.addEventListener('click', () => {
            takeawayOpts.forEach((o) => o.classList.remove('is-active'));
            opt.classList.add('is-active');
            selectedTakeaway = {
                id: opt.dataset.id || 'iced-crystal',
                name: opt.dataset.name || 'Iced Crystal Espresso',
                price: parseFloat(opt.dataset.price || '6.5'),
                img: opt.dataset.img || './coldcoffee.jpg'
            };
            morphManual = true;
            morphManualTime = performance.now();
            morphAutoPlaying = false;
            updateMorphPlayIcon();
            targetMorph = parseFloat(opt.dataset.morph || '0.14');
            syncMorphUI(targetMorph);
        });
    });

    shopTakeawayBtn?.addEventListener('click', () => {
        addToTray(selectedTakeaway);
        openTray();
    });

    function renderMorphScene(t) {
        if (!mCtx || !morphCanvas) return;
        currentMorph = lerp(currentMorph, targetMorph, 0.12);

        const w = morphCanvas.width;
        const h = morphCanvas.height;
        mCtx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const baseY = h * 0.78;

        // Morph weights across 3 phases
        const toGlass = smoothstep(0.24, 0.52, currentMorph);
        const toCup = smoothstep(0.60, 0.86, currentMorph);

        // Soft studio contact shadow
        const shGrad = mCtx.createRadialGradient(cx, baseY + 12, 18, cx, baseY + 12, 195);
        shGrad.addColorStop(0, 'rgba(32, 18, 10, 0.28)');
        shGrad.addColorStop(1, 'rgba(32, 18, 10, 0)');
        mCtx.fillStyle = shGrad;
        mCtx.beginPath();
        mCtx.ellipse(cx, baseY + 12, 195, 28, 0, 0, Math.PI * 2);
        mCtx.fill();

        // Interpolated vessel geometry
        const botW = lerp(lerp(108, 102, toGlass), 86, toCup);
        const topW = lerp(lerp(110, 122, toGlass), 124, toCup);
        const vesselH = lerp(lerp(205, 224, toGlass), 255, toCup);
        const topY = baseY - vesselH;
        const cornerR = lerp(lerp(26, 20, toGlass), 8, toCup);

        // 1. CRYSTAL ICE CUBE / CRYSTAL GLASS BODY (fades as takeaway cup takes over)
        const crystalVis = 1 - toCup;
        if (crystalVis > 0.02) {
            mCtx.save();
            mCtx.globalAlpha = crystalVis;

            // Frosted crystal outer shape
            const iceGrad = mCtx.createLinearGradient(cx - topW, topY, cx + topW, baseY);
            iceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            iceGrad.addColorStop(0.45, 'rgba(235, 240, 244, 0.72)');
            iceGrad.addColorStop(1, 'rgba(210, 218, 224, 0.85)');

            mCtx.fillStyle = iceGrad;
            mCtx.beginPath();
            mCtx.moveTo(cx - topW + cornerR, topY);
            mCtx.lineTo(cx + topW - cornerR, topY);
            mCtx.quadraticCurveTo(cx + topW, topY, cx + topW, topY + cornerR);
            mCtx.lineTo(cx + botW, baseY - cornerR);
            mCtx.quadraticCurveTo(cx + botW, baseY, cx + botW - cornerR, baseY);
            mCtx.lineTo(cx - botW + cornerR, baseY);
            mCtx.quadraticCurveTo(cx - botW, baseY, cx - botW, baseY - cornerR);
            mCtx.lineTo(cx - topW, topY + cornerR);
            mCtx.quadraticCurveTo(cx - topW, topY, cx - topW + cornerR, topY);
            mCtx.closePath();
            mCtx.fill();

            // Espresso liquid filling inside crystal glass (grows during stage 1->2)
            const fillRatio = clamp(smoothstep(0.05, 0.62, currentMorph), 0.08, 0.86);
            mCtx.save();
            mCtx.clip();

            const liqTop = baseY - vesselH * fillRatio;
            const liqGrad = mCtx.createLinearGradient(cx, liqTop, cx, baseY);
            liqGrad.addColorStop(0, lerpColor('#6f2c0f', '#c97b3e', toGlass));
            liqGrad.addColorStop(0.45, '#4c1b07');
            liqGrad.addColorStop(1, '#230b03');
            mCtx.fillStyle = liqGrad;
            mCtx.fillRect(cx - topW - 10, liqTop, (topW + 10) * 2, vesselH * fillRatio + 10);

            // Crema surface band
            mCtx.fillStyle = 'rgba(232, 180, 122, 0.65)';
            mCtx.beginPath();
            mCtx.ellipse(cx, liqTop, topW * 0.94, 14, 0, 0, Math.PI * 2);
            mCtx.fill();

            // Crystal facet glint lines & realistic internal ice refractions
            mCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            mCtx.lineWidth = 3.2;
            mCtx.beginPath();
            mCtx.moveTo(cx - topW + 22, topY + 24);
            mCtx.lineTo(cx - botW + 24, baseY - 24);
            mCtx.stroke();

            mCtx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
            mCtx.lineWidth = 1.6;
            mCtx.beginPath();
            mCtx.moveTo(cx - topW * 0.35, topY + 38);
            mCtx.lineTo(cx + topW * 0.45, topY + vesselH * 0.52);
            mCtx.moveTo(cx + topW - 28, topY + 34);
            mCtx.lineTo(cx + botW - 30, baseY - 34);
            mCtx.stroke();
            mCtx.restore();

            // Crystal rim highlight
            mCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            mCtx.lineWidth = 2.4;
            mCtx.stroke();
            mCtx.restore();
        }

        // 2. MATTE CREAM & COPPER TAKEAWAY CUP (Stage 3)
        if (toCup > 0.02) {
            mCtx.save();
            mCtx.globalAlpha = toCup;

            // Tapered cup body
            const cupGrad = mCtx.createLinearGradient(cx - topW, topY, cx + topW, topY);
            cupGrad.addColorStop(0, '#ddd0c0');
            cupGrad.addColorStop(0.35, '#f6f0e8');
            cupGrad.addColorStop(0.75, '#e8dccd');
            cupGrad.addColorStop(1, '#c9b8a4');

            mCtx.fillStyle = cupGrad;
            mCtx.beginPath();
            mCtx.moveTo(cx - topW, topY + 24);
            mCtx.lineTo(cx - botW, baseY - 28);
            mCtx.ellipse(cx, baseY - 28, botW, 18, 0, Math.PI, 0, true);
            mCtx.lineTo(cx + topW, topY + 24);
            mCtx.closePath();
            mCtx.fill();

            // Copper-gold base sleeve band
            mCtx.save();
            mCtx.clip();
            const copGrad = mCtx.createLinearGradient(cx - botW, baseY, cx + botW, baseY);
            copGrad.addColorStop(0, '#8d4f28');
            copGrad.addColorStop(0.35, '#d59363');
            copGrad.addColorStop(0.75, '#b66e3f');
            copGrad.addColorStop(1, '#7a411d');
            mCtx.fillStyle = copGrad;
            mCtx.fillRect(cx - topW - 10, baseY - 64, (topW + 10) * 2, 75);

            // Subtle topographic contour rings across cream cup
            mCtx.strokeStyle = 'rgba(130, 96, 68, 0.24)';
            mCtx.lineWidth = 1.4;
            for (let c = 0; c < 5; c++) {
                mCtx.beginPath();
                mCtx.ellipse(cx - 25 + c * 14, topY + 120 + c * 8, 95 - c * 12, 48 - c * 6, -0.22, 0, Math.PI * 2);
                mCtx.stroke();
            }
            mCtx.restore();

            // Circular Coffee Bean Emblem on front of cup
            const sealY = topY + 132;
            mCtx.fillStyle = '#f5eee4';
            mCtx.beginPath();
            mCtx.arc(cx, sealY, 34, 0, Math.PI * 2);
            mCtx.fill();
            mCtx.strokeStyle = '#b47447';
            mCtx.lineWidth = 1.6;
            mCtx.stroke();
            drawBeanOnCanvasTo(mCtx, cx, sealY, 15, -0.25);

            // Matte Espresso-Black Takeaway Lid
            const lidY = topY + 22;
            const lidGrad = mCtx.createLinearGradient(cx - topW - 10, lidY, cx + topW + 10, lidY);
            lidGrad.addColorStop(0, '#18110e');
            lidGrad.addColorStop(0.35, '#3b2c25');
            lidGrad.addColorStop(0.75, '#241914');
            lidGrad.addColorStop(1, '#140e0b');

            mCtx.fillStyle = lidGrad;
            mCtx.beginPath();
            mCtx.roundRect(cx - topW - 8, lidY - 12, (topW + 8) * 2, 22, 10);
            mCtx.fill();

            mCtx.beginPath();
            mCtx.moveTo(cx - topW + 8, lidY - 12);
            mCtx.lineTo(cx - topW + 22, lidY - 34);
            mCtx.lineTo(cx + topW - 22, lidY - 34);
            mCtx.lineTo(cx + topW - 8, lidY - 12);
            mCtx.closePath();
            mCtx.fill();

            mCtx.restore();
        }

        // 3. TOP-DOWN GLOSSY ESPRESSO POUR STREAM & SPLASH CROWN
        const pourAlpha = currentMorph < 0.94 ? 1 : lerp(1, 0, (currentMorph - 0.94) / 0.06);
        if (pourAlpha > 0.02) {
            const impactY = lerp(topY + 6, topY - 12, toCup);
            mCtx.save();
            mCtx.globalAlpha = pourAlpha;

            const streamG = mCtx.createLinearGradient(cx, 0, cx, impactY);
            streamG.addColorStop(0, '#1c0902');
            streamG.addColorStop(0.55, '#4e1d08');
            streamG.addColorStop(1, '#8c421b');

            const wobble = Math.sin(t * 7) * 1.5;
            mCtx.fillStyle = streamG;
            mCtx.beginPath();
            mCtx.moveTo(cx - 11, 0);
            mCtx.quadraticCurveTo(cx - 7 + wobble, impactY * 0.5, cx - 5, impactY);
            mCtx.lineTo(cx + 5, impactY);
            mCtx.quadraticCurveTo(cx + 7 + wobble, impactY * 0.5, cx + 11, 0);
            mCtx.closePath();
            mCtx.fill();

            // Specular highlight down the liquid stream
            mCtx.strokeStyle = 'rgba(255, 226, 186, 0.52)';
            mCtx.lineWidth = 2;
            mCtx.beginPath();
            mCtx.moveTo(cx - 3, 4);
            mCtx.lineTo(cx - 1.5, impactY - 4);
            mCtx.stroke();

            // Espresso splash crown & flying droplets in Stage 1 (Ice)
            const splashAmp = 1 - toCup * 0.85;
            if (splashAmp > 0.08) {
                mCtx.fillStyle = '#4e1d08';
                for (let s = 0; s < 7; s++) {
                    const ang = -Math.PI + (s / 6) * Math.PI;
                    const dist = (18 + Math.abs(Math.sin(t * 5 + s)) * 26) * splashAmp;
                    const dx = cx + Math.cos(ang) * dist * 1.6;
                    const dy = impactY + Math.sin(ang) * dist * 0.85 - 6;
                    mCtx.beginPath();
                    mCtx.arc(dx, dy, 3.2 * splashAmp, 0, Math.PI * 2);
                    mCtx.fill();
                }
            }
            mCtx.restore();
        }
    }

    function drawBeanOnCanvasTo(targetCtx, x, y, size, angle) {
        targetCtx.save();
        targetCtx.translate(x, y);
        targetCtx.rotate(angle);
        targetCtx.fillStyle = '#4b2411';
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, size * 0.72, size, 0, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.strokeStyle = '#f5eee4';
        targetCtx.lineWidth = 2.2;
        targetCtx.beginPath();
        targetCtx.moveTo(0, -size * 0.75);
        targetCtx.quadraticCurveTo(size * 0.25, 0, 0, size * 0.75);
        targetCtx.stroke();
        targetCtx.restore();
    }

    syncMorphUI(targetMorph);
})();
