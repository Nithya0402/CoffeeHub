/* =========================================================
   KBS KOFI BARR — COFFEE OF THE TOWN
   Interaction layer · no dependencies
   ========================================================= */

(() => {
    'use strict';

    const doc = document;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const lerp = (start, end, amount) => start + (end - start) * amount;
    const smoothstep = (edge0, edge1, value) => {
        const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    };

    const hexToRgb = (hex) => {
        const value = hex.replace('#', '');
        const full = value.length === 3
            ? value.split('').map((char) => char + char).join('')
            : value;
        const number = parseInt(full, 16);
        return {
            r: (number >> 16) & 255,
            g: (number >> 8) & 255,
            b: number & 255
        };
    };

    const mixHex = (from, to, amount) => {
        const a = hexToRgb(from);
        const b = hexToRgb(to);
        const t = clamp(amount, 0, 1);
        const channel = (start, end) => {
            const value = Math.round(start + (end - start) * t);
            return value.toString(16).padStart(2, '0');
        };
        return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
    };

    /* ---------------------------------------------------------
       0b. Animated brass davara & tumbler (left ritual feature)
       --------------------------------------------------------- */
    (() => {
        const canvas = doc.getElementById('ritualBrassCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const palette = {
            light: '#d9b184',
            mid: '#743d1d',
            dark: '#371b0c',
            foam: '#fff0d9'
        };

        const frothBubbles = Array.from({ length: 30 }, (_, index) => ({
            angle: (index / 30) * Math.PI * 2,
            radius: 0.18 + ((index * 37) % 74) / 100,
            size: 0.55 + ((index * 13) % 6) * 0.14,
            phase: index * 0.81
        }));

        const steamWisps = Array.from({ length: 11 }, (_, index) => ({
            offset: (index - 5) * 0.055,
            speed: 0.24 + (index % 4) * 0.07,
            phase: index * 0.63
        }));

        let width = 0;
        let height = 0;
        let dpr = 1;
        let time = 0;
        let lastTimestamp = 0;
        let rafId = 0;
        let visible = true;

        const brassGradient = (x0, y0, x1, y1) => {
            const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
            gradient.addColorStop(0, '#6d4614');
            gradient.addColorStop(0.16, '#bd8a39');
            gradient.addColorStop(0.34, '#f7e2ab');
            gradient.addColorStop(0.5, '#d7a04a');
            gradient.addColorStop(0.72, '#8d5f1f');
            gradient.addColorStop(0.86, '#c08c3d');
            gradient.addColorStop(1, '#6f4715');
            return gradient;
        };

        const fit = () => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return false;

            const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
            const sameSize = Math.abs(rect.width - width) < 0.5 && Math.abs(rect.height - height) < 0.5;
            if (sameSize && nextDpr === dpr) return false;

            width = rect.width;
            height = rect.height;
            dpr = nextDpr;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return true;
        };

        const geometry = () => {
            const davaraX = width * 0.52;
            const davaraY = height * 0.72;
            const davaraRx = Math.min(width * 0.34, height * 0.26);
            const davaraRy = davaraRx * 0.22;
            const davaraH = davaraRx * 0.72;
            const surfaceRx = davaraRx * 0.915;
            const surfaceRy = davaraRy * 0.795;

            return {
                davaraX,
                davaraY,
                davaraRx,
                davaraRy,
                davaraH,
                surfaceY: davaraY + 2,
                surfaceRx,
                surfaceRy,
                tumblerX: width * 0.55,
                tumblerY: height * 0.335,
                tumblerRx: davaraRx * 0.43,
                tumblerRy: davaraRx * 0.103,
                tumblerH: davaraRx * 1.16
            };
        };

        const davaraPath = (g) => {
            const { davaraX: cx, davaraY: cy, davaraRx: rx, davaraH: h } = g;
            const botRx = rx * 0.76;
            const botRy = g.davaraRy * 0.78;

            ctx.beginPath();
            ctx.moveTo(cx - rx + rx * 0.07, cy + 4);
            ctx.quadraticCurveTo(cx - rx + rx * 0.1, cy + h * 0.7, cx - botRx, cy + h - 4);
            ctx.ellipse(cx, cy + h - 4, botRx, botRy, 0, Math.PI, 0, true);
            ctx.quadraticCurveTo(cx + rx - rx * 0.1, cy + h * 0.7, cx + rx - rx * 0.07, cy + 4);
            ctx.closePath();
        };

        const tumblerPath = (g) => {
            const { tumblerRx: rx, tumblerH: h } = g;
            const botRx = rx * 0.74;
            const botRy = rx * 0.19;

            ctx.beginPath();
            ctx.moveTo(-rx + rx * 0.08, 6);
            ctx.quadraticCurveTo(-rx + rx * 0.05, h * 0.62, -botRx, h);
            ctx.ellipse(0, h, botRx, botRy, 0, Math.PI, 0, true);
            ctx.quadraticCurveTo(rx - rx * 0.05, h * 0.62, rx - rx * 0.08, 6);
            ctx.closePath();
        };

        const drawAura = () => {
            const aura = ctx.createRadialGradient(
                width * 0.5, height * 0.54, 6,
                width * 0.5, height * 0.54, Math.max(width, height) * 0.72
            );
            aura.addColorStop(0, 'rgba(148, 92, 42, 0.34)');
            aura.addColorStop(0.55, 'rgba(82, 48, 24, 0.16)');
            aura.addColorStop(1, 'rgba(18, 13, 10, 0)');
            ctx.fillStyle = aura;
            ctx.fillRect(0, 0, width, height);
        };

        const drawDavara = (g, pour) => {
            const { davaraX: cx, davaraY: cy, davaraRx: rx, davaraRy: ry, davaraH: h, surfaceY, surfaceRx, surfaceRy } = g;

            // Counter shadow
            const shadow = ctx.createRadialGradient(cx, cy + h + ry * 0.7, 6, cx, cy + h + ry * 0.7, rx * 1.45);
            shadow.addColorStop(0, 'rgba(12, 4, 2, 0.5)');
            shadow.addColorStop(1, 'rgba(12, 4, 2, 0)');
            ctx.fillStyle = shadow;
            ctx.beginPath();
            ctx.ellipse(cx, cy + h + ry * 0.7, rx * 1.42, ry * 1.05, 0, 0, Math.PI * 2);
            ctx.fill();

            // Brass body
            ctx.fillStyle = brassGradient(cx - rx, cy, cx + rx, cy);
            davaraPath(g);
            ctx.fill();

            // Travelling specular sheen
            ctx.save();
            davaraPath(g);
            ctx.clip();
            const sweep = ((time * 0.14) % 1.6) - 0.3;
            const bandCenter = cx - rx + sweep * rx * 2;
            const sheen = ctx.createLinearGradient(bandCenter - rx * 0.36, 0, bandCenter + rx * 0.36, 0);
            sheen.addColorStop(0, 'rgba(255, 248, 221, 0)');
            sheen.addColorStop(0.5, 'rgba(255, 248, 221, 0.24)');
            sheen.addColorStop(1, 'rgba(255, 248, 221, 0)');
            ctx.fillStyle = sheen;
            ctx.fillRect(cx - rx, cy, rx * 2, h + ry * 2);

            ctx.fillStyle = 'rgba(255, 246, 214, 0.14)';
            ctx.beginPath();
            ctx.ellipse(cx - rx * 0.34, cy + h * 0.52, rx * 0.13, h * 0.36, -0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Dark inner wall under rim
            ctx.fillStyle = '#3d2109';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 2, rx + rx * 0.015, ry + ry * 0.06, 0, 0, Math.PI * 2);
            ctx.fill();

            // Flared rim
            ctx.fillStyle = brassGradient(cx - rx - rx * 0.11, cy, cx + rx + rx * 0.11, cy);
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx + rx * 0.095, ry + ry * 0.18, 0, 0, Math.PI * 2);
            ctx.fill();

            // Inner cavity
            const cavity = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry + ry * 0.6);
            cavity.addColorStop(0, '#4d2d0c');
            cavity.addColorStop(0.55, '#8a5c20');
            cavity.addColorStop(1, '#3a2008');
            ctx.fillStyle = cavity;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 3, rx - rx * 0.02, ry - ry * 0.03, 0, 0, Math.PI * 2);
            ctx.fill();

            // Coffee surface
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, surfaceRx, surfaceRy, 0, 0, Math.PI * 2);
            ctx.clip();

            const brewBase = mixHex(palette.mid, palette.dark, 0.34);
            const surface = ctx.createRadialGradient(
                cx - surfaceRx * 0.24, surfaceY - surfaceRy * 0.32, 2,
                cx, surfaceY, surfaceRx
            );
            surface.addColorStop(0, mixHex(brewBase, palette.light, 0.46));
            surface.addColorStop(0.5, brewBase);
            surface.addColorStop(1, mixHex(palette.dark, palette.mid, 0.2));
            ctx.fillStyle = surface;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, surfaceRx, surfaceRy, 0, 0, Math.PI * 2);
            ctx.fill();

            // Impact ripples
            for (let ring = 0; ring < 3; ring += 1) {
                const wave = ((time * 1.15 + ring * 0.34) % 1);
                ctx.strokeStyle = `rgba(255, 232, 190, ${((1 - wave) * 0.38 * pour).toFixed(3)})`;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.ellipse(cx, surfaceY, surfaceRx * (0.08 + wave * 0.62), surfaceRy * (0.12 + wave * 0.68), 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Froth crown
            frothBubbles.forEach((bubble) => {
                const angle = bubble.angle + time * 0.09;
                const bx = cx + Math.cos(angle) * surfaceRx * bubble.radius * 0.94;
                const by = surfaceY + Math.sin(angle) * surfaceRy * bubble.radius * 0.9;
                const alpha = 0.34 + 0.24 * Math.sin(time * 1.6 + bubble.phase);
                const size = Math.max(1.2, surfaceRx * 0.017 * bubble.size);
                ctx.fillStyle = `rgba(255, 240, 213, ${clamp(alpha, 0, 0.62).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(bx, by, size, 0, Math.PI * 2);
                ctx.fill();
            });

            ctx.fillStyle = 'rgba(255, 244, 222, 0.16)';
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, surfaceRx * 0.66, surfaceRy * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Front lip highlight
            ctx.strokeStyle = 'rgba(255, 245, 218, 0.72)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx + rx * 0.088, ry + ry * 0.15, 0, 0.09, Math.PI - 0.09);
            ctx.stroke();

            // Rim glints
            const glint = 0.5 + 0.5 * Math.sin(time * 2.2);
            ctx.fillStyle = `rgba(255, 249, 226, ${(0.2 + glint * 0.34).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(cx + rx * 0.5, cy - ry * 0.12, Math.max(1.4, rx * 0.014), 0, Math.PI * 2);
            ctx.fill();
        };

        const drawTumbler = (g) => {
            const { tumblerX, tumblerY, tumblerRx, tumblerRy, tumblerH } = g;
            const rotation = (128 + Math.sin(time * 0.7) * 2.2) * (Math.PI / 180);

            ctx.save();
            ctx.translate(tumblerX, tumblerY);
            ctx.rotate(rotation);

            // Body
            ctx.fillStyle = brassGradient(-tumblerRx, 0, tumblerRx, 0);
            tumblerPath(g);
            ctx.fill();

            // Sweeping sheen
            ctx.save();
            tumblerPath(g);
            ctx.clip();
            const sweep = ((time * 0.17 + 0.35) % 1.5) - 0.25;
            const bandCenter = -tumblerRx + sweep * tumblerRx * 2;
            const sheen = ctx.createLinearGradient(bandCenter - tumblerRx * 0.4, 0, bandCenter + tumblerRx * 0.4, 0);
            sheen.addColorStop(0, 'rgba(255, 248, 221, 0)');
            sheen.addColorStop(0.5, 'rgba(255, 248, 221, 0.26)');
            sheen.addColorStop(1, 'rgba(255, 248, 221, 0)');
            ctx.fillStyle = sheen;
            ctx.fillRect(-tumblerRx, 0, tumblerRx * 2, tumblerH);
            ctx.restore();

            // Base shading
            ctx.fillStyle = 'rgba(70, 40, 10, 0.24)';
            ctx.beginPath();
            ctx.ellipse(0, tumblerH, tumblerRx * 0.74, tumblerRx * 0.19, 0, 0, Math.PI, true);
            ctx.fill();

            // Turned brass ridges
            ctx.strokeStyle = 'rgba(92, 56, 16, 0.26)';
            ctx.lineWidth = 1.4;
            [0.24, 0.78].forEach((fraction) => {
                const y = tumblerH * fraction;
                const halfWidth = lerp(tumblerRx, tumblerRx * 0.74, fraction);
                ctx.beginPath();
                ctx.moveTo(-halfWidth, y);
                ctx.lineTo(halfWidth, y);
                ctx.stroke();
            });

            // Vertical highlight
            ctx.fillStyle = 'rgba(255, 247, 224, 0.22)';
            ctx.beginPath();
            ctx.moveTo(-tumblerRx * 0.38, 8);
            ctx.lineTo(-tumblerRx * 0.31, tumblerH - 1);
            ctx.lineTo(-tumblerRx * 0.04, tumblerH);
            ctx.lineTo(-tumblerRx * 0.08, 8);
            ctx.closePath();
            ctx.fill();

            // Rim
            ctx.fillStyle = brassGradient(-tumblerRx - tumblerRx * 0.16, 0, tumblerRx + tumblerRx * 0.16, 0);
            ctx.beginPath();
            ctx.ellipse(0, 0, tumblerRx + tumblerRx * 0.15, tumblerRy + tumblerRy * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();

            // Interior
            ctx.fillStyle = '#38200a';
            ctx.beginPath();
            ctx.ellipse(0, 1, tumblerRx - tumblerRx * 0.06, tumblerRy - tumblerRy * 0.05, 0, 0, Math.PI * 2);
            ctx.fill();

            // Coffee inside
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 1, tumblerRx * 0.9, tumblerRy * 0.84, 0, 0, Math.PI * 2);
            ctx.clip();
            const inner = ctx.createRadialGradient(-tumblerRx * 0.18, -tumblerRy * 0.2, 1, 0, 1, tumblerRx * 0.9);
            inner.addColorStop(0, mixHex(palette.mid, palette.light, 0.4));
            inner.addColorStop(0.6, palette.mid);
            inner.addColorStop(1, palette.dark);
            ctx.fillStyle = inner;
            ctx.fillRect(-tumblerRx, -tumblerRy, tumblerRx * 2, tumblerRy * 2);
            ctx.restore();

            // Lip shine
            ctx.strokeStyle = 'rgba(255, 246, 221, 0.78)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, tumblerRx + tumblerRx * 0.14, tumblerRy + tumblerRy * 0.2, 0, 0.1, Math.PI - 0.1);
            ctx.stroke();

            ctx.restore();

            // World-space lowest point of the pouring lip
            const a = tumblerRx * Math.sin(rotation);
            const b = tumblerRy * Math.cos(rotation);
            const phi = Math.atan2(b, a);
            const localX = tumblerRx * Math.cos(phi);
            const localY = tumblerRy * Math.sin(phi);

            return {
                x: tumblerX + localX * Math.cos(rotation) - localY * Math.sin(rotation),
                y: tumblerY + localX * Math.sin(rotation) + localY * Math.cos(rotation)
            };
        };

        const drawStream = (g, lip, pour) => {
            const hitX = g.davaraX + Math.sin(time * 1.7) * g.davaraRx * 0.012;
            const hitY = g.surfaceY - 2;
            const startX = lip.x + 2;
            const startY = lip.y + 2;
            const ctrlX = lerp(startX, hitX, 0.44) - g.davaraRx * 0.11;
            const ctrlY = lerp(startY, hitY, 0.27);
            const streamWidth = Math.max(3.2, g.davaraRx * (0.058 + pour * 0.035));

            ctx.save();

            // Soft froth halo
            ctx.strokeStyle = `rgba(238, 204, 156, ${(0.16 * pour).toFixed(3)})`;
            ctx.lineWidth = streamWidth * 1.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, hitX, hitY);
            ctx.stroke();

            // Amber ribbon
            const stream = ctx.createLinearGradient(startX, startY, hitX, hitY);
            stream.addColorStop(0, palette.dark);
            stream.addColorStop(0.4, palette.mid);
            stream.addColorStop(0.82, mixHex(palette.mid, palette.light, 0.6));
            stream.addColorStop(1, palette.light);
            ctx.strokeStyle = stream;
            ctx.lineWidth = streamWidth;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, hitX, hitY);
            ctx.stroke();

            // Specular core
            ctx.strokeStyle = `rgba(255, 228, 181, ${(0.5 * pour).toFixed(2)})`;
            ctx.lineWidth = streamWidth * 0.24;
            ctx.beginPath();
            ctx.moveTo(startX + 1, startY + 3);
            ctx.quadraticCurveTo(ctrlX + 2, ctrlY, hitX + 1, hitY);
            ctx.stroke();

            // Splash droplets
            for (let drop = 0; drop < 6; drop += 1) {
                const progress = ((time * 2.1 + drop * 0.17) % 1);
                const dropX = hitX + Math.sin(drop * 2.1) * progress * g.davaraRx * 0.22;
                const dropY = hitY - Math.sin(progress * Math.PI) * g.davaraRx * 0.16;
                ctx.fillStyle = `rgba(243, 198, 133, ${((1 - progress) * 0.62 * pour).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(dropX, dropY, Math.max(1.2, g.davaraRx * 0.014 * (1 - progress * 0.5)), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        };

        const drawSteam = (g) => {
            ctx.save();
            steamWisps.forEach((wisp) => {
                const progress = (time * wisp.speed + wisp.phase) % 1;
                const sx = g.davaraX + wisp.offset * g.davaraRx * 2.2 + Math.sin(progress * 4.6 + wisp.phase) * g.davaraRx * 0.09;
                const sy = g.surfaceY - g.davaraRy * 0.8 - progress * height * 0.3;
                const alpha = Math.sin(progress * Math.PI) * 0.1;
                ctx.fillStyle = `rgba(255, 246, 232, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(sx, sy, Math.max(2.4, g.davaraRx * (0.04 + progress * 0.075)), 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        };

        const render = (pour) => {
            if (!width || !height) return;
            ctx.clearRect(0, 0, width, height);
            drawAura();
            const g = geometry();
            drawDavara(g, pour);
            const lip = drawTumbler(g);
            drawStream(g, lip, pour);
            drawSteam(g);
        };

        const frame = (timestamp) => {
            const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.05) : 0.016;
            lastTimestamp = timestamp;
            time += dt;

            if (!width || !height) fit();
            render(0.8 + 0.2 * Math.sin(time * 1.15));

            rafId = window.requestAnimationFrame(frame);
        };

        const start = () => {
            if (reduceMotion || rafId || !visible) return;
            if (!width && !fit()) return;
            lastTimestamp = 0;
            rafId = window.requestAnimationFrame(frame);
        };

        const stop = () => {
            if (!rafId) return;
            window.cancelAnimationFrame(rafId);
            rafId = 0;
            lastTimestamp = 0;
        };

        const onResize = () => {
            if (fit() && reduceMotion) render(0.85);
        };

        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(onResize);
            resizeObserver.observe(canvas);
        } else {
            window.addEventListener('resize', onResize, { passive: true });
        }

        fit();
        render(0.85);

        if (!reduceMotion) {
            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        visible = entry.isIntersecting;
                        if (visible) {
                            fit();
                            start();
                        } else {
                            stop();
                        }
                    });
                }, { rootMargin: '160px 0px' });
                observer.observe(canvas);
            } else {
                start();
            }
        }
    })();

    /* ---------------------------------------------------------
       1. Sticky header + active section indicator
       --------------------------------------------------------- */
    const header = doc.getElementById('siteHeader');
    const navLinks = Array.from(doc.querySelectorAll('.primary-nav .nav-link'));
    const mobileLinks = Array.from(doc.querySelectorAll('.mobile-nav .mobile-link'));
    const allNavLinks = [...navLinks, ...mobileLinks];

    const updateHeader = () => {
        if (!header) return;
        header.classList.toggle('is-scrolled', window.scrollY > 20);
    };

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    const setActiveLink = (hash) => {
        allNavLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === hash;
            link.classList.toggle('is-active', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    };

    if ('IntersectionObserver' in window) {
        const navSections = navLinks
            .filter((link) => (link.getAttribute('href') || '').startsWith('#'))
            .map((link) => doc.querySelector(link.getAttribute('href')))
            .filter(Boolean);

        const sectionSpy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                setActiveLink(`#${entry.target.id}`);
            });
        }, {
            rootMargin: '-42% 0px -52% 0px',
            threshold: 0
        });

        navSections.forEach((section) => sectionSpy.observe(section));
    }

    /* ---------------------------------------------------------
       2. Mobile navigation
       --------------------------------------------------------- */
    const menuToggle = doc.getElementById('menuToggle');
    const mobileNav = doc.getElementById('mobileNav');

    const setMenu = (open) => {
        if (!menuToggle || !mobileNav) return;
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        mobileNav.classList.toggle('is-open', open);
    };

    if (menuToggle && mobileNav) {
        menuToggle.addEventListener('click', () => {
            setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
        });

        mobileLinks.forEach((link) => {
            link.addEventListener('click', () => setMenu(false));
        });

        doc.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') setMenu(false);
        });

        doc.addEventListener('click', (event) => {
            if (!mobileNav.classList.contains('is-open')) return;
            if (mobileNav.contains(event.target) || menuToggle.contains(event.target)) return;
            setMenu(false);
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 860) setMenu(false);
        }, { passive: true });
    }

    /* ---------------------------------------------------------
       3. Scroll reveals
       --------------------------------------------------------- */
    const revealElements = Array.from(doc.querySelectorAll('.reveal'));

    if (!('IntersectionObserver' in window) || reduceMotion) {
        revealElements.forEach((element) => element.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, {
            rootMargin: '0px 0px -8% 0px',
            threshold: 0.1
        });

        revealElements.forEach((element) => revealObserver.observe(element));
    }

    /* ---------------------------------------------------------
       4. Gentle image parallax
       --------------------------------------------------------- */
    const parallaxImages = Array.from(doc.querySelectorAll('[data-parallax]'));

    if (parallaxImages.length && !reduceMotion) {
        let parallaxFrame = null;

        const updateParallax = () => {
            const viewport = window.innerHeight;

            parallaxImages.forEach((image) => {
                const wrap = image.closest('[data-parallax-wrap]');
                if (!wrap) return;

                const rect = wrap.getBoundingClientRect();
                if (rect.bottom < -120 || rect.top > viewport + 120) return;

                const center = rect.top + rect.height / 2;
                const distance = (center - viewport / 2) / (viewport / 2 + rect.height / 2);
                const offset = Math.max(-26, Math.min(26, distance * -30));

                image.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(1.09)`;
            });

            parallaxFrame = null;
        };

        const requestParallax = () => {
            if (parallaxFrame !== null) return;
            parallaxFrame = window.requestAnimationFrame(updateParallax);
        };

        updateParallax();
        window.addEventListener('scroll', requestParallax, { passive: true });
        window.addEventListener('resize', requestParallax, { passive: true });
    }

    /* ---------------------------------------------------------
       5. Brew customizer
       --------------------------------------------------------- */
    const brewData = {
        filter: {
            title: 'Signature Filter',
            note: 'The 1974 original, served in brass',
            basePrice: 25,
            houseStrength: 3,
            frothIncluded: true,
            badge: 'COORG 80:20',
            fill: 74,
            foam: 13,
            tag: 'Signature filter · served in brass',
            photo: './coffee5.png',
            colors: ['#c1834d', '#743d1d', '#371b0c', '#d9b184']
        },
        mintTea: {
            title: 'Mint Tea',
            note: 'Steeped Assam leaf with fresh Pondy mint',
            basePrice: 25,
            houseStrength: 2,
            frothIncluded: true,
            badge: 'PONDY PUDINA',
            fill: 70,
            foam: 4,
            tag: 'MINT TEA · INFUSED IN GLASS',
            mintLeaves: true,
            photo: './assets/mint-chai.png',
            colors: ['#c98a2c', '#8a5410', '#6d4109', '#a8d5a2']
        },
        masalaMilk: {
            title: 'Masala Milk',
            note: 'Cardamom, saffron & roasted almond milk',
            basePrice: 30,
            houseStrength: 2,
            frothIncluded: true,
            badge: 'KESAR & ELAICHI',
            fill: 72,
            foam: 18,
            tag: 'MASALA MILK · SIMMERED WARM',
            photo: './assets/tea.png',
            colors: ['#ebd08a', '#d9a94e', '#c69236', '#f5ecd4']
        },
        blackCoffee: {
            title: 'Black Coffee',
            note: 'Straight Coorg Peaberry decoction, no milk',
            basePrice: 20,
            houseStrength: 3,
            frothIncluded: false,
            badge: 'SINGLE ESTATE',
            fill: 85,
            foam: 3,
            tag: 'BLACK COFFEE · 80:20 ROAST',
            photo: './assets/black-coffee.png',
            colors: ['#3b1e0e', '#241005', '#140803', '#e0b878']
        },
        horlicks: {
            title: 'Horlicks',
            note: 'Old-school South Indian café malted milk',
            basePrice: 35,
            houseStrength: 2,
            frothIncluded: true,
            badge: '1980s NOSTALGIA',
            fill: 78,
            foam: 20,
            tag: 'HORLICKS · WHIPPED MALT',
            photo: './assets/horlicks.png',
            colors: ['#e3cbb0', '#cfa67e', '#b58f63', '#f4e8d8']
        }
    };

    const brewState = {
        filter: { strength: 3, milk: 30, frothed: true },
        mintTea: { strength: 2, milk: 20, frothed: true },
        masalaMilk: { strength: 2, milk: 40, frothed: true },
        blackCoffee: { strength: 3, milk: 10, frothed: false },
        horlicks: { strength: 2, milk: 60, frothed: true }
    };

    const strengthNames = ['Light', 'Balanced', 'Full-Bodied', 'Rich & Bold'];

    const stage = doc.getElementById('cupStage');
    const stagePhoto = doc.getElementById('stagePhoto');
    const selectors = Array.from(doc.querySelectorAll('.drink-selector'));
    const strengthRange = doc.getElementById('strengthRange');
    const milkRange = doc.getElementById('milkRange');
    const strengthOut = doc.getElementById('strengthOut');
    const milkOut = doc.getElementById('milkOut');
    const strengthLabel = doc.getElementById('strengthLabel');
    const rangeLabelMin = doc.getElementById('rangeLabelMin');
    const rangeLabelMax = doc.getElementById('rangeLabelMax');
    const milkLabel = doc.getElementById('milkLabel');
    const frothToggle = doc.getElementById('frothToggle');
    const frothState = doc.getElementById('frothState');
    const frothLabel = doc.getElementById('frothLabel');
    const brewReadout = doc.getElementById('brewReadout');
    const brewPrice = doc.getElementById('brewPrice');
    const brewNote = doc.getElementById('brewNote');
    const stageLabel = doc.getElementById('stageLabel');
    const roastPill = doc.getElementById('roastPill');
    const pourBtn = doc.getElementById('pourBtn');
    const pourBtnText = pourBtn ? pourBtn.querySelector('.pour-btn-text') : null;
    const pourStatus = doc.getElementById('pourStatus');

    let activeDrink = 'filter';
    let pourTimer = 0;
    let switchTimer = 0;
    let photoTimer = 0;

    const paintRange = (input) => {
        if (!input) return;
        const min = Number(input.min) || 0;
        const max = Number(input.max) || 100;
        const value = Number(input.value);
        const progress = max === min ? 0 : ((value - min) / (max - min)) * 100;
        input.style.setProperty('--range-progress', `${progress.toFixed(2)}%`);
    };

    const syncSelectorState = () => {
        selectors.forEach((button) => {
            const isActive = button.dataset.drink === activeDrink;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
            button.setAttribute('aria-controls', 'cupStage');
            button.tabIndex = isActive ? 0 : -1;
        });
    };

    const resetPourUi = () => {
        if (pourTimer) {
            window.clearTimeout(pourTimer);
            pourTimer = 0;
        }
        if (stage) stage.classList.remove('is-pouring');
        if (pourBtn) {
            pourBtn.disabled = false;
            pourBtn.classList.remove('is-pouring');
        }
        if (pourBtnText) pourBtnText.textContent = 'Pour & Serve';
    };

    const applyBrew = () => {
        if (!stage) return;

        const data = brewData[activeDrink];
        const state = brewState[activeDrink];
        if (!data || !state) return;

        stage.dataset.drink = activeDrink;
        stage.classList.toggle('is-frothed', state.frothed);
        stage.classList.toggle('is-pudina', Boolean(data.mintLeaves && state.frothed));

        stage.style.setProperty('--fill', `${data.fill}%`);
        stage.style.setProperty('--milk-layer', `${Math.max(2, Math.round(state.milk * 0.34))}%`);
        stage.style.setProperty('--foam-size', `${state.frothed ? data.foam : 2}px`);
        stage.style.setProperty('--shade', (0.015 + (4 - state.strength) * 0.045).toFixed(3));
        stage.style.setProperty('--brew-a', data.colors[0]);
        stage.style.setProperty('--brew-b', data.colors[1]);
        stage.style.setProperty('--brew-c', data.colors[2]);
        stage.style.setProperty('--foam-color', data.colors[3]);

        // Crossfade the real drink photo in the preview corner.
        if (stagePhoto && data.photo && stagePhoto.getAttribute('src') !== data.photo) {
            if (photoTimer) window.clearTimeout(photoTimer);
            if (reduceMotion) {
                stagePhoto.src = data.photo;
            } else {
                stagePhoto.classList.add('is-swapping');
                photoTimer = window.setTimeout(() => {
                    stagePhoto.src = data.photo;
                    stagePhoto.classList.remove('is-swapping');
                    photoTimer = 0;
                }, 180);
            }
        }

        // Generic customizer controls (labels stay constant, values update per drink)
        if (strengthRange) {
            strengthRange.min = 1;
            strengthRange.max = 4;
            strengthRange.step = 1;
            strengthRange.value = String(state.strength);
        }
        if (milkRange) {
            milkRange.min = 10;
            milkRange.max = 70;
            milkRange.step = 1;
            milkRange.value = String(state.milk);
        }
        paintRange(strengthRange);
        paintRange(milkRange);

        if (strengthOut) strengthOut.textContent = strengthNames[state.strength - 1];
        if (milkOut) milkOut.textContent = `${state.milk}%`;
        if (frothState) frothState.textContent = state.frothed ? 'Aerated, barista-style' : 'Served still';

        if (frothToggle) {
            frothToggle.classList.toggle('is-on', state.frothed);
            frothToggle.setAttribute('aria-pressed', String(state.frothed));
        }

        if (brewReadout) {
            brewReadout.textContent = `${strengthNames[state.strength - 1]} ${data.title} · ${state.milk}% milk · ${state.frothed ? 'frothed' : 'still'}`;
        }
        // Base price + modest ₹5–₹10 adjustments for extra richness/froth.
        const extraRichness = Math.max(0, state.strength - data.houseStrength) * 5;
        const extraFroth = (state.frothed && !data.frothIncluded) ? 5 : 0;
        const total = data.basePrice + extraRichness + extraFroth;

        if (brewPrice) brewPrice.textContent = `₹${total}`;
        if (brewNote) brewNote.textContent = total > data.basePrice
            ? `${data.note} · +₹${total - data.basePrice} for your extras`
            : data.note;
        if (stageLabel) stageLabel.textContent = data.tag;
        if (roastPill) roastPill.textContent = data.badge || 'Coorg 80:20';

        syncSelectorState();
    };

    const selectDrink = (name) => {
        if (!brewData[name] || !brewState[name] || name === activeDrink) {
            if (brewData[name]) applyBrew();
            return;
        }

        activeDrink = name;
        resetPourUi();
        applyBrew();

        // A short pour flourish on every drink switch (skipped for reduced motion).
        if (stage && !reduceMotion) {
            if (switchTimer) window.clearTimeout(switchTimer);
            stage.classList.remove('is-switching');
            void stage.offsetWidth;
            stage.classList.add('is-switching');
            switchTimer = window.setTimeout(() => {
                stage.classList.remove('is-switching');
                switchTimer = 0;
            }, 1200);
        }

        if (pourStatus) pourStatus.textContent = `${brewData[name].title} selected.`;
    };

    if (stage && selectors.length) {
        // Warm the preview photos so switching drinks never shows a blank frame.
        Object.values(brewData).forEach((drink) => {
            if (!drink.photo) return;
            const preload = new Image();
            preload.decoding = 'async';
            preload.src = drink.photo;
        });

        selectors.forEach((button, index) => {
            button.addEventListener('click', () => selectDrink(button.dataset.drink));

            button.addEventListener('keydown', (event) => {
                let nextIndex = null;
                const lastIndex = selectors.length - 1;

                if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    nextIndex = (index + 1) % selectors.length;
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                    nextIndex = (index - 1 + selectors.length) % selectors.length;
                } else if (event.key === 'Home') {
                    nextIndex = 0;
                } else if (event.key === 'End') {
                    nextIndex = lastIndex;
                }

                if (nextIndex === null) return;
                event.preventDefault();
                const nextButton = selectors[nextIndex];
                selectDrink(nextButton.dataset.drink);
                nextButton.focus();
            });
        });

        if (strengthRange) {
            strengthRange.addEventListener('input', () => {
                brewState[activeDrink].strength = Number(strengthRange.value);
                paintRange(strengthRange);
                applyBrew();
            });
        }

        if (milkRange) {
            milkRange.addEventListener('input', () => {
                brewState[activeDrink].milk = Number(milkRange.value);
                paintRange(milkRange);
                applyBrew();
            });
        }

        if (frothToggle) {
            frothToggle.addEventListener('click', () => {
                brewState[activeDrink].frothed = !brewState[activeDrink].frothed;
                applyBrew();
            });
        }

        if (pourBtn) {
            pourBtn.addEventListener('click', () => {
                const data = brewData[activeDrink];
                if (!data) return;

                resetPourUi();
                // Restart the CSS animation reliably.
                void stage.offsetWidth;
                stage.classList.add('is-pouring');
                pourBtn.disabled = true;
                pourBtn.classList.add('is-pouring');
                if (pourBtnText) pourBtnText.textContent = 'Pouring…';
                if (pourStatus) {
                    pourStatus.textContent = `Pouring your ${data.title} from the brass davara.`;
                }

                pourTimer = window.setTimeout(() => {
                    stage.classList.remove('is-pouring');
                    pourBtn.disabled = false;
                    pourBtn.classList.remove('is-pouring');
                    if (pourBtnText) pourBtnText.textContent = 'Pour & Serve';
                    if (pourStatus) pourStatus.textContent = `Your ${data.title} is ready.`;
                    pourTimer = 0;
                }, reduceMotion ? 350 : 2350);
            });
        }

        applyBrew();
    }

    /* ---------------------------------------------------------
       6. Pack 3D tilt + specular highlight
       --------------------------------------------------------- */
    const packTilt = doc.getElementById('packTilt');

    if (packTilt && finePointer && !reduceMotion) {
        const tiltZone = packTilt.closest('.pack-visual') || packTilt;
        let tiltFrame = null;
        let targetRotateX = 0;
        let targetRotateY = 0;

        const renderTilt = () => {
            packTilt.style.setProperty('--rx', `${targetRotateX.toFixed(2)}deg`);
            packTilt.style.setProperty('--ry', `${targetRotateY.toFixed(2)}deg`);
            tiltFrame = null;
        };

        tiltZone.addEventListener('pointermove', (event) => {
            const rect = packTilt.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const px = (event.clientX - rect.left) / rect.width - 0.5;
            const py = (event.clientY - rect.top) / rect.height - 0.5;

            targetRotateX = -py * 9;
            targetRotateY = px * 12;

            packTilt.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
            packTilt.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);

            if (tiltFrame === null) {
                tiltFrame = window.requestAnimationFrame(renderTilt);
            }
        });

        tiltZone.addEventListener('pointerleave', () => {
            if (tiltFrame !== null) {
                window.cancelAnimationFrame(tiltFrame);
                tiltFrame = null;
            }
            targetRotateX = 0;
            targetRotateY = 0;
            packTilt.style.setProperty('--rx', '0deg');
            packTilt.style.setProperty('--ry', '0deg');
            packTilt.style.setProperty('--mx', '50%');
            packTilt.style.setProperty('--my', '50%');
        });
    }

    /* ---------------------------------------------------------
       7. Branches + map preview sync
       --------------------------------------------------------- */
    const branchData = [
        { name: 'Chetty Street', displayName: 'Chetty Street', area: 'Chetty Street · Heritage Town', landmark: 'Near White Town & Bharathi Park', pin: [62, 46] },
        { name: 'Mission Street', displayName: 'Mission Street', area: 'Mission Street · Town Hall', landmark: 'Beside the Grand Bazaar', pin: [56, 41] },
        { name: 'Anna Salai', displayName: 'Anna Salai', area: 'Anna Salai · Central Pondicherry', landmark: 'Near the Gandhi Statue', pin: [60, 52] },
        { name: 'Nehru Street', displayName: 'Nehru Street', area: 'Nehru Street · Promenade', landmark: 'A short walk from Rock Beach', pin: [65, 60] },
        { name: 'Goubert Avenue', displayName: 'Goubert Avenue (Beach Road)', area: 'Goubert Avenue · Beach Road', landmark: 'On the seafront promenade', pin: [80, 49] },
        { name: 'Lawspet', displayName: 'Lawspet', area: 'Lawspet · Pondicherry', landmark: 'Near Hotel Surguru', pin: [77, 67] },
        { name: 'Muthialpet', displayName: 'Muthialpet', area: 'Muthialpet · Pondicherry', landmark: 'Among the temple streets', pin: [71, 38] },
        { name: 'White Town', displayName: 'White Town', area: 'White Town · Rue Suffren', landmark: 'In the French Quarter', pin: [66, 54] },
        { name: 'Reddiarpalayam', displayName: 'Reddiarpalayam', area: 'Reddiarpalayam · Pondicherry', landmark: 'Opposite the IOB junction', pin: [49, 63] },
        { name: 'Villianur', displayName: 'Villianur', area: 'Villianur · Pondicherry', landmark: 'Near the SBI & temple', pin: [23, 46] },
        { name: 'Ariyankuppam', displayName: 'Ariyankuppam', area: 'Ariyankuppam · Pondicherry', landmark: 'Near the old Arikamedu port road', pin: [74, 84] },
        { name: 'Koundampalayam', displayName: 'Koundampalayam', area: 'Koundampalayam · Auroville Road', landmark: 'On the road to Auroville', pin: [31, 79] }
    ];

    const branchGrid = doc.getElementById('branchGrid');
    const branchCards = Array.from(doc.querySelectorAll('.branch-card'));
    const mapBody = doc.getElementById('mapBody');
    const mapTitle = doc.getElementById('mapTitle');
    const mapArea = doc.getElementById('mapArea');
    const mapLandmark = doc.getElementById('mapLandmark');
    const mapPin = doc.getElementById('mapPin');
    const mapPinLabel = doc.getElementById('mapPinLabel');
    const mapCount = doc.getElementById('mapCount');
    const mapDirections = doc.getElementById('mapDirections');
    const mapSwiggy = doc.getElementById('mapSwiggy');

    let selectedBranch = 0;
    let previewedBranch = -1;

    const updateMapPreview = (index) => {
        const branch = branchData[index];
        if (!branch || index === previewedBranch) return;
        previewedBranch = index;

        if (mapTitle) mapTitle.textContent = branch.displayName;
        if (mapArea) mapArea.textContent = branch.area;
        if (mapLandmark) mapLandmark.textContent = branch.landmark;
        if (mapPinLabel) mapPinLabel.textContent = branch.name;
        if (mapCount) mapCount.textContent = `${String(index + 1).padStart(2, '0')} / 12`;

        if (mapPin) {
            mapPin.style.setProperty('--pin-x', `${branch.pin[0]}%`);
            mapPin.style.setProperty('--pin-y', `${branch.pin[1]}%`);
        }

        const query = encodeURIComponent(`KBS Kofi Barr ${branch.name} Pondicherry`);
        if (mapDirections) {
            mapDirections.href = `https://www.google.com/maps/search/?api=1&query=${query}`;
        }
        if (mapSwiggy) {
            mapSwiggy.href = `https://www.swiggy.com/search?query=${query}`;
        }

        if (mapBody) {
            mapBody.classList.remove('is-changing');
            void mapBody.offsetWidth;
            mapBody.classList.add('is-changing');
        }
    };

    const selectBranch = (index) => {
        selectedBranch = index;
        branchCards.forEach((card, cardIndex) => {
            const selected = cardIndex === index;
            card.classList.toggle('is-selected', selected);
            card.setAttribute('aria-pressed', String(selected));
        });
        updateMapPreview(index);
    };

    if (branchGrid && branchCards.length) {
        branchCards.forEach((card, index) => {
            card.addEventListener('pointerenter', (event) => {
                if (event.pointerType === 'touch') return;
                updateMapPreview(index);
            });

            card.addEventListener('pointerleave', (event) => {
                if (event.pointerType === 'touch') return;
                updateMapPreview(selectedBranch);
            });

            card.addEventListener('focus', () => updateMapPreview(index));
            card.addEventListener('blur', () => updateMapPreview(selectedBranch));

            card.addEventListener('click', () => {
                selectBranch(index);
            });
        });

        branchGrid.addEventListener('pointerleave', () => {
            updateMapPreview(selectedBranch);
        });

        updateMapPreview(0);
    }

    /* ---------------------------------------------------------
       8. Hero video fallback + motion preference
       --------------------------------------------------------- */
    const heroVideo = doc.querySelector('.hero-media video');

    if (heroVideo) {
        if (reduceMotion) {
            heroVideo.removeAttribute('autoplay');
            heroVideo.pause();
        } else {
            const playAttempt = heroVideo.play();
            if (playAttempt && typeof playAttempt.catch === 'function') {
                playAttempt.catch(() => {
                    // Poster image remains as a graceful fallback.
                });
            }
        }
    }

    /* ---------------------------------------------------------
       8b. Hero emblem + masked type reveal
       --------------------------------------------------------- */
    const heroSection = doc.getElementById('home');
    const heroTypeLines = doc.querySelectorAll('.hero .reveal-line > span');

    if (heroSection && heroTypeLines.length) {
        const replayHero = () => {
            heroSection.classList.remove('is-live');
            void heroSection.offsetWidth;
            heroSection.classList.add('is-live');
        };

        if (reduceMotion) {
            heroSection.classList.add('is-live');
        } else if ('IntersectionObserver' in window) {
            let firstReveal = true;

            const heroRevealObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
                        if (firstReveal) {
                            firstReveal = false;
                            heroSection.classList.add('is-live');
                        } else {
                            replayHero();
                        }
                    } else if (!entry.isIntersecting || entry.intersectionRatio <= 0.05) {
                        heroSection.classList.remove('is-live');
                    }
                });
            }, { threshold: [0, 0.05, 0.45] });

            heroRevealObserver.observe(heroSection);
        } else {
            heroSection.classList.add('is-live');
        }
    }

    /* ---------------------------------------------------------
       8c. Ambient gold-dust shimmer behind the hero emblem
       --------------------------------------------------------- */
    (() => {
        const canvas = doc.getElementById('heroShimmer');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const host = canvas.closest('.hero');
        const sprite = doc.createElement('canvas');
        const spriteCtx = sprite.getContext('2d');
        if (!spriteCtx) return;

        const spriteSize = 64;
        sprite.width = spriteSize;
        sprite.height = spriteSize;
        const spriteGradient = spriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        spriteGradient.addColorStop(0, 'rgba(255, 235, 186, 1)');
        spriteGradient.addColorStop(0.25, 'rgba(243, 191, 92, 0.8)');
        spriteGradient.addColorStop(0.6, 'rgba(229, 169, 60, 0.24)');
        spriteGradient.addColorStop(1, 'rgba(229, 169, 60, 0)');
        spriteCtx.fillStyle = spriteGradient;
        spriteCtx.fillRect(0, 0, spriteSize, spriteSize);

        const random = (min, max) => min + Math.random() * (max - min);
        const particles = Array.from({ length: 42 }, (_, index) => ({
            x: random(0.06, 0.94),
            y: random(0, 1),
            size: random(0.8, 3.4),
            alpha: random(0.18, 0.62),
            speed: random(0.012, 0.036),
            sway: random(0.003, 0.014),
            drift: random(-0.004, 0.004),
            phase: random(0, Math.PI * 2),
            twinkle: random(0.5, 1.4),
            layer: index % 3
        }));

        let width = 0;
        let height = 0;
        let dpr = 1;
        let rafId = 0;
        let lastTs = 0;
        let elapsed = 0;
        let inView = true;

        const fit = () => {
            const rect = canvas.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const paint = (dt, moving) => {
            if (moving) elapsed += dt;
            ctx.clearRect(0, 0, width, height);

            const haloX = width * 0.5;
            const haloY = height * 0.44;
            const haloRadius = Math.max(width, height) * 0.46;
            const haloPulse = 0.055 + Math.sin(elapsed * 0.5) * 0.018;
            const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, haloRadius);
            halo.addColorStop(0, `rgba(229, 169, 60, ${haloPulse.toFixed(3)})`);
            halo.addColorStop(0.5, `rgba(229, 169, 60, ${(haloPulse * 0.4).toFixed(3)})`);
            halo.addColorStop(1, 'rgba(229, 169, 60, 0)');
            ctx.fillStyle = halo;
            ctx.fillRect(0, 0, width, height);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            particles.forEach((particle) => {
                if (moving) {
                    particle.y -= particle.speed * dt;
                    particle.x += particle.drift * dt;
                    if (particle.y < -0.06) {
                        particle.y = 1.06;
                        particle.x = random(0.06, 0.94);
                    }
                    if (particle.x < 0.02) particle.x = 0.98;
                    if (particle.x > 0.98) particle.x = 0.02;
                }

                const sway = Math.sin(elapsed * particle.twinkle + particle.phase) * particle.sway;
                const x = (particle.x + sway) * width;
                const y = particle.y * height;
                const radius = particle.size * (1 + particle.layer * 0.35);
                const pulse = 0.72 + Math.sin(elapsed * particle.twinkle * 1.4 + particle.phase) * 0.28;

                ctx.globalAlpha = Math.max(0, particle.alpha * pulse);
                ctx.drawImage(sprite, x - radius * 3, y - radius * 3, radius * 6, radius * 6);
            });

            ctx.restore();
            ctx.globalAlpha = 1;
        };

        const frame = (ts) => {
            if (!lastTs) lastTs = ts;
            const dt = Math.min(0.05, (ts - lastTs) / 1000);
            lastTs = ts;
            paint(dt, true);
            rafId = window.requestAnimationFrame(frame);
        };

        const start = () => {
            if (rafId || reduceMotion || doc.hidden || !inView) return;
            lastTs = 0;
            rafId = window.requestAnimationFrame(frame);
        };

        const stop = () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            lastTs = 0;
        };

        fit();
        paint(0, false);

        if (reduceMotion) return;

        const refit = () => {
            fit();
            paint(0, false);
        };

        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(refit);
            resizeObserver.observe(canvas);
        } else {
            window.addEventListener('resize', refit, { passive: true });
        }

        if ('IntersectionObserver' in window && host) {
            const shimmerObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    inView = entry.isIntersecting;
                    if (inView) {
                        fit();
                        start();
                    } else {
                        stop();
                    }
                });
            }, { rootMargin: '120px 0px' });
            shimmerObserver.observe(host);
        } else {
            start();
        }

        doc.addEventListener('visibilitychange', () => {
            if (doc.hidden) {
                stop();
            } else {
                start();
            }
        });

        start();
    })();

    /* ---------------------------------------------------------
       9. Menu book (menu.html) — spread rendering + 3D turn
       --------------------------------------------------------- */
    (function () {
        'use strict';

        const reduceMotionMenu = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

        const bookStage = doc.getElementById('bookStage');
        const spreadTemplates = Array.from(doc.querySelectorAll('.book-sources template[id^="spread-"]'));
        if (!spreadTemplates.length) return;

        const leftPage = doc.getElementById('bookLeft');
        const rightPage = doc.getElementById('bookRight');
        if (!leftPage || !rightPage) return;

        const flipLeaf = doc.getElementById('flipLeaf');
        const flipFront = doc.getElementById('flipFront');
        const flipBack = doc.getElementById('flipBack');
        const edgePrev = doc.getElementById('edgePrev');
        const edgeNext = doc.getElementById('edgeNext');
        const prevButton = doc.getElementById('bookPrev');
        const nextButton = doc.getElementById('bookNext');
        const hintEl = doc.getElementById('bookHint');
        const counterEl = doc.getElementById('bookCounter');
        const liveEl = doc.getElementById('bookA11y');
        const tabButtons = Array.from(doc.querySelectorAll('.chapter-tab[data-spread]'));

        const spreads = spreadTemplates.map((template) => {
            const pageBodies = Array.from(template.content.querySelectorAll('.page-body'));
            const pageNumbers = Array.from(template.content.querySelectorAll('.page-index'))
                .map((node) => node.textContent.trim());
            return { template, pageBodies, pageNumbers };
        });

        let current = 0;
        let wheelLockUntil = 0;

        const updateTabs = function () {
            tabButtons.forEach((button) => {
                const index = parseInt(button.getAttribute('data-spread'), 10);
                const active = index === current;
                button.classList.toggle('is-active', active);
                if (button.hasAttribute('aria-selected')) {
                    button.setAttribute('aria-selected', String(active));
                }
            });
        };

        const updateNavButtons = function () {
            if (prevButton) prevButton.disabled = current <= 0;
            if (nextButton) nextButton.disabled = current >= spreads.length - 1;
        };

        const renderSpread = function (index) {
            const data = spreads[index];
            if (!data) return;

            if (leftPage) leftPage.textContent = '';
            if (rightPage) rightPage.textContent = '';
            if (flipFront) flipFront.textContent = '';
            if (flipBack) flipBack.textContent = '';

            if (data.pageBodies[0]) leftPage.appendChild(data.pageBodies[0].cloneNode(true));
            if (data.pageBodies[1]) rightPage.appendChild(data.pageBodies[1].cloneNode(true));
            if (flipFront && data.pageBodies[0]) flipFront.appendChild(data.pageBodies[0].cloneNode(true));
            if (flipBack && data.pageBodies[1]) flipBack.appendChild(data.pageBodies[1].cloneNode(true));

            updateTabs();
            if (hintEl) hintEl.textContent = 'Scroll or click to turn the page';
            if (counterEl && data.pageNumbers.length) {
                const first = data.pageNumbers[0];
                const last = data.pageNumbers[data.pageNumbers.length - 1];
                counterEl.textContent = 'Spread ' + (index + 1) + ' of ' + spreads.length + ' \u2013 Pages ' + first + '\u2013' + last;
            }
            if (liveEl) liveEl.textContent = 'Menu book \u00b7 spread ' + (index + 1) + ' of ' + spreads.length;
            updateNavButtons();
        };

        const turn = function (direction) {
            const next = current + direction;
            if (next < 0 || next >= spreads.length) return false;

            if (flipLeaf && !reduceMotionMenu) {
                flipLeaf.classList.remove('is-forward', 'is-backward');
                void flipLeaf.offsetWidth;
                flipLeaf.classList.add(direction > 0 ? 'is-forward' : 'is-backward');
                window.setTimeout(function () {
                    flipLeaf.classList.remove('is-forward', 'is-backward');
                }, 1300);
            }

            current = next;
            renderSpread(current);
            return true;
        };

        if (edgePrev) edgePrev.addEventListener('click', function () { turn(-1); });
        if (edgeNext) edgeNext.addEventListener('click', function () { turn(1); });
        if (prevButton) prevButton.addEventListener('click', function () { turn(-1); });
        if (nextButton) nextButton.addEventListener('click', function () { turn(1); });

        tabButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                const index = parseInt(button.getAttribute('data-spread'), 10);
                if (isNaN(index) || index === current) return;
                current = index;
                renderSpread(current);
            });
        });

        if (bookStage && !coarsePointer) {
            bookStage.addEventListener('wheel', function (event) {
                if (event.timeStamp < wheelLockUntil) return;
                wheelLockUntil = event.timeStamp + 120;
                if (event.deltaY > 12) {
                    turn(1);
                } else if (event.deltaY < -12) {
                    turn(-1);
                }
            }, { passive: true });
        }

        doc.addEventListener('keydown', function (event) {
            if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
            if (event.key === 'ArrowRight') turn(1);
            else if (event.key === 'ArrowLeft') turn(-1);
        });

        renderSpread(0);
    })();
})();
