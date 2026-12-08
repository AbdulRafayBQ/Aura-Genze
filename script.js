/* ==========================================================
   AURA GENZE — Hero
   1) Background video playlist (crossfade)
   2) Jacket carousel: scroll / drag / keys se jackets ghoomte hain
      - center = front view, aas-paas = side view (3D turn)
      - spring + overshoot, pendulum sway, idle float, mouse tilt
      - har jacket ke saath aura color badalta hai
   ========================================================== */
(() => {
  'use strict';

  /* ---------- DATA ---------- */
  // type: jacket | shirt | hoodie   — file = assets/images/<file>_front.png (820x820, transparent PNG)
  const JACKETS = [
    { id: 'burgundy',   type: 'jacket', file: 'leather_jacket_burgundy',   name: 'Burgundy Biker Jacket', color: '#ff2d55' },
    { id: 'tan',        type: 'jacket', file: 'leather_jacket_tan',        name: 'Tan Biker Jacket',      color: '#ff9a2e' },
    // --- shirts / hoodies: PNG images assets/images/ mein daalo, phir neeche wali lines uncomment karo ---
    // { id: 'cream_shirt', type: 'shirt',  file: 'shirt_cream',  name: 'Cream Shirt Jacket', color: '#ffb3a7' },
    { id: 'navy',       type: 'jacket', file: 'leather_jacket_navy',       name: 'Navy Biker Jacket',     color: '#3d7bff' },
    // { id: 'grey_hoodie', type: 'hoodie', file: 'hoodie_grey',  name: 'Zip Hoodie Jacket',  color: '#8fa3ff' },
    { id: 'dark_brown', type: 'jacket', file: 'leather_jacket_dark_brown', name: 'Espresso Biker Jacket', color: '#ff6a3d' },
    { id: 'black',      type: 'jacket', file: 'leather_jacket_black',      name: 'Noir Biker Jacket',     color: '#a78bfa' }
  ];
  const N = JACKETS.length;
  const IMG_DIR = 'assets/images/';

  /* ---------- HELPERS ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hero = $('#hero');
  const stage = $('.stage');
  const carousel = $('#carousel');
  const auraWord = $('.aura-word');

  /* ==========================================================
     1) VIDEO PLAYLIST
     ========================================================== */
  const vids = [...document.querySelectorAll('.bg video')];
  let cur = -1;

  function playVideo(i) {
    const v = vids[i];
    v.currentTime = 0;
    v.classList.remove('is-on');
    void v.offsetWidth;
    v.classList.add('is-on');
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
    vids.forEach((o, k) => {
      if (k !== i) {
        o.classList.remove('is-on');
        setTimeout(() => { if (!o.classList.contains('is-on')) o.pause(); }, 1400);
      }
    });
    cur = i;
    const nx = vids[(i + 1) % vids.length];
    nx.preload = 'auto';
    try { nx.currentTime = 0; } catch (_) {}
  }

  vids.forEach((v, i) => {
    let armed = false;
    v.addEventListener('timeupdate', () => {
      if (i !== cur || armed) return;
      if (v.duration && v.duration - v.currentTime < 1.0) { armed = true; playVideo((i + 1) % vids.length); }
    });
    v.addEventListener('playing', () => { armed = false; });
    v.addEventListener('ended', () => { if (i === cur) playVideo((i + 1) % vids.length); });
  });
  playVideo(0);
  addEventListener('pointerdown', () => { if (vids[cur] && vids[cur].paused) vids[cur].play().catch(() => {}); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vids[cur]) vids[cur].play().catch(() => {}); });

  /* ==========================================================
     2) JACKET CAROUSEL
     ========================================================== */
  const items = JACKETS.map((j, i) => {
    const el = document.createElement('div');
    el.className = 'item';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', j.name);
    el.innerHTML =
      '<div class="sway">' +
      '<img class="front" alt="" draggable="false" src="' + IMG_DIR + j.file + '_front.png">' +
      '</div>';
    carousel.appendChild(el);
    return {
      i, j, el,
      sway: el.firstChild,
      front: el.querySelector('.front'),
      th: 0, om: 0
    };
  });

  /* ----- layout ----- */
  let H = 400, scrollPer = 400;

  function measure() {
    H = Math.min(innerHeight * 0.40, 410, innerWidth * 0.75);
    stage.style.setProperty('--H', H + 'px');
    scrollPer = clamp(innerHeight * 0.5, 280, 520);
    hero.style.height = stage.offsetHeight + 'px';
    items.forEach(it => {
      it.front.style.width = H + 'px';
      it.front.style.left = (-H / 2) + 'px';
      it.front.style.transformOrigin = '50% 50%';
    });
  }

  /* ----- state ----- */
  let s = 0, sv = 0, target = 0;                 // slot position, velocity
  let activeIdx = -1;
  const t0 = performance.now();
  const mouse = { nx: 0, tx: 0 };

  let settled = 0;   // jis jacket par carousel abhi rukka hua hai
  // instant jump: visual smoothness spring se aati hai, native smooth-scroll se nahi (wahi atakta tha)
  const scrollToSlot = k => { settled = Math.round(k); target = settled; };

  function setActive(i) {
    if (i === activeIdx) return;
    const first = activeIdx === -1;
    activeIdx = i;
    if (first) return;
    // aura re-intro
    auraWord.classList.remove('rs'); void auraWord.offsetWidth; auraWord.classList.add('rs');
  }

  /* ----- input: drag / momentum / keys / click ----- */
  let drag = null, momentum = 0, lastMoved = 0, snapTimer = 0;

  addEventListener('pointermove', e => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    if (!drag) return;
    const now = performance.now();
    const dx = e.clientX - drag.lastX;
    drag.lastX = e.clientX;
    drag.moved += Math.abs(dx);
    const dtm = Math.max(1, now - drag.lastT); drag.lastT = now;
    drag.v = drag.v * 0.6 + (dx / dtm * 1000) * 0.4;
    if (!drag.active && drag.moved > 6) {
      drag.active = true;
      carousel.classList.add('dragging');
      try { carousel.setPointerCapture(drag.id); } catch (_) {}
    }
    if (drag.active) { target -= dx / (H * 0.46); queueSnap(); }
  });
  carousel.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    momentum = 0;
    drag = { id: e.pointerId, lastX: e.clientX, lastT: performance.now(), moved: 0, v: 0, active: false };
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    if (drag.active) momentum = -drag.v / (H * 0.46);
    lastMoved = drag.moved;
    carousel.classList.remove('dragging');
    drag = null;
    queueSnap();
  });
  addEventListener('pointercancel', () => { drag = null; carousel.classList.remove('dragging'); });

  items.forEach(it => it.el.addEventListener('click', () => {
    if (lastMoved > 6) { lastMoved = 0; return; }
    const d = wrap(it.i - s);
    scrollToSlot(Math.round(s + d));
  }));

  addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') scrollToSlot(settled + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') scrollToSlot(settled - 1);
    else return;
    e.preventDefault();
  });

  // ruknay par snap — direction-aware: ek notch = agla/pichla jacket
  function queueSnap() {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      if (drag || Math.abs(momentum) > 0.02) return;
      const dlt = target - settled;
      let k = settled;
      if (dlt > 0.04) k = Math.ceil(target - 0.18);
      else if (dlt < -0.04) k = Math.floor(target + 0.18);
      settled = k; target = k;
    }, 110);
  }

  // wheel / trackpad / touch: infinite loop (page scroll nahi, carousel ghoomta hai)
  addEventListener('wheel', e => {
    e.preventDefault();
    momentum = 0;
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    target += clamp(d, -120, 120) / scrollPer;
    queueSnap();
  }, { passive: false });
  let ty = null;
  addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (ty === null) return;
    const y = e.touches[0].clientY;
    target += (ty - y) / scrollPer * 1.6; ty = y;
    queueSnap();
  }, { passive: true });
  addEventListener('touchend', () => { ty = null; queueSnap(); });

  /* ----- colour blend (jackets ke beech continuous) ----- */
  const RGB = JACKETS.map(j => [1, 3, 5].map(p => parseInt(j.color.slice(p, p + 2), 16)));
  let lastCol = '';
  function applyAura(p) {
    const pos = ((p % N) + N) % N;
    const i0 = Math.floor(pos), i1 = (i0 + 1) % N;
    const f = smooth(0.05, 0.95, pos - i0);
    const c = RGB[i0].map((v, k) => Math.round(v + (RGB[i1][k] - v) * f));
    const col = 'rgb(' + c.join(',') + ')';
    if (col !== lastCol) { lastCol = col; stage.style.setProperty('--aura', col); }
  }

  /* ----- helpers: loop distance ----- */
  const wrap = d => { d = ((d + N / 2) % N + N) % N - N / 2; return d; };

  /* ----- physics ----- */
  const OMEGA = 9.5, ZETA = 0.82;         // slot spring (thoda overshoot)
  const W0SQ = 26, DAMP = 3.2, GAIN = 0.1; // sway pendulum
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    const t = now / 1000;

    if (!drag && Math.abs(momentum) > 0.02) {
      target += momentum * dt;
      momentum *= Math.pow(0.05, dt);
      queueSnap();
    } else if (!drag) momentum = 0;

    mouse.nx += (mouse.tx - mouse.nx) * Math.min(1, dt * 4);

    const steps = 2, h = dt / steps;
    const slotPx = H * 0.46;
    const L = H * 0.5;

    for (let k = 0; k < steps; k++) {
      const a = OMEGA * OMEGA * (target - s) - 2 * ZETA * OMEGA * sv;   // slot accel
      sv += a * h; s += sv * h;
      const ax = -a * slotPx;                                           // px/s^2 (jackets ulta chalte hain)
      items.forEach(it => {
        let acc = -W0SQ * Math.sin(it.th) + (ax / L) * GAIN * Math.cos(it.th) - DAMP * it.om;
        if (!reduce) acc += 0.04 * Math.sin(t * 0.9 + it.i * 1.7);
        it.om += acc * h; it.th += it.om * h;
      });
    }

    const introP = clamp((now - t0) / 1000 - 3.7, 0, 1.2);     // jackets aate hain headline ke baad
    let nearest = 0, nd = 9;

    items.forEach(it => {
      const d = wrap(it.i - s);
      const ad = Math.abs(d);
      if (ad < nd) { nd = ad; nearest = it.i; }

      if (ad > 1.6) { it.el.style.display = 'none'; return; }
      it.el.style.display = '';

      // position: |d|<=1 par linear, uske baad compress
      const x = Math.sign(d) * (ad <= 1 ? ad * slotPx : slotPx + (ad - 1) * slotPx * 0.5);

      // sab FRONT view mein; right wala right ki taraf, left wala left ki taraf face karta hai (bahar ki taraf)
      const yaw = clamp(d, -1.6, 1.6) * 26 + mouse.nx * 4 * (1 - smooth(0, 0.8, ad));
      it.front.style.transform = 'perspective(' + (H * 2.6) + 'px) rotateY(' + yaw.toFixed(2) + 'deg)';

      // depth
      const sc = 1 - 0.17 * smooth(0, 1, ad) - 0.08 * smooth(1, 2, ad);
      const vis = 1 - smooth(1.05, 1.45, ad);
      const dim = 1 - 0.34 * smooth(0.15, 1, ad);
      const float = reduce ? 0 : Math.sin(t * 1.25 + it.i * 0.9) * 2 * (1 - clamp(ad, 0, 1) * 0.5);
      const ip = clamp(introP - 0.1 * Math.abs(d), 0, 1);
      const drop = Math.pow(1 - ip, 3) * -60;
      const ang = 0.06 * Math.tanh(it.th / 0.06);

      it.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + (float + drop + (1 - sc) * H * 0.04).toFixed(2) + 'px,0)';
      it.el.style.opacity = (vis * (1 - Math.pow(1 - ip, 3))).toFixed(3);
      it.sway.style.filter = 'drop-shadow(0 28px 26px rgba(0,0,0,.6)) brightness(' + dim.toFixed(3) + ')';
      it.el.style.zIndex = String(100 - Math.round(ad * 20));
      it.sway.style.transform = 'rotate(' + ang.toFixed(4) + 'rad) scale(' + sc.toFixed(3) + ')';
    });

    applyAura(s);
    setActive(nearest);
    requestAnimationFrame(frame);
  }

  /* ----- init ----- */
  measure();
  applyAura(s);
  addEventListener('resize', measure);
  addEventListener('load', measure);
  requestAnimationFrame(t => { last = t; frame(t); });
})();
