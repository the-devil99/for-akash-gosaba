// Loader
window.addEventListener('load', () => setTimeout(() => document.getElementById('loader').classList.add('hide'), 800));

// Scroll effects: navbar, progress bar, back to top
const navbar = document.getElementById('navbar');
const toTop = document.getElementById('toTop');
const progress = document.getElementById('progress');
window.addEventListener('scroll', () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 60);
    toTop.classList.toggle('show', y > 600);
    progress.style.width = (y / (document.body.scrollHeight - innerHeight)) * 100 + '%';
});
toTop.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });

// Mobile menu
const navLinks = document.getElementById('navLinks');
document.getElementById('menuBtn').onclick = () => navLinks.classList.toggle('open');
navLinks.querySelectorAll('a').forEach(a => a.onclick = () => navLinks.classList.remove('open'));

// Reveal on scroll + counters
const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('active');
    const el = e.target.querySelector('.count');
    if (el && !el.done) {
        el.done = true;
        const target = +el.dataset.target; let n = 0;
        const t = setInterval(() => {
            n += target / 70;
            if (n >= target) { n = target; clearInterval(t); }
            el.textContent = Math.floor(n).toLocaleString('en-IN');
        }, 20);
    }
    io.unobserve(e.target);
}), { threshold: .15 });
document.querySelectorAll('.reveal,.reveal-left,.reveal-right').forEach(el => io.observe(el));

/* ===== HOME PAGE ONLY (hero, sliders, filters) ===== */
if (document.getElementById('home')) {
    // Next departure date (next Friday)
    const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7));
    document.getElementById('nextDate').textContent = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long' });

    // Typing headline
    const phrases = ['Cruise the world\'s largest mangrove forest.', 'Track the tiger that swims the tides.', 'Live a day in a Sundarban village.'];
    let p = 0, c = 0, del = false;
    const typing = document.getElementById('typing');
    (function type() {
        const w = phrases[p];
        typing.textContent = w.slice(0, c);
        if (!del && c < w.length) c++;
        else if (del && c > 0) c--;
        else { del = !del; if (!del) p = (p + 1) % phrases.length; }
        setTimeout(type, del ? 30 : c === w.length ? 2000 : 65);
    })();

    // Fireflies
    const cv = document.getElementById('fireflies'), ctx = cv.getContext('2d');
    const size = () => { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; };
    size(); addEventListener('resize', size);
    const flies = Array.from({ length: 60 }, () => ({
        x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 2 + .8,
        dx: (Math.random() - .5) * .5, dy: (Math.random() - .5) * .5, a: Math.random() * 6
    }));
    (function draw() {
        ctx.clearRect(0, 0, cv.width, cv.height);
        flies.forEach(f => {
            f.x += f.dx; f.y += f.dy; f.a += .025;
            if (f.x < 0 || f.x > cv.width) f.dx *= -1;
            if (f.y < 0 || f.y > cv.height) f.dy *= -1;
            ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7);
            ctx.fillStyle = `rgba(255,200,90,${(Math.sin(f.a) + 1) / 2})`;
            ctx.shadowBlur = 14; ctx.shadowColor = '#ffc85a'; ctx.fill();
        });
        requestAnimationFrame(draw);
    })();


    // 3D tilt on cards
    document.querySelectorAll('.tilt').forEach(card => {
        card.addEventListener('mousemove', e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            card.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-6px)`;
        });
        card.addEventListener('mouseleave', () => card.style.transform = '');
    });

    // Testimonial slider with dots
    const slides = document.querySelectorAll('.slide'), dots = document.querySelector('.dots');
    let s = 0;
    slides.forEach((_, i) => { const b = document.createElement('span'); b.onclick = () => go(i); dots.appendChild(b); });
    function go(i) {
        slides[s].classList.remove('active'); dots.children[s].classList.remove('on');
        s = i; slides[s].classList.add('active'); dots.children[s].classList.add('on');
    }
    go(0); setInterval(() => go((s + 1) % slides.length), 5000);

    // Lightbox
    const lb = document.getElementById('lightbox'), lbImg = document.getElementById('lbImg');
    document.querySelectorAll('.gallery img').forEach(img => img.onclick = () => { lbImg.src = img.src; lb.classList.add('show'); });
    document.getElementById('closeLb').onclick = () => lb.classList.remove('show');
    lb.onclick = e => { if (e.target === lb) lb.classList.remove('show'); };
    addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('show'); });

    // Wildlife filters
    document.querySelectorAll('.filters button').forEach(btn => btn.addEventListener('click', () => {
        document.querySelector('.filters .on').classList.remove('on');
        btn.classList.add('on');
        document.querySelectorAll('.animal').forEach(a => {
            a.classList.toggle('hide', btn.dataset.f !== 'all' && a.dataset.type !== btn.dataset.f);
        });
    }));

    // Forest slider: full-screen, auto-slides every 5s, arrows, dots, swipe and drag
    const fTrack = document.getElementById('fTrack'), fBar = document.getElementById('fBar'), fDots = document.getElementById('fDots');
    const fCards = [...fTrack.querySelectorAll('.f-card')];
    const F_DELAY = 5000;
    let fIdx = 0, fTimer = 0, fStart = performance.now(), fPaused = false, fVisible = false;
    fCards.forEach((_, i) => {
        const d = document.createElement('button'); d.setAttribute('aria-label', 'Photo ' + (i + 1));
        d.onclick = () => fGo(i); fDots.appendChild(d);
    });
    const fSet = i => {
        fIdx = i;
        fCards.forEach((c, k) => c.classList.toggle('active', k === i));
        [...fDots.children].forEach((d, k) => d.classList.toggle('on', k === i));
        fStart = performance.now();
    };
    const fGo = i => {
        i = (i + fCards.length) % fCards.length;
        fTrack.scrollTo({ left: i * fTrack.clientWidth });
        fSet(i);
    };
    document.getElementById('nextF').onclick = () => fGo(fIdx + 1);
    document.getElementById('prevF').onclick = () => fGo(fIdx - 1);
    let fScrollT;
    fTrack.addEventListener('scroll', () => {
        clearTimeout(fScrollT);
        fScrollT = setTimeout(() => {
            const i = Math.round(fTrack.scrollLeft / fTrack.clientWidth);
            if (i !== fIdx) fSet(i);
        }, 80);
    }, { passive: true });
    addEventListener('resize', () => { fTrack.style.scrollBehavior = 'auto'; fTrack.scrollLeft = fIdx * fTrack.clientWidth; fTrack.style.scrollBehavior = ''; });
    let down = false, startX = 0, startL = 0, moved = false;
    fTrack.addEventListener('mousedown', e => { down = true; moved = false; startX = e.pageX; startL = fTrack.scrollLeft; fTrack.classList.add('drag'); });
    addEventListener('mouseup', e => {
        if (!down) return;
        down = false; fTrack.classList.remove('drag');
        const dx = e.pageX - startX;
        fGo(Math.abs(dx) > 60 ? fIdx + (dx < 0 ? 1 : -1) : fIdx);
    });
    fTrack.addEventListener('mousemove', e => {
        if (!down) return;
        if (Math.abs(e.pageX - startX) > 5) moved = true;
        fTrack.scrollLeft = startL - (e.pageX - startX);
    });
    // Pause while hovering (desktop) or touching (mobile); only run while the section is on screen
    const forestSec = document.getElementById('forest');
    forestSec.addEventListener('mouseenter', () => fPaused = true);
    forestSec.addEventListener('mouseleave', () => { fPaused = false; fStart = performance.now(); });
    fTrack.addEventListener('touchstart', () => fPaused = true, { passive: true });
    fTrack.addEventListener('touchend', () => { fPaused = false; fStart = performance.now(); }, { passive: true });
    new IntersectionObserver(([en]) => { fVisible = en.isIntersecting; fStart = performance.now(); }, { threshold: .4 }).observe(forestSec);
    let fHeld = 0;
    (function fTick(now) {
        if (fPaused || !fVisible || document.hidden) { fStart = now - fHeld; }
        else {
            fHeld = now - fStart;
            if (fHeld >= F_DELAY) { fHeld = 0; fGo(fIdx + 1); }
        }
        fBar.style.width = Math.min(100, (fHeld / F_DELAY) * 100) + '%';
        requestAnimationFrame(fTick);
    })(performance.now());
    fSet(0);

    // Lightbox for animals and forest photos
    document.querySelectorAll('.animal img, .f-card img').forEach(img => {
        img.parentElement.addEventListener('click', () => {
            if (moved) return;
            lbImg.src = img.src; lb.classList.add('show');
        });
    });


    // Room filters
    document.querySelectorAll('.room-filters button').forEach(btn => btn.addEventListener('click', () => {
        document.querySelector('.room-filters .on').classList.remove('on');
        btn.classList.add('on');
        document.querySelector('.pk-grid')?.classList.toggle('filtered', btn.dataset.r !== 'all');
        document.querySelectorAll('.room').forEach(r =>
            r.classList.toggle('hide', btn.dataset.r !== 'all' && !(r.dataset.cat || '').split(' ').includes(btn.dataset.r)));
    }));

    // Lightbox for room and resort photos
    document.querySelectorAll('.room-img > img').forEach(img =>
        img.parentElement.addEventListener('click', () => { lbImg.src = img.src; lb.classList.add('show'); }));
    // Small room photo opens the room itself
    document.querySelectorAll('.pk-thumb').forEach(t => t.addEventListener('click', e => {
        e.stopPropagation(); lbImg.src = t.src; lb.classList.add('show');
    }));
}

/* ===== LIVE TIGER CURSOR ===== */
(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return; // desktop mouse only
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const body = document.body;

    const cvs = document.createElement('canvas'); cvs.className = 'tg-trail';
    const face = document.createElement('div'); face.className = 'tg-face';
    face.innerHTML = `
    <div class="tg-inner"><div class="tg-head">
      <img width="181" height="200" decoding="async" class="tg-closed" src="images/tiger-cursor.png" alt="" draggable="false">
      <img width="181" height="200" decoding="async" class="tg-open-img" src="images/tiger-cursor-roar.png" alt="" draggable="false">
      <div class="tg-glow"><span class="tg-eye l"></span><span class="tg-eye r"></span></div>
      <span class="tg-lid l"></span><span class="tg-lid r"></span>
    </div></div>`;
    const dot = document.createElement('div'); dot.className = 'tg-dot';
    const label = document.createElement('div'); label.className = 'tg-label';
    body.append(cvs, face, dot, label);
    body.classList.add('tg-active', 'tg-hidden');

    const ctx = cvs.getContext('2d');
    let w, h;
    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = innerWidth; h = innerHeight;
        cvs.width = w * dpr; cvs.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); addEventListener('resize', resize);

    let mx = w / 2, my = h / 2, fx = mx, fy = my, px = mx, py = my;
    let tilt = 0, ry = 0, rx = 0, sc = 1, visible = false, texting = false, hovering = false, blinking = false, roarT;
    let travelled = 0, pawSide = 1, lastMove = performance.now(), lastBreath = 0, lastZ = 0;
    let sleeping = false, scrollVel = 0, lastScrollY = scrollY;
    const paws = [], sparks = [], mist = [], leaves = [], zzz = [];
    const eyeTrail = [[], []];
    const ribbon = [], flies2 = [], ghosts = [];
    let stripeShift = 0, openT, openUntil = 0;
    const faceImg = face.querySelector('img.tg-closed');

    // Open the jaws (roar) for at least `ms`
    function openMouth(ms) {
        if (sleeping) return;
        body.classList.add('tg-open');
        openUntil = Math.max(openUntil, performance.now() + ms);
        clearTimeout(openT);
        openT = setTimeout(closeMouth, ms);
    }
    function closeMouth() {
        if (body.classList.contains('tg-down')) return;          // keep roaring while held
        const left = openUntil - performance.now();
        if (left > 0) { clearTimeout(openT); openT = setTimeout(closeMouth, left); return; }
        body.classList.remove('tg-open');
    }
    window.tgOpenMouth = openMouth;
    const rand = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // ---------- Magnetic buttons ----------
    const magnetSel = '.btn, .btn-nav, .room-btn, .whatsapp, #toTop, .arrows button, [data-f], [data-r], #navLinks a';
    let magnet = null, magX = 0, magY = 0;
    const released = [];   // elements easing back to rest

    // ---------- Context label ----------
    function labelFor(el) {
        if (!el) return '';
        const custom = el.closest('[data-cursor]');
        if (custom) return custom.dataset.cursor;
        const txt = (el.closest('a, button')?.textContent || '').toLowerCase();
        if (/book|reserve|plan my trip/.test(txt)) return 'Book';
        if (el.closest('.room-img, .stay, .animal, .f-card, .tiger-img, .village-hero, .village-wide') || el.tagName === 'IMG') return 'View';
        if (el.closest('[data-f], [data-r]')) return 'Filter';
        if (el.closest('#prevF, #nextF')) return 'Slide';
        if (el.closest('#toTop')) return 'Top';
        if (el.closest('a')) return 'Explore';
        if (el.closest('button')) return 'Click';
        return '';
    }

    function wake() {
        if (!sleeping) return;
        sleeping = false;
        body.classList.remove('tg-sleep');
        body.classList.add('tg-wake');
        setTimeout(() => body.classList.remove('tg-wake'), 450);
        if (!reduce) for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2, sp = rand(1, 3);
            sparks.push({ x: fx, y: fy - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(25, 40), max: 40, size: rand(1, 2) });
        }
    }

    addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY; lastMove = performance.now();
        wake();
        if (!visible) { visible = true; fx = px = mx; fy = py = my; body.classList.remove('tg-hidden'); }
    });
    document.addEventListener('mouseleave', () => { visible = false; body.classList.add('tg-hidden'); label.classList.remove('show'); });

    addEventListener('scroll', () => {
        scrollVel = scrollY - lastScrollY; lastScrollY = scrollY;
        lastMove = performance.now(); wake();
        if (!reduce && visible && Math.abs(scrollVel) > 25 && Math.random() < 0.5) spawnLeaf(fx + rand(-60, 60), fy - rand(40, 90));
    }, { passive: true });

    const interactive = 'a, button, [role="button"], label, select, summary, .room, .stay, .animal, .f-card, img';
    const textual = 'input:not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';
    document.addEventListener('mouseover', e => {
        const t = e.target;
        texting = !!t.closest(textual);
        hovering = !texting && !!t.closest(interactive);
        body.classList.toggle('tg-text', texting);
        body.classList.toggle('tg-hover', hovering);

        const text = hovering ? labelFor(t) : '';
        if (text) label.textContent = text;
        label.classList.toggle('show', !!text);

        const m = texting ? null : t.closest(magnetSel);
        if (m !== magnet) {
            if (magnet) released.push({ el: magnet, x: magX, y: magY });
            magnet = m; magX = 0; magY = 0;
        }
    });

    // Natural random blinking (sometimes a double blink)
    function blink() {
        if (sleeping) return;
        blinking = true; body.classList.add('tg-blink');
        setTimeout(() => { blinking = false; body.classList.remove('tg-blink'); }, 120);
    }
    (function scheduleBlink() {
        setTimeout(() => {
            blink();
            if (Math.random() < 0.3) setTimeout(blink, 260);
            scheduleBlink();
        }, rand(2200, 5200));
    })();

    // Point on the face (offset from face centre, in px) -> screen position
    function facePoint(ox, oy) {
        const a = tilt * Math.PI / 180, s = sc;
        const x = (ox + ry * 0.22) * s, y = (oy - rx * 0.15) * s;
        return [fx + x * Math.cos(a) - y * Math.sin(a), fy + x * Math.sin(a) + y * Math.cos(a)];
    }

    function breathPuff(count, power) {
        const [nx, ny] = facePoint(0, 14);
        for (let i = 0; i < count; i++) {
            mist.push({
                x: nx + rand(-3, 3), y: ny + rand(-1, 2), vx: rand(-.6, .6) * power, vy: rand(.2, .9) * power,
                life: rand(40, 70), max: 70, size: rand(2, 4)
            });
        }
        if (mist.length > 120) mist.splice(0, mist.length - 120);
    }

    function spawnLeaf(x, y, burst) {
        if (leaves.length > 40) leaves.shift();
        const a = Math.random() * Math.PI * 2, sp = burst ? rand(2, 6) : 0;
        leaves.push({
            x, y, vx: Math.cos(a) * sp + rand(-.5, .5), vy: Math.sin(a) * sp + rand(.3, 1),
            rot: rand(0, Math.PI * 2), vr: rand(-.08, .08), sway: rand(0, 6.28),
            hue: rand(85, 135), size: rand(5, 9), life: rand(110, 170), max: 170
        });
    }

    function claws(x, y, mega) {
        const claw = document.createElement('div');
        claw.className = 'tg-claw' + (mega ? ' mega' : '');
        claw.style.left = x + 'px'; claw.style.top = y + 'px';
        claw.innerHTML = '<span></span><span></span><span></span>';
        body.appendChild(claw); setTimeout(() => claw.remove(), 800);
    }
    function flashAt(x, y) {
        const flash = document.createElement('div');
        flash.className = 'tg-flash';
        flash.style.setProperty('--x', x + 'px'); flash.style.setProperty('--y', y + 'px');
        body.appendChild(flash); flash.addEventListener('animationend', () => flash.remove());
    }
    function sparkBurst(x, y, n, power) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, sp = rand(1.5, 5.5) * power;
            sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(30, 60), max: 60, size: rand(1.5, 3) });
        }
    }

    addEventListener('mousedown', e => {
        const x = e.clientX, y = e.clientY;
        body.classList.add('tg-down');
        body.classList.remove('tg-roar'); void face.offsetWidth; body.classList.add('tg-roar');
        clearTimeout(roarT); roarT = setTimeout(() => body.classList.remove('tg-roar'), 550);
        flashAt(x, y); claws(x, y, false);
        openMouth(480);
        if (!reduce) { sparkBurst(x, y, 28, 1); breathPuff(14, 2.2); }
    });
    addEventListener('mouseup', () => { body.classList.remove('tg-down'); closeMouth(); });

    // Double-click: MEGA ROAR
    addEventListener('dblclick', e => {
        const x = e.clientX, y = e.clientY;
        claws(x, y, true); flashAt(x, y);
        openMouth(800);
        if (reduce) return;
        document.documentElement.classList.remove('tg-shake'); void body.offsetWidth;
        document.documentElement.classList.add('tg-shake');
        setTimeout(() => document.documentElement.classList.remove('tg-shake'), 480);
        sparkBurst(x, y, 50, 1.6); breathPuff(24, 3);
        for (let i = 0; i < 14; i++) spawnLeaf(x, y, true);
    });

    function drawPaw(x, y, ang, size, alpha) {
        ctx.save();
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = `rgba(255, 176, 46, ${alpha})`;
        ctx.shadowColor = `rgba(255, 140, 0, ${alpha})`; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.ellipse(0, size * 0.35, size * 0.55, size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        [[-0.6, -0.25], [-0.22, -0.62], [0.22, -0.62], [0.6, -0.25]].forEach(([tx, ty]) => {
            ctx.beginPath(); ctx.ellipse(tx * size, ty * size, size * 0.2, size * 0.26, tx * 0.6, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
    }

    function drawLeaf(l, alpha) {
        ctx.save();
        ctx.translate(l.x, l.y); ctx.rotate(l.rot);
        ctx.fillStyle = `hsla(${l.hue}, 55%, 38%, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, -l.size);
        ctx.quadraticCurveTo(l.size * 0.7, 0, 0, l.size);
        ctx.quadraticCurveTo(-l.size * 0.7, 0, 0, -l.size);
        ctx.fill();
        ctx.strokeStyle = `hsla(${l.hue}, 50%, 65%, ${alpha * 0.7})`; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(0, -l.size); ctx.lineTo(0, l.size); ctx.stroke();
        ctx.restore();
    }

    (function loop(now) {
        now = now || performance.now();
        fx += (mx - fx) * 0.4; fy += (my - fy) * 0.4;
        const dx = mx - fx, dy = my - fy;
        const idle = now - lastMove;

        // Fall asleep after 8s idle
        if (!sleeping && idle > 8000 && visible && !texting) { sleeping = true; body.classList.add('tg-sleep'); }

        // Head: follow movement, react to scroll, look around when idle, nod when asleep
        scrollVel *= 0.9;
        let tRy, tRx;
        if (sleeping) { tRy = 0; tRx = -10 + Math.sin(now / 1200) * 2; }
        else if (idle > 1800) { tRy = Math.sin(now / 900) * 16; tRx = Math.sin(now / 1400) * 5; }
        else { tRy = clamp(dx * 2.2, -28, 28); tRx = clamp(-dy * 1.6 + scrollVel * 0.5, -18, 18); }
        ry += (tRy - ry) * 0.12; rx += (tRx - rx) * 0.12;
        tilt += (clamp(dx * 0.8, -14, 14) - tilt) * 0.15;
        sc += ((hovering ? 1.35 : 1) - sc) * 0.15;

        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        face.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
        face.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
        face.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        face.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        label.style.transform = `translate3d(${fx + 24 * sc}px, ${fy + 20 * sc}px, 0)`;

        // Magnetic pull
        if (magnet) {
            const r = magnet.getBoundingClientRect();
            const tx = clamp((mx - (r.left + r.width / 2)) * 0.3, -14, 14);
            const ty = clamp((my - (r.top + r.height / 2)) * 0.4, -10, 10);
            magX += (tx - magX) * 0.2; magY += (ty - magY) * 0.2;
            magnet.style.translate = `${magX.toFixed(2)}px ${magY.toFixed(2)}px`;
        }
        for (let i = released.length - 1; i >= 0; i--) {
            const r = released[i];
            r.x *= 0.8; r.y *= 0.8;
            if (Math.abs(r.x) < 0.1 && Math.abs(r.y) < 0.1) { r.el.style.translate = ''; released.splice(i, 1); }
            else r.el.style.translate = `${r.x.toFixed(2)}px ${r.y.toFixed(2)}px`;
        }

        const active = !reduce && visible && !texting;

        // Glowing eye light-trails
        const eyes = [facePoint(-8.9, -6.5), facePoint(9, -6.5)];
        eyes.forEach((p, i) => {
            if (active && !blinking && !sleeping) eyeTrail[i].push(p); else eyeTrail[i].length = 0;
            if (eyeTrail[i].length > 14) eyeTrail[i].shift();
        });

        if (active) {
            const d = Math.hypot(mx - px, my - py);
            travelled += d;
            if (travelled > 45 && d > 0.5) {
                const ang = Math.atan2(my - py, mx - px) + Math.PI / 2;
                paws.push({ x: mx + Math.cos(ang) * 7 * pawSide, y: my + Math.sin(ang) * 7 * pawSide, ang, life: 70, max: 70 });
                if (paws.length > 24) paws.shift();
                pawSide *= -1; travelled = 0;
            }
            if (d > 1 && Math.random() < 0.6) {
                sparks.push({ x: mx + rand(-8, 8), y: my + rand(-8, 8), vx: rand(-.4, .4), vy: rand(-.8, -.2), life: rand(30, 50), max: 50, size: rand(1, 2.2) });
            }
            // Tiger-stripe ribbon
            if (d > 0.8) ribbon.push({ x: mx, y: my, life: 26 });
            // Sundarban fireflies drift up from where the tiger walks
            if (d > 2 && Math.random() < 0.14 && flies2.length < 45) {
                flies2.push({
                    x: mx + rand(-14, 14), y: my + rand(-14, 14), vx: rand(-.5, .5), vy: rand(-.6, -.1),
                    ph: rand(0, 6.28), life: rand(110, 190), max: 190, size: rand(1.4, 2.4)
                });
            }
            // Speed afterimage of the tiger head on fast dashes
            if (d > 32 && ghosts.length < 8 && faceImg.complete) {
                ghosts.push({ x: fx, y: fy, rot: tilt, s: sc, life: 16, max: 16 });
            }
            // Fast dash shakes mangrove leaves loose
            if (d > 28 && Math.random() < 0.35) spawnLeaf(mx + rand(-20, 20), my + rand(-20, 20), false);
            // Breath
            if (!sleeping && now - lastBreath > (hovering ? 1100 : 3200)) { breathPuff(hovering ? 7 : 5, 1); lastBreath = now; }
            // Zzz while asleep
            if (sleeping && now - lastZ > 900) {
                zzz.push({ x: fx + 18, y: fy - 22, vx: rand(.2, .5), vy: rand(-.5, -.35), life: 110, max: 110, size: rand(9, 13) });
                lastZ = now;
            }
        }
        px = mx; py = my;
        if (sparks.length > 240) sparks.splice(0, sparks.length - 240);

        ctx.clearRect(0, 0, w, h);

        // Speed afterimages
        for (let i = ghosts.length - 1; i >= 0; i--) {
            const g = ghosts[i];
            if (--g.life <= 0) { ghosts.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = (g.life / g.max) * 0.28;
            ctx.translate(g.x, g.y); ctx.rotate(g.rot * Math.PI / 180); ctx.scale(g.s, g.s);
            ctx.drawImage(faceImg, -27, -30, 54, 60);
            ctx.restore();
        }

        // Tiger-stripe ribbon (orange with moving black stripes, tapering away)
        for (let i = ribbon.length - 1; i >= 0; i--) if (--ribbon[i].life <= 0) ribbon.splice(i, 1);
        if (ribbon.length > 28) ribbon.splice(0, ribbon.length - 28);
        stripeShift += 0.25;
        ctx.lineCap = 'round';
        for (let k = 1; k < ribbon.length; k++) {
            const a = ribbon[k - 1], b = ribbon[k], t = k / ribbon.length;
            const stripe = Math.floor((k + stripeShift) / 2.5) % 2 === 0;
            ctx.strokeStyle = stripe ? `rgba(20, 10, 4, ${t * 0.55})` : `rgba(255, ${130 + 60 * t}, 30, ${t * 0.6})`;
            ctx.lineWidth = 1 + t * 7;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }

        // Breath mist
        for (let i = mist.length - 1; i >= 0; i--) {
            const m = mist[i];
            m.x += m.vx; m.y += m.vy; m.vx *= 0.97; m.vy = m.vy * 0.97 - 0.01; m.size *= 1.03;
            if (--m.life <= 0) { mist.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(255, 245, 230, ${(m.life / m.max) * 0.14})`;
            ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2); ctx.fill();
        }

        // Falling mangrove leaves
        for (let i = leaves.length - 1; i >= 0; i--) {
            const l = leaves[i];
            l.sway += 0.05;
            l.vx = l.vx * 0.96 + Math.sin(l.sway) * 0.06;
            l.vy = Math.min(l.vy * 0.97 + 0.05, 1.4);
            l.x += l.vx; l.y += l.vy; l.rot += l.vr + Math.sin(l.sway) * 0.02;
            if (--l.life <= 0 || l.y > h + 20) { leaves.splice(i, 1); continue; }
            drawLeaf(l, Math.min(1, l.life / 40) * 0.85);
        }

        // Paw prints
        for (let i = paws.length - 1; i >= 0; i--) {
            const p = paws[i];
            if (--p.life <= 0) { paws.splice(i, 1); continue; }
            drawPaw(p.x, p.y, p.ang, 9, (p.life / p.max) * 0.55);
        }

        // Zzz
        ctx.textAlign = 'center';
        for (let i = zzz.length - 1; i >= 0; i--) {
            const z = zzz[i];
            z.x += z.vx + Math.sin(z.life / 10) * 0.2; z.y += z.vy;
            if (--z.life <= 0) { zzz.splice(i, 1); continue; }
            const t = z.life / z.max;
            ctx.font = `italic 700 ${z.size + (1 - t) * 6}px 'Cormorant Garamond', serif`;
            ctx.fillStyle = `rgba(255, 210, 120, ${Math.min(1, t * 1.5) * 0.9})`;
            ctx.fillText('z', z.x, z.y);
        }

        ctx.globalCompositeOperation = 'lighter';

        // Eye trails
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 150, 20, 1)'; ctx.shadowBlur = 8;
        eyeTrail.forEach(tr => {
            for (let k = 1; k < tr.length; k++) {
                const t = k / tr.length;
                ctx.strokeStyle = `rgba(255, ${150 + 80 * t}, ${40 + 80 * t}, ${t * (hovering ? 0.9 : 0.6)})`;
                ctx.lineWidth = 0.6 + t * 2.2;
                ctx.beginPath(); ctx.moveTo(tr[k - 1][0], tr[k - 1][1]); ctx.lineTo(tr[k][0], tr[k][1]); ctx.stroke();
            }
        });
        ctx.shadowBlur = 0;

        // Fireflies
        for (let i = flies2.length - 1; i >= 0; i--) {
            const f = flies2[i];
            f.ph += 0.12; f.x += f.vx + Math.sin(f.ph * 0.6) * 0.35; f.y += f.vy; f.vx *= 0.99;
            if (--f.life <= 0) { flies2.splice(i, 1); continue; }
            const blink = 0.45 + 0.55 * Math.abs(Math.sin(f.ph));
            const fade = Math.min(1, f.life / 40) * blink;
            ctx.fillStyle = `rgba(190, 255, 90, ${fade * 0.22})`;
            ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(240, 255, 170, ${fade})`;
            ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2); ctx.fill();
        }

        // Golden sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.x += s.vx; s.y += s.vy; s.vx *= 0.95; s.vy = s.vy * 0.96 - 0.02;
            if (--s.life <= 0) { sparks.splice(i, 1); continue; }
            const t = s.life / s.max;
            ctx.fillStyle = `rgba(255, 190, 70, ${t * 0.25})`;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.size * 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(255, 240, 190, ${t})`;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.size * t + 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        requestAnimationFrame(loop);
    })();
})();


/* ===== HERO TIGER ROAR (real video + sound) =====
   Plays videos/hero-tiger-roar.mp4 on loop. The tiger roars in every loop;
   the sound turns on at the visitor's first tap (browsers block sound before that). */
(() => {
    const hero = document.querySelector('.hero');
    const btn = document.getElementById('roarBtn');
    const vid = document.getElementById('heroVideo');
    if (!hero || !btn || !vid) return;
    const txt = btn.querySelector('.rb-txt'), ic = btn.querySelector('.rb-ic');
    const ROAR_AT = 2.6;               // second in the clip where the jaws open and the roar starts
    let soundOn = false, unlocked = false, heroVisible = true, lastT = 0, fired = false;

    new IntersectionObserver(([en]) => {
        heroVisible = en.isIntersecting;
        // Full roar in the hero, a distant roar from the forest when scrolled away
        vid.volume = heroVisible ? 1 : 0.25;
    }, { threshold: 0.25 }).observe(hero);

    function setBtn() {
        btn.classList.toggle('waiting', !unlocked);
        ic.textContent = soundOn || !unlocked ? '🐅' : '🔇';
        txt.textContent = !unlocked ? 'TAP TO HEAR THE ROAR' : soundOn ? 'MUTE THE ROAR' : 'ROAR MUTED · TAP FOR SOUND';
    }

    function visualRoar() {
        if (!heroVisible) return;
        hero.classList.remove('roaring'); void hero.offsetWidth; hero.classList.add('roaring');
        document.body.classList.remove('tg-roar'); void document.body.offsetWidth; document.body.classList.add('tg-roar');
        if (window.tgOpenMouth) window.tgOpenMouth(1200);
        setTimeout(() => document.body.classList.remove('tg-roar'), 600);
        setTimeout(() => hero.classList.remove('roaring'), 2300);
    }

    // Sync effects to the roar moment in each loop
    vid.addEventListener('timeupdate', () => {
        const t = vid.currentTime;
        if (t < lastT) fired = false;                 // looped back to start
        if (!fired && t >= ROAR_AT) { fired = true; visualRoar(); }
        lastT = t;
    });

    vid.addEventListener('playing', () => hero.classList.add('has-video'), { once: true });
    vid.addEventListener('error', () => hero.classList.remove('has-video'), true);
    // Play; if the browser refuses sound, keep looping muted instead of stopping
    const tryPlay = () => vid.play().catch(() => {
        if (!vid.muted) { vid.muted = true; soundOn = false; setBtn(); vid.play().catch(() => { }); }
    });
    tryPlay();

    // Never stay paused on mobile: resume straight away unless the tab is hidden
    vid.addEventListener('pause', () => { if (!document.hidden) setTimeout(tryPlay, 50); });
    vid.addEventListener('ended', tryPlay);
    vid.addEventListener('stalled', tryPlay);

    function enableSound() {
        unlocked = true; soundOn = true;
        vid.muted = false; vid.volume = heroVisible ? 1 : 0.25;
        tryPlay(); setBtn(); removeUnlock();
    }
    const evs = ['click', 'touchend', 'keydown'];
    function onFirst(e) { if (!unlocked && !(e.target.closest && e.target.closest('#roarBtn'))) enableSound(); }
    function removeUnlock() { evs.forEach(e => removeEventListener(e, onFirst, true)); }
    evs.forEach(e => addEventListener(e, onFirst, true));

    btn.addEventListener('click', e => {
        e.stopPropagation();
        if (!unlocked) { enableSound(); vid.currentTime = Math.max(0, ROAR_AT - 0.8); return; }
        soundOn = !soundOn; vid.muted = !soundOn; setBtn();
        if (soundOn) vid.currentTime = Math.max(0, ROAR_AT - 0.8);   // hear it roar right away
    });

    // Pause in a background tab, resume when back
    document.addEventListener('visibilitychange', () => document.hidden ? vid.pause() : tryPlay());
    setBtn();
})();
