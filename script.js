(() => {
  /* Front view only. Stands stay fixed in their niches; only the jacket on each stand changes. */
  const PIECES = [
    { name: "Iconic Biker",            key: "leather-black", hs: 1,     ar: 0.818 },
    { name: "Brown Shearling Aviator", key: "leather-brown", hs: 0.887, ar: 0.927 },
    { name: "Essential Hoodie",        key: "hoodie-black",  hs: 0.98,  ar: 0.821 },
    { name: "Urban Hoodie",            key: "hoodie-zip",    hs: 1,     ar: 0.807 }
  ];
  const N = PIECES.length;

  /* geometry in pixels of the 1561×792 showroom image (cropped at y=215) */
  const IW = 1561, IH = 792, Y0 = 215;
  const SLOT = {
    "-2": { x: 224,  h: 238, w: 188, hem: 646, shelf: 666, lab: 700 },
    "-1": { x: 466,  h: 204, w: 166, hem: 634, shelf: 654, lab: 685 },
    "0":  { x: 776,  h: 322, w: 262, hem: 656, shelf: 668, lab: 698 },
    "1":  { x: 1086, h: 204, w: 160, hem: 634, shelf: 654, lab: 685 },
    "2":  { x: 1328, h: 238, w: 196, hem: 646, shelf: 666, lab: 700 }
  };
  const ORDER = [0, -1, 1, -2, 2];                     // change order: centre first

  const $ = s => document.querySelector(s);
  const hero = $("#hero"), box = $("#box"), itemsEl = $("#items"), slotsEl = $("#slots"), countEl = $("#count");
  const chip = $("#chip"), chipText = $("#chipText");
  const mod = (a, n) => ((a % n) + n) % n;
  const px = x => (x / IW * 100) + "%";
  const py = y => ((y - Y0) / IH * 100) + "%";
  const ch = h => (h / IH * 100) + "cqh";
  let stretch = 1;

  /* ---------- build ---------- */
  /* 7 jackets live on a belt: offsets -3..3. Offsets ±3 wait off-screen (invisible) so they can slide in.
     Stands + VIEW buttons stay fixed in their niches; the jackets slide sideways between them. */
  const OFFS = [-3, -2, -1, 0, 1, 2, 3];
  const geo = s => {
    if (Math.abs(s) <= 2) return SLOT[s];
    const e = SLOT[s > 0 ? 2 : -2], q = SLOT[s > 0 ? 1 : -1];
    return { ...e, x: e.x + (e.x - q.x) };               // extrapolate one step beyond the edge
  };
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const belt = OFFS.map(s => {
    const jk = document.createElement("div"); jk.className = "jk";
    jk.innerHTML = `<div class="jb"><img alt="" draggable="false"></div>`;
    const el = { s, jk, img: jk.querySelector("img"), p: null };
    jk.addEventListener("click", () => { if (el.s === 0) location.hash = "#shop"; else if (Math.abs(el.s) <= 2) go(el.s); });
    itemsEl.appendChild(jk);
    return el;
  });

  const slots = ORDER.map(s => {
    const c = SLOT[s];
    const st = document.createElement("div"); st.className = "st"; st.innerHTML = "<i></i><b></b>";
    if (s !== 0) {                                       // fixed stand (centre uses the podium)
      const len = c.shelf - (c.hem - c.h * 0.55);
      st.style.left = px(c.x); st.style.top = py(c.shelf - len); st.style.height = ch(len);
      itemsEl.appendChild(st);
    }
    if (s !== 0) return null;                            // VIEW button only on the front (centre) jacket
    const lab = document.createElement("div"); lab.className = "slot";
    lab.innerHTML = `<button type="button" class="view"><span>VIEW</span>${ARROW}</button>`;
    lab.style.left = px(c.x); lab.style.top = py(c.lab);
    lab.querySelector("button").addEventListener("click", () => { location.hash = "#shop"; });
    slotsEl.appendChild(lab);
    return { s, lab, btn: lab.querySelector("button") };
  }).filter(Boolean);

  function place(el, s) {                                // move a jacket to belt offset s
    const c = geo(s), p = el.p;
    const h = Math.min(c.h * p.hs, c.w * stretch / p.ar), w = h * p.ar;
    el.s = s;
    el.jk.style.left = px(c.x); el.jk.style.top = py(c.hem);
    el.jk.style.height = ch(h); el.jk.style.width = ch(w);
    el.jk.classList.toggle("c", s === 0);
    el.jk.classList.toggle("off", Math.abs(s) > 2);
    el.jk.setAttribute("aria-label", p.name);
  }
  function setPiece(el, p) { el.p = p; el.img.src = `assets/p-${p.key}.webp`; el.img.alt = p.name; }
  const jump = (el, s, p) => {                           // reposition with no transition
    el.jk.classList.add("nt"); if (p) setPiece(el, p); place(el, s); void el.jk.offsetWidth; el.jk.classList.remove("nt");
  };
  const measure = () => { stretch = (box.clientWidth / box.clientHeight) / (IW / IH); belt.forEach(el => el.p && jump(el, el.s)); };
  addEventListener("resize", measure);

  /* ---------- slide ---------- */
  let cur = 1, busy = false;
  const SLIDE = 560;
  function labels() {
    slots.forEach(sl => {
      const p = PIECES[mod(cur + sl.s, N)];
      sl.btn.setAttribute("aria-label", `View ${p.name}`);
    });
    chipText.textContent = PIECES[mod(cur, N)].name.toUpperCase();
    nums.forEach((b, i) => b.setAttribute("aria-current", i === mod(cur, N) ? "true" : "false"));
  }
  function init() {
    belt.forEach(el => { setPiece(el, PIECES[mod(cur + el.s, N)]); });
    measure(); belt.forEach(el => jump(el, el.s)); labels();
  }
  function step(d) {                                     // d = +1: belt moves left (next), -1: right (prev)
    cur += d;
    slots.forEach(sl => sl.lab.style.opacity = 0); chip.style.opacity = 0;
    belt.forEach(el => {
      const ns = el.s - d;
      if (ns < -3 || ns > 3) { const w = ns + (ns < 0 ? 7 : -7); jump(el, w, PIECES[mod(cur + w, N)]); }
      else place(el, ns);
    });
    setTimeout(() => { labels(); slots.forEach(sl => sl.lab.style.opacity = 1); chip.style.opacity = 1; }, SLIDE * 0.55);
  }
  const nums = PIECES.map((p, i) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.textContent = String(i + 1).padStart(2, "0"); b.setAttribute("aria-label", `Show ${p.name}`);
    b.onclick = () => { let r = i - mod(cur, N); if (r > N / 2) r -= N; if (r < -N / 2) r += N; if (r) go(r); };
    li.appendChild(b); countEl.appendChild(li); return b;
  });

  let lastAct = performance.now();
  function go(n) {
    lastAct = performance.now();
    if (busy || !n) return;
    busy = true;
    let left = Math.abs(n); const d = Math.sign(n);
    (function run() { step(d); if (--left > 0) setTimeout(run, SLIDE); else setTimeout(() => busy = false, SLIDE); })();
  }

  /* ---------- input ---------- */
  $("#prev").onclick = () => go(-1);
  $("#next").onclick = () => go(1);
  addEventListener("keydown", e => {
    if (window.scrollY > hero.offsetHeight * 0.5) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });
  addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 25) go(e.deltaX > 0 ? 1 : -1); }, { passive: true });
  let sx = null, sy = 0;
  $("#room").addEventListener("pointerdown", e => { if (e.target.closest("a,button,.slot,.jk")) return; sx = e.clientX; sy = e.clientY; });
  addEventListener("pointerup", e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1); });
  addEventListener("pointercancel", () => sx = null);

  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (!reduce) setInterval(() => { if (!document.hidden && performance.now() - lastAct > 6500) { go(1); lastAct = performance.now() - 2500; } }, 1000);

  const menuBtn = $("#menuBtn");
  menuBtn.onclick = () => { const o = hero.classList.toggle("menu-open"); menuBtn.setAttribute("aria-expanded", o); };
  $("#drawer").onclick = () => { hero.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); };

  init();
})();

/* ==========================================================================
   COLLECTION SHOWCASE  — model swap + floating jackets + quick view
   ========================================================================== */
(() => {
  const ITEMS = [
    { name: "Apex Varsity Bomber",   price: "Rs. 9,499",  d: "-0.4s", desc: "Heavyweight wool-blend body with chenille crest embroidery, striped rib-knit trim and snap storm placket.", n: 1 },
    { name: "Sandstone Harrington",  price: "Rs. 7,999",  d: "-1.9s", desc: "Structured brushed cotton twill with tailored spread collar, metal chest emblem and smooth zip closure.", n: 2 },
    { name: "Alpine Matte Puffer",   price: "Rs. 10,499", d: "-3.2s", desc: "High-loft insulated baffle chambers with detachable storm hood and a matte weather-resistant shell.", n: 3 },
    { name: "Urban Hooded Shell",    price: "Rs. 8,999",  d: "-1.1s", desc: "Signature matte black technical shell with layered scuba hood, utility chest pocket and ribbed cuffs.", n: 4 },
    { name: "Aura Apex Tech Hoodie", price: "Rs. 8,499",  d: "-2.5s", desc: "Storm-grey and obsidian colour-block hooded fleece shell with articulated storm hood and zip pockets.", n: 5 },
    { name: "Obsidian Field Jacket", price: "Rs. 9,299",  d: "-4.1s", desc: "Tailored stand-collar silhouette with tonal Aura crest, concealed placket and articulated sleeves.", n: 6 }
  ].map(o => ({ ...o, model: `assets/hd/col-model-${o.n}.webp`, jacket: `assets/hd/col-jacket-${o.n}.webp` }));

  const $ = id => document.getElementById(id);
  const sec = $("collections"); if (!sec) return;
  const rail = $("cxRail"), model = $("cxModel"), pill = $("cxPill"), pName = $("cxPillName"), pPrice = $("cxPillPrice");
  const cur = $("cxCur"), modal = $("cxModal"), badge = document.querySelector(".nav .badge");
  const N = ITEMS.length, mod = (a, n) => ((a % n) + n) % n;
  const mobile = matchMedia("(max-width:820px)");
  let active = 2, layer = null, pillT, slideT, cart = 0;

  ITEMS.forEach(it => { new Image().src = it.model; new Image().src = it.jacket; });

  /* jacket cards (3 left in cols 1,2,3 | model gap col 4 | 3 right in cols 5,6,7) */
  const cards = ITEMS.map((it, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cx-card";
    b.style.setProperty("--gc", i < 3 ? i + 1 : i + 2);
    b.style.setProperty("--d", it.d);
    b.style.setProperty("--sd", i < 3 ? -1 : 1);
    b.style.setProperty("--n", i < 3 ? 2 - i : i - 3);
    b.setAttribute("aria-label", `Try on ${it.name}, ${it.price}`);
    b.innerHTML = `<span class="cx-tip" aria-hidden="true">${it.name}</span><span class="cx-sh" aria-hidden="true"></span>` +
      `<span class="cx-fl"><img src="${it.jacket}" alt="${it.name}" draggable="false"></span><span class="cx-dot" aria-hidden="true"></span>`;
    b.addEventListener("click", () => select(i, 0, b));
    rail.appendChild(b); return b;
  });

  const makeLayer = it => {
    const l = document.createElement("div"); l.className = "cx-layer";
    const im = new Image(); im.src = it.model; im.alt = `Model wearing ${it.name}`; im.draggable = false;
    l.appendChild(im); return l;
  };

  function ui(i, anim) {
    const it = ITEMS[i];
    cards.forEach((c, k) => { c.classList.toggle("is-on", k === i); c.setAttribute("aria-pressed", k === i); });
    cur.textContent = String(i + 1).padStart(2, "0");
    const set = () => { pName.textContent = it.name; pPrice.textContent = it.price; };
    if (!anim) return set();
    clearTimeout(pillT); pill.classList.add("is-upd");
    pillT = setTimeout(() => { set(); pill.classList.remove("is-upd"); }, 170);
    /* on phones keep the chosen chip in view — scroll only the strip, never the page */
    if (mobile.matches) {
      const c = cards[i], x = c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2;
      rail.scrollTo({ left: x, behavior: "smooth" });
    }
  }

  /* where the new model should fly in from: the side of the jacket that was clicked */
  function fxFor(card, dir) {
    const m = model.getBoundingClientRect(), mc = m.left + m.width / 2;
    let fx = card ? (() => { const r = card.getBoundingClientRect(); return r.left + r.width / 2 - mc; })()
                  : dir * (mobile.matches ? 140 : Math.min(innerWidth * .28, 380));
    const sign = fx < 0 ? -1 : (fx > 0 ? 1 : (dir || 1));
    return sign * Math.min(560, Math.max(mobile.matches ? 110 : 160, Math.abs(fx)));
  }
  function select(n, dir, card) {
    const w = mod(n, N);
    if (w === active && layer) return;
    const prev = layer;
    model.style.setProperty("--fx", fxFor(card, dir) + "px");
    model.querySelectorAll(".is-out").forEach(e => e.remove());
    if (prev) {
      prev.classList.remove("is-in","intro"); prev.classList.add("is-out");
      const rm = () => prev.remove(); prev.addEventListener("animationend", rm, { once: true }); setTimeout(rm, 600);
    }
    layer = makeLayer(ITEMS[w]); layer.classList.add("is-in"); model.appendChild(layer);
    active = w; ui(w, true);
  }

  layer = makeLayer(ITEMS[active]); layer.classList.add("intro"); model.appendChild(layer); ui(active, false);
  if (mobile.matches) requestAnimationFrame(() => { const c = cards[active]; rail.scrollLeft = c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2; });

  $("cxPrev").onclick = () => select(active - 1, -1);
  $("cxNext").onclick = () => select(active + 1, 1);
  $("cxScroll").onclick = () => select(active + 1, 1);

  /* keyboard (only while this section is on screen) */
  addEventListener("keydown", e => {
    if (modal.classList.contains("is-open")) { if (e.key === "Escape") close(); return; }
    const r = sec.getBoundingClientRect();
    if (!(r.top < innerHeight * .55 && r.bottom > innerHeight * .45)) return;
    if (e.key === "ArrowRight") select(active + 1, 1);
    if (e.key === "ArrowLeft") select(active - 1, -1);
  });

  /* swipe on the model area */
  let sx = null, sy = 0;
  sec.addEventListener("pointerdown", e => { if (e.target.closest("button,a,.cx-rail")) return; sx = e.clientX; sy = e.clientY; });
  addEventListener("pointerup", e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) select(active + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  addEventListener("pointercancel", () => sx = null);

  /* soft mouse parallax (desktop only) */
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches && matchMedia("(pointer:fine)").matches) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    const tick = () => {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      sec.style.setProperty("--px", cx.toFixed(2) + "px"); sec.style.setProperty("--py", cy.toFixed(2) + "px");
      raf = (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05) ? requestAnimationFrame(tick) : null;
    };
    sec.addEventListener("pointermove", e => {
      if (mobile.matches) return;
      const r = sec.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * -22; ty = ((e.clientY - r.top) / r.height - .5) * -10;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    sec.addEventListener("pointerleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }

  /* quick view */
  function openItem(it) {
    $("cxMImg").src = it.jacket; $("cxMImg").alt = it.name;
    $("cxMTitle").textContent = it.name; $("cxMPrice").textContent = it.price; $("cxMDesc").textContent = it.desc;
    $("cxAdd").querySelector("span").textContent = "ADD TO BAG";
    modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false");
  }
  function open() { openItem(ITEMS[active]); }
  window.__auraQuickView = openItem;
  function close() { modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true"); }
  pill.addEventListener("click", open);
  $("cxPillBtn").addEventListener("click", e => { e.stopPropagation(); open(); });
  $("cxMClose").onclick = close; $("cxMBack").onclick = close;
  modal.querySelectorAll(".cx-size").forEach(b => b.onclick = () => {
    modal.querySelectorAll(".cx-size").forEach(s => s.classList.remove("is-on")); b.classList.add("is-on");
  });
  $("cxAdd").onclick = () => {
    cart++;
    if (badge) { badge.textContent = cart; badge.parentElement?.setAttribute("aria-label", `Cart, ${cart} ${cart === 1 ? "item" : "items"}`); }
    $("cxAdd").querySelector("span").textContent = "ADDED TO BAG ✓";
    setTimeout(close, 650);
  };

  /* ---------- scroll-in reveal + parallax ---------- */
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (calm || !("IntersectionObserver" in window)) sec.classList.add("is-live");
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { sec.classList.add("is-live"); io.disconnect(); }
    }), { threshold: .28 });
    io.observe(sec);
  }
  if (!calm) {
    let tick = false;
    const sync = () => {
      tick = false;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      sec.style.setProperty("--sy", ((p - .5) * 70).toFixed(1));
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(sync); } }, { passive: true });
    addEventListener("resize", sync); sync();
  }
})();

/* ==========================================================================
   SHOP BY CATEGORY — realistic boutique hanging-rack physics.
   - Hooks stay locked onto the 3D sloped rail (dy = x * RAIL_SLOPE).
   - Moving across a rack parts garments left and right along the bar while
     pulling the hovered piece upright and front-center into a warm spotlight.
   - Horizontal rail acceleration drives a physical damped pendulum around
     each hook pivot (zero random spinning; genuine garment inertia).
   ========================================================================== */
(() => {
  const grid = document.getElementById("shopcatGrid");
  if (!grid) return;

  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const RAIL_SLOPE = 16.5 / 278; // exact angle of the SVG 3D bar (3.4 deg)
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  class Spring {
    constructor(v) { this.v = v; this.t = v; this.vel = 0; }
    set(t) { this.t = t; }
    step(dt, k, d) {
      const f = (this.t - this.v) * k - this.vel * d;
      this.vel += f * dt;
      this.v += this.vel * dt;
      return this.v;
    }
    settled() { return Math.abs(this.t - this.v) < 0.02 && Math.abs(this.vel) < 0.02; }
  }

  function buildRack(cat) {
    const rack = cat.querySelector(".sc-rack");
    const railEl = cat.querySelector(".sc-rail-3d");
    const dotsWrap = cat.querySelector(".sc-dots");
    const items = [...rack.querySelectorAll(".sc-item")];
    const n = items.length;

    const dots = items.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sc-dot";
      b.setAttribute("aria-label", `Preview piece ${i + 1}`);
      b.addEventListener("click", () => {
        setActive(active === i ? -1 : i, true);
      });
      dotsWrap && dotsWrap.appendChild(b);
      return b;
    });

    const states = items.map((el) => ({
      el,
      x: new Spring(0),
      s: new Spring(1),
      ry: new Spring(0),
      br: new Spring(1),
      theta: 0,
      thetaVel: 0
    }));

    let active = -1; // -1 = resting store cascade, 0..n-1 = pulled front-center
    let span = 1;
    let rafId = null;
    let lastTime = 0;
    let leaveTimer = null;
    let switchTimer = null;
    let pendingIdx = null;

    function measure() {
      const rw = rack.clientWidth || 300;
      span = clamp(rw / 315, 0.56, 1.08);
      if (railEl) {
        const railCenterY = railEl.offsetTop + railEl.offsetHeight * (20.75 / 44);
        rack.style.setProperty("--sc-rail-y", railCenterY.toFixed(1) + "px");
      }
      applyTargets();
      if (calm) snapAll();
    }

    function applyTargets() {
      states.forEach((st, i) => {
        if (active < 0) {
          /* resting boutique cascade along angled rail */
          const x = (-19 + i * 28 - (i > 1 ? (i - 1) * 2.5 : 0)) * span;
          const s = 1.0 - i * 0.082;
          const ry = i === 0 ? 0 : -(14 + (i - 1) * 4.5);
          const br = 1.0 - i * 0.075;
          st.x.set(x); st.s.set(s); st.ry.set(ry); st.br.set(br);
          st.el.style.zIndex = 12 - i * 2;
          st.el.classList.toggle("is-front", i === 0);
        } else if (i === active) {
          /* pulled forward & centered upright in warm spotlight */
          st.x.set(0); st.s.set(1.10); st.ry.set(0); st.br.set(1.04);
          st.el.style.zIndex = 20;
          st.el.classList.add("is-front");
        } else {
          /* parted left (i < active) or right (i > active) along the bar */
          const dir = i < active ? -1 : 1;
          const dist = Math.abs(i - active);
          const x = dir * (51 + (dist - 1) * 21) * span;
          const s = 0.89 - (dist - 1) * 0.065;
          const ry = -dir * (19 + (dist - 1) * 4);
          const br = 0.87 - (dist - 1) * 0.07;
          st.x.set(x); st.s.set(s); st.ry.set(ry); st.br.set(br);
          st.el.style.zIndex = 12 - dist * 2;
          st.el.classList.remove("is-front");
        }
      });

      const dotIdx = active < 0 ? 0 : active;
      dots.forEach((d, k) => d.classList.toggle("is-on", k === dotIdx));
      cat.classList.toggle("is-hot", active >= 0);
      wake();
    }

    function snapAll() {
      states.forEach(st => {
        st.x.v = st.x.t; st.x.vel = 0;
        st.s.v = st.s.t; st.s.vel = 0;
        st.ry.v = st.ry.t; st.ry.vel = 0;
        st.br.v = st.br.t; st.br.vel = 0;
        st.theta = 0; st.thetaVel = 0;
        renderState(st);
      });
    }

    function renderState(st) {
      const x = st.x.v;
      const y = x * RAIL_SLOPE; // keeps chrome hook glued onto the sloped bar
      st.el.style.transform =
        `perspective(920px) translate3d(calc(-50% + ${x.toFixed(2)}px),${y.toFixed(2)}px,0) ` +
        `scale(${st.s.v.toFixed(3)}) rotateY(${st.ry.v.toFixed(2)}deg) rotateZ(${st.theta.toFixed(2)}deg)`;
      st.el.style.setProperty("--sc-br", st.br.v.toFixed(3));
      st.el.style.setProperty("--sc-sat", (0.9 + (st.br.v - 0.78) * 0.5).toFixed(3));
    }

    function stepFrame(now) {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let allSettled = true;
      states.forEach(st => {
        const prevVx = st.x.vel;
        st.x.step(dt, 135, 23);
        st.s.step(dt, 125, 22);
        st.ry.step(dt, 125, 22);
        st.br.step(dt, 125, 22);

        /* gentle physical damped pendulum driven by horizontal rail acceleration */
        const ax = clamp((st.x.vel - prevVx) / dt, -1800, 1800);
        const thetaAccel = -48 * st.theta - 9.2 * st.thetaVel - 0.0042 * ax;
        st.thetaVel += thetaAccel * dt;
        st.theta = clamp(st.theta + st.thetaVel * dt, -4.5, 4.5);

        renderState(st);

        if (!st.x.settled() || !st.s.settled() || !st.ry.settled() ||
            Math.abs(st.theta) > 0.04 || Math.abs(st.thetaVel) > 0.1) {
          allSettled = false;
        }
      });

      if (allSettled) {
        rafId = null;
      } else {
        rafId = requestAnimationFrame(stepFrame);
      }
    }

    function wake() {
      if (calm) { snapAll(); return; }
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepFrame);
    }

    function setActive(idx) {
      if (idx === active) return;
      active = idx;
      applyTargets();
    }

    /* Map pointer X along the rack to 0..3 with generous deadband (calm sensitivity) */
    function zoneFromPointer(clientX) {
      const r = rack.getBoundingClientRect();
      const u = clamp((clientX - r.left) / r.width, 0, 1);
      const norm = clamp((u - 0.14) / 0.72, 0, 0.999);
      const exact = norm * n;
      if (active >= 0) {
        const distFromCurrent = Math.abs(exact - (active + 0.5));
        if (distFromCurrent < 0.85) return active; // wide deadband prevents accidental flips
      }
      return clamp(Math.floor(exact), 0, n - 1);
    }

    rack.addEventListener("pointerenter", e => {
      clearTimeout(leaveTimer);
      clearTimeout(switchTimer);
      pendingIdx = null;
      if (e.pointerType === "touch") return;
      setActive(zoneFromPointer(e.clientX));
    });

    rack.addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      clearTimeout(leaveTimer);
      const next = zoneFromPointer(e.clientX);
      if (next === active) {
        clearTimeout(switchTimer);
        pendingIdx = null;
        return;
      }
      if (pendingIdx !== next) {
        clearTimeout(switchTimer);
        pendingIdx = next;
        switchTimer = setTimeout(() => {
          setActive(next);
          pendingIdx = null;
        }, 42);
      }
    });

    rack.addEventListener("pointerleave", e => {
      if (e.pointerType === "touch") return;
      clearTimeout(switchTimer);
      pendingIdx = null;
      leaveTimer = setTimeout(() => setActive(-1), 150);
    });

    /* Touch & click browsing: tap a garment or cycle through the rack */
    items.forEach((el, idx) => {
      el.addEventListener("click", e => {
        if (e.detail === 0) return; // keyboard handled separately
        if (matchMedia("(hover:none)").matches) {
          if (active !== idx) setActive(idx);
          else setActive((idx + 1) % n);
        } else {
          setActive(idx);
        }
      });
      el.addEventListener("focus", () => setActive(idx));
    });

    /* Keyboard arrow browsing on focused rack */
    rack.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); setActive(active < 0 ? 0 : (active + 1) % n); }
      if (e.key === "ArrowLeft") { e.preventDefault(); setActive(active < 0 ? n - 1 : (active - 1 + n) % n); }
      if (e.key === "Escape") setActive(-1);
    });
    cat.addEventListener("focusout", e => {
      if (!cat.contains(e.relatedTarget)) setActive(-1);
    });

    /* Touch horizontal swipe across rack */
    let touchX = null, touchY = 0;
    rack.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
    }, { passive: true });
    rack.addEventListener("touchend", e => {
      if (touchX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      touchX = null;
      if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
        const curIdx = active < 0 ? 0 : active;
        setActive(dx < 0 ? Math.min(n - 1, curIdx + 1) : Math.max(0, curIdx - 1));
      }
    }, { passive: true });

    measure();
    snapAll();
    addEventListener("resize", measure);

    return {
      glideIn(delay) {
        if (calm) return;
        setTimeout(() => {
          if (active >= 0) return;
          states.forEach((st, i) => {
            st.x.v = st.x.t + (42 + i * 10) * span;
            st.thetaVel = clamp(st.thetaVel + 4.5, -10, 10);
          });
          wake();
        }, delay);
      },
      rustle(impulse) {
        if (calm) return;
        states.forEach((st, i) => {
          st.thetaVel = clamp(st.thetaVel + impulse * (1 - i * 0.12), -9, 9);
        });
        wake();
      }
    };
  }

  const sec = document.getElementById("shopcat");
  const racks = [...grid.querySelectorAll(".sc-cat")].map(buildRack);

  if (sec) {
    if (calm || !("IntersectionObserver" in window)) sec.classList.add("is-live");
    else {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) {
          sec.classList.add("is-live");
          racks.forEach((r, idx) => r.glideIn(120 + idx * 90));
          io.disconnect();
        }
      }), { threshold: 0.2 });
      io.observe(sec);
    }

    if (!calm) {
      let tick = false, lastY = window.scrollY;
      const onScroll = () => {
        tick = false;
        const curY = window.scrollY;
        const dy = curY - lastY;
        lastY = curY;
        const rect = sec.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > innerHeight + 80) return;
        const p = (innerHeight - rect.top) / (innerHeight + rect.height);
        sec.style.setProperty("--sc-sy", ((p - 0.5) * 48).toFixed(1));
        if (Math.abs(dy) > 3) {
          const imp = clamp(dy * 0.045, -2.8, 2.8);
          racks.forEach(r => r.rustle(imp));
        }
      };
      addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    }
  }
})();

/* ==========================================================================
   04 — HOODIES SHOWCASE (.hx) — wide arch rack, calm store physics & controls
   ========================================================================== */
(() => {
  const sec = document.getElementById("hoodies");
  const rack = document.getElementById("hxRack");
  if (!sec || !rack) return;

  const HOODIES = [
    { name: "Obsidian Heavyweight",   price: "Rs. 6,999", jacket: "assets/Hoodie%20home/hoodie_black.png?v=5",        desc: "480gsm brushed French terry fleece with double-layered structured hood and matte silver aglets." },
    { name: "Heather Slate Fleece",   price: "Rs. 6,999", jacket: "assets/Hoodie%20home/hoodie_grey.png?v=5",         desc: "Melange heavyweight cotton blend with kangaroo welt pocket, dropped shoulders and rib-knit cuffs." },
    { name: "Bone Cream Essential",   price: "Rs. 7,299", jacket: "assets/Hoodie%20home/hoodie_cream.png?v=5",        desc: "Warm bone-cream washed fleece cut in an oversized boxy silhouette with tonal metal drawcord tips." },
    { name: "Contrast Stripe Edition",price: "Rs. 7,699", jacket: "assets/Hoodie%20home/hoodie_black_stripe.png?v=5", desc: "Signature obsidian fleece accented with tailored bone-white raglan sleeve striping and reinforced seams." },
    { name: "Aura Apex Tech Hoodie",  price: "Rs. 8,499", jacket: "assets/Hoodie%20home/hoodie_tech.png?v=5",         desc: "Storm-grey and obsidian colour-block hooded fleece shell with articulated storm hood and zip pockets." }
  ];

  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const HX_SLOPE = 18 / 386; // exact 2.7 deg slope of .hx-rail-svg
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const railEl = rack.querySelector(".hx-rail-3d");
  const dotsWrap = document.getElementById("hxDots");
  const activeNameEl = document.getElementById("hxActiveName");
  const items = [...rack.querySelectorAll(".hx-item")];
  const n = items.length;

  const dots = items.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hx-dot";
    b.setAttribute("aria-label", `Show ${HOODIES[i].name}`);
    b.addEventListener("click", () => {
      if (locked && active === i) { locked = false; setActive(-1); }
      else { locked = true; setActive(i); }
    });
    dotsWrap && dotsWrap.appendChild(b);
    return b;
  });

  class Spring {
    constructor(v) { this.v = v; this.t = v; this.vel = 0; }
    set(t) { this.t = t; }
    step(dt, k, d) {
      const f = (this.t - this.v) * k - this.vel * d;
      this.vel += f * dt;
      this.v += this.vel * dt;
      return this.v;
    }
    settled() { return Math.abs(this.t - this.v) < 0.02 && Math.abs(this.vel) < 0.02; }
  }

  const states = items.map(el => ({
    el,
    x: new Spring(0),
    s: new Spring(1),
    ry: new Spring(0),
    br: new Spring(1),
    theta: 0,
    thetaVel: 0
  }));

  let active = -1; // -1 = resting boutique cascade
  let locked = false; // true when navigated explicitly via arrows/dots/tap
  let span = 1;
  let rafId = null;
  let lastTime = 0;
  let leaveTimer = null;
  let switchTimer = null;
  let pendingIdx = null;

  function measure() {
    const rw = rack.clientWidth || 560;
    span = clamp(rw / 580, 0.52, 1.08);
    if (railEl) {
      const railCenterY = railEl.offsetTop + railEl.offsetHeight * (19.1 / 42);
      rack.style.setProperty("--hx-rail-y", railCenterY.toFixed(1) + "px");
    }
    applyTargets();
    if (calm) snapAll();
  }

  function applyTargets() {
    states.forEach((st, i) => {
      if (active < 0) {
        const x = (-104 + i * 48) * span;
        const s = 1.0 - i * 0.048;
        const ry = i === 0 ? 0 : -(10 + (i - 1) * 3.2);
        const br = 1.0 - i * 0.048;
        st.x.set(x); st.s.set(s); st.ry.set(ry); st.br.set(br);
        st.el.style.zIndex = 14 - i * 2;
        st.el.classList.toggle("is-front", i === 0);
      } else if (i === active) {
        st.x.set(0); st.s.set(1.07); st.ry.set(0); st.br.set(1.04);
        st.el.style.zIndex = 20;
        st.el.classList.add("is-front");
      } else {
        const dir = i < active ? -1 : 1;
        const dist = Math.abs(i - active);
        const x = dir * (84 + (dist - 1) * 34) * span;
        const s = 0.90 - (dist - 1) * 0.05;
        const ry = -dir * (16 + (dist - 1) * 3);
        const br = 0.88 - (dist - 1) * 0.055;
        st.x.set(x); st.s.set(s); st.ry.set(ry); st.br.set(br);
        st.el.style.zIndex = 14 - dist * 2;
        st.el.classList.remove("is-front");
      }
    });

    const curIdx = active < 0 ? 0 : active;
    dots.forEach((d, k) => d.classList.toggle("is-on", k === curIdx));
    if (activeNameEl) activeNameEl.textContent = HOODIES[curIdx].name;
    sec.classList.toggle("is-hot", active >= 0);
    wake();
  }

  function snapAll() {
    states.forEach(st => {
      st.x.v = st.x.t; st.x.vel = 0;
      st.s.v = st.s.t; st.s.vel = 0;
      st.ry.v = st.ry.t; st.ry.vel = 0;
      st.br.v = st.br.t; st.br.vel = 0;
      st.theta = 0; st.thetaVel = 0;
      renderState(st);
    });
  }

  function renderState(st) {
    const x = st.x.v;
    const y = x * HX_SLOPE;
    st.el.style.transform =
      `perspective(960px) translate3d(calc(-50% + ${x.toFixed(2)}px),${y.toFixed(2)}px,0) ` +
      `scale(${st.s.v.toFixed(3)}) rotateY(${st.ry.v.toFixed(2)}deg) rotateZ(${st.theta.toFixed(2)}deg)`;
    st.el.style.setProperty("--hx-br", st.br.v.toFixed(3));
    st.el.style.setProperty("--hx-sat", (0.92 + (st.br.v - 0.80) * 0.45).toFixed(3));
  }

  function stepFrame(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    let allSettled = true;
    states.forEach(st => {
      const prevVx = st.x.vel;
      st.x.step(dt, 135, 23);
      st.s.step(dt, 125, 22);
      st.ry.step(dt, 125, 22);
      st.br.step(dt, 125, 22);

      const ax = clamp((st.x.vel - prevVx) / dt, -1800, 1800);
      const thetaAccel = -48 * st.theta - 9.2 * st.thetaVel - 0.004 * ax;
      st.thetaVel += thetaAccel * dt;
      st.theta = clamp(st.theta + st.thetaVel * dt, -4.5, 4.5);

      renderState(st);

      if (!st.x.settled() || !st.s.settled() || !st.ry.settled() ||
          Math.abs(st.theta) > 0.04 || Math.abs(st.thetaVel) > 0.1) {
        allSettled = false;
      }
    });

    rafId = allSettled ? null : requestAnimationFrame(stepFrame);
  }

  function wake() {
    if (calm) { snapAll(); return; }
    if (rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(stepFrame);
  }

  function setActive(idx) {
    if (idx === active) return;
    active = idx;
    applyTargets();
  }

  function zoneFromPointer(clientX) {
    const r = rack.getBoundingClientRect();
    const u = clamp((clientX - r.left) / r.width, 0, 1);
    const norm = clamp((u - 0.14) / 0.72, 0, 0.999);
    const exact = norm * n;
    if (active >= 0) {
      const distFromCurrent = Math.abs(exact - (active + 0.5));
      if (distFromCurrent < 0.85) return active;
    }
    return clamp(Math.floor(exact), 0, n - 1);
  }

  rack.addEventListener("pointerenter", e => {
    clearTimeout(leaveTimer);
    clearTimeout(switchTimer);
    pendingIdx = null;
    if (e.pointerType === "touch") return;
    locked = false;
    setActive(zoneFromPointer(e.clientX));
  });

  rack.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    clearTimeout(leaveTimer);
    const next = zoneFromPointer(e.clientX);
    if (next === active) {
      clearTimeout(switchTimer);
      pendingIdx = null;
      return;
    }
    if (pendingIdx !== next) {
      clearTimeout(switchTimer);
      pendingIdx = next;
      switchTimer = setTimeout(() => {
        locked = false;
        setActive(next);
        pendingIdx = null;
      }, 42);
    }
  });

  rack.addEventListener("pointerleave", e => {
    if (e.pointerType === "touch") return;
    clearTimeout(switchTimer);
    pendingIdx = null;
    if (!locked) leaveTimer = setTimeout(() => setActive(-1), 150);
  });

  /* Arrow buttons cycle hoodies cleanly */
  document.getElementById("hxPrev")?.addEventListener("click", () => {
    locked = true;
    setActive(active < 0 ? n - 1 : (active - 1 + n) % n);
  });
  document.getElementById("hxNext")?.addEventListener("click", () => {
    locked = true;
    setActive(active < 0 ? 1 : (active + 1) % n);
  });

  /* Clicking active hoodie or Explore Collection opens Quick View */
  function openQuickView() {
    const it = HOODIES[active < 0 ? 0 : active];
    window.__auraQuickView && window.__auraQuickView(it);
  }
  document.getElementById("hxExplore")?.addEventListener("click", openQuickView);

  items.forEach((el, idx) => {
    el.addEventListener("click", e => {
      if (e.detail === 0) return;
      if (active === idx || (active < 0 && idx === 0 && !matchMedia("(hover:none)").matches)) {
        openQuickView();
      } else {
        locked = true;
        setActive(idx);
      }
    });
    el.addEventListener("focus", () => setActive(idx));
  });

  /* Keyboard arrows */
  rack.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); locked = true; setActive(active < 0 ? 0 : (active + 1) % n); }
    if (e.key === "ArrowLeft")  { e.preventDefault(); locked = true; setActive(active < 0 ? n - 1 : (active - 1 + n) % n); }
    if (e.key === "Escape") { locked = false; setActive(-1); }
  });
  sec.addEventListener("focusout", e => {
    if (!sec.contains(e.relatedTarget) && !locked) setActive(-1);
  });

  /* Touch swipe on rack */
  let touchX = null, touchY = 0;
  rack.addEventListener("touchstart", e => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  rack.addEventListener("touchend", e => {
    if (touchX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
      locked = true;
      const curIdx = active < 0 ? 0 : active;
      setActive(dx < 0 ? Math.min(n - 1, curIdx + 1) : Math.max(0, curIdx - 1));
    }
  }, { passive: true });

  /* Scroll-in reveal + showroom rack roll-in + scroll parallax */
  if (calm || !("IntersectionObserver" in window)) sec.classList.add("is-live");
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        sec.classList.add("is-live");
        if (active < 0) {
          states.forEach((st, i) => {
            st.x.v = st.x.t + (72 + i * 18) * span;
            st.thetaVel = clamp(st.thetaVel + 5.5, -12, 12);
          });
          wake();
        }
        io.disconnect();
      }
    }), { threshold: 0.22 });
    io.observe(sec);
  }

  if (!calm) {
    let tick = false, lastY = window.scrollY;
    const onScroll = () => {
      tick = false;
      const curY = window.scrollY;
      const dy = curY - lastY;
      lastY = curY;
      const rect = sec.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > innerHeight + 80) return;
      const p = (innerHeight - rect.top) / (innerHeight + rect.height);
      sec.style.setProperty("--hx-sy", ((p - 0.5) * 52).toFixed(1));
      if (Math.abs(dy) > 3) {
        const imp = clamp(dy * 0.04, -2.5, 2.5);
        states.forEach((st, i) => {
          st.thetaVel = clamp(st.thetaVel + imp * (1 - i * 0.1), -8, 8);
        });
        wake();
      }
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  }

  measure();
  snapAll();
  addEventListener("resize", measure);
})();

/* ==========================================================================
   05 — THE SHIRTS (.sx) — curved 3D orbital lineup carousel
   ========================================================================== */
(() => {
  const sec = document.getElementById("shirts");
  const stage = document.getElementById("sxStage");
  const ring = document.getElementById("sxRing");
  if (!sec || !stage || !ring) return;

  const SHIRTS = [
    { name: "Black Poplin Shirt",      price: "Rs. 5,499", model: "assets/aura_genze_shirts_assets/model_01_black_shirt.png",        jacket: "assets/Catagory%20thubnail%20cloths/shirts/shirt_1.png?v=5", desc: "Tailored matte-black stretch poplin with structured collar, mother-of-pearl buttons and rolled cuff drape." },
    { name: "Sand Linen Twill",        price: "Rs. 5,799", model: "assets/aura_genze_shirts_assets/model_02_beige_shirt.png",        jacket: "assets/Catagory%20thubnail%20cloths/shirts/shirt_3.png?v=5", desc: "Breathable brushed sand twill cut for relaxed layering with clean chest pocket and curved shirttail hem." },
    { name: "White Oxford Shirt",      price: "Rs. 5,499", model: "assets/aura_genze_shirts_assets/model_03_white_shirt.png",        jacket: "assets/Catagory%20thubnail%20cloths/shirts/shirt_2.png?v=5", desc: "Crisp heavyweight cotton oxford engineered for sharp structure from morning studio sessions to evening wear." },
    { name: "Olive Field Overshirt",   price: "Rs. 5,999", model: "assets/aura_genze_shirts_assets/model_04_olive_shirt.png",        jacket: "assets/aura_genze_shirts_assets/model_04_olive_shirt.png",     desc: "Deep olive cotton gabardine with articulated sleeves, tonal stitching and versatile all-season weight." },
    { name: "Obsidian Pinstripe",      price: "Rs. 6,199", model: "assets/aura_genze_shirts_assets/model_05_black_stripe_shirt.png", jacket: "assets/aura_genze_shirts_assets/model_05_black_stripe_shirt.png", desc: "Vertical chalk-pinstripe weave over obsidian cotton with crisp collar roll and tailored drape." }
  ];

  const N = SHIRTS.length;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const curEl = document.getElementById("sxCur");
  const nameEl = document.getElementById("sxName");
  const priceEl = document.getElementById("sxPrice");
  const dotsWrap = document.getElementById("sxDots");

  SHIRTS.forEach(s => { new Image().src = s.model; });

  const items = SHIRTS.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sx-model";
    b.setAttribute("aria-label", `${s.name}, ${s.price}`);
    b.innerHTML = `<img src="${s.model}" alt="Model wearing ${s.name}" draggable="false">`;
    b.addEventListener("click", () => {
      if (dragging) return;
      const d = mod(i - target + N / 2, N) - N / 2;
      if (Math.abs(d) < 0.25) openQuickView();
      else go(Math.round(d));
    });
    b.addEventListener("focus", () => {
      const d = mod(i - target + N / 2, N) - N / 2;
      if (Math.abs(d) > 0.25) go(Math.round(d));
    });
    ring.appendChild(b);
    return b;
  });

  const dots = SHIRTS.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sx-dot";
    b.setAttribute("aria-label", `Show ${s.name}`);
    b.addEventListener("click", () => {
      const d = mod(i - target + N / 2, N) - N / 2;
      if (Math.abs(d) > 0.25) go(Math.round(d));
    });
    dotsWrap && dotsWrap.appendChild(b);
    return b;
  });

  let target = 2; // start with White Oxford Shirt centered (matches reference)
  let pos = 2;
  let vel = 0;
  let rx = 460;
  let ry = 82;
  let rafId = null;
  let lastT = 0;
  let pointerDown = false;
  let dragging = false;
  let dragStartX = 0;
  let dragStartPos = 2;

  function measure() {
    const w = stage.clientWidth || 1000;
    const h = stage.clientHeight || 480;
    rx = clamp(w * 0.41, 145, 495);
    ry = clamp(h * 0.20, 32, 86);
    render();
  }

  function updateLabels() {
    const idx = mod(Math.round(target), N);
    const it = SHIRTS[idx];
    if (curEl) curEl.textContent = String(idx + 1).padStart(2, "0");
    if (nameEl) nameEl.textContent = it.name;
    if (priceEl) priceEl.textContent = it.price;
    dots.forEach((d, k) => d.classList.toggle("is-on", k === idx));
  }

  function render() {
    const centerIdx = mod(Math.round(pos), N);
    items.forEach((el, i) => {
      const d = mod(i - pos + N / 2, N) - N / 2; // continuous [-2.5 .. +2.5]
      const theta = d * 0.62;
      const x = rx * Math.sin(theta);
      const y = -ry * (1 - Math.cos(theta));
      const s = 1.14 - 0.21 * Math.abs(d) + 0.012 * d * d;
      const z = Math.round(30 - Math.abs(d) * 10);
      const op = Math.abs(d) > 2.02 ? clamp(1 - (Math.abs(d) - 2.02) * 2.4, 0, 1) : 1;
      const br = 1.02 - Math.abs(d) * 0.04;

      el.style.zIndex = z;
      el.style.opacity = op.toFixed(3);
      el.style.filter = `brightness(${br.toFixed(3)})`;
      el.style.transform =
        `translate3d(calc(-50% + ${x.toFixed(1)}px),${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
      el.classList.toggle("is-center", i === centerIdx && Math.abs(d) < 0.35);
    });
  }

  function stepFrame(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    if (!pointerDown) {
      const f = (target - pos) * 115 - vel * 21;
      vel += f * dt;
      pos += vel * dt;
    }
    render();

    if (!pointerDown && Math.abs(target - pos) < 0.0015 && Math.abs(vel) < 0.003) {
      pos = target;
      vel = 0;
      render();
      rafId = null;
    } else {
      rafId = requestAnimationFrame(stepFrame);
    }
  }

  function wake() {
    if (calm) { pos = target; vel = 0; render(); return; }
    if (rafId !== null) return;
    lastT = performance.now();
    rafId = requestAnimationFrame(stepFrame);
  }

  function go(delta) {
    target += delta;
    updateLabels();
    wake();
  }

  function openQuickView() {
    const it = SHIRTS[mod(Math.round(target), N)];
    window.__auraQuickView && window.__auraQuickView(it);
  }

  document.getElementById("sxPrev")?.addEventListener("click", () => go(-1));
  document.getElementById("sxNext")?.addEventListener("click", () => go(1));
  document.getElementById("sxExplore")?.addEventListener("click", openQuickView);

  /* Drag / swipe along curved stage */
  stage.addEventListener("pointerdown", e => {
    if (e.button && e.button !== 0) return;
    pointerDown = true;
    dragging = false;
    dragStartX = e.clientX;
    dragStartPos = pos;
    vel = 0;
  });
  addEventListener("pointermove", e => {
    if (!pointerDown) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 6) dragging = true;
    if (!dragging) return;
    const prev = pos;
    pos = dragStartPos - dx / Math.max(120, rx * 0.56);
    vel = (pos - prev) * 35;
    render();
  });
  function endDrag() {
    if (!pointerDown) return;
    pointerDown = false;
    if (dragging) {
      target = Math.round(pos + clamp(vel * 0.08, -0.45, 0.45));
      updateLabels();
      wake();
      setTimeout(() => { dragging = false; }, 40);
    }
  }
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);

  /* Keyboard arrows when section is active on screen */
  addEventListener("keydown", e => {
    const r = sec.getBoundingClientRect();
    if (!(r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.45)) return;
    if (document.getElementById("cxModal")?.classList.contains("is-open")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft")  { e.preventDefault(); go(-1); }
  });

  /* Scroll-in reveal + orbital glide-in + scroll parallax */
  if (calm || !("IntersectionObserver" in window)) sec.classList.add("is-live");
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        sec.classList.add("is-live");
        pos = target - 0.85;
        wake();
        io.disconnect();
      }
    }), { threshold: 0.2 });
    io.observe(sec);
  }

  if (!calm) {
    let tick = false;
    const syncScroll = () => {
      tick = false;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -80 || r.top > innerHeight + 80) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      sec.style.setProperty("--sx-sy", ((p - 0.5) * 48).toFixed(1));
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(syncScroll); } }, { passive: true });
  }

  measure();
  updateLabels();
  addEventListener("resize", measure);
})();

/* ==========================================================================
   06 — THE TROUSER EDIT (.tx) — curved catenary rail + store turn-to-front
   - Default idle rack shows all 13 hanging cargo trousers in crisp side view
     packed neatly along a 3D wall-mounted curved black steel rod.
   - Moving the cursor onto any trouser parts neighboring hangers along the arc
     (catenary y(u) & slope dy/dx), drives coupled pendulum fabric swing, and
     smoothly swivels that hanger from side angle to full front inspection.
   ========================================================================== */
(() => {
  const sec = document.getElementById("trousers");
  const stage = document.getElementById("txStage");
  const railSvg = document.getElementById("txRailSvg");
  const itemsWrap = document.getElementById("txItems");
  if (!sec || !stage || !railSvg || !itemsWrap) return;

  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const CATALOG = [
    {
      key: "black", name: "Obsidian Black Cargo", swatch: "#19191b", price: "Rs. 6,499",
      front: "assets/aura_genze_trousers_assets/hd/01_black_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/01_black_side.png",
      desc:  "Wide-leg heavyweight cotton twill cargo in deep obsidian black with articulated pleated bellows pockets and tonal hardware."
    },
    {
      key: "cream", name: "Sand Cream Cargo", swatch: "#e7decb", price: "Rs. 6,499",
      front: "assets/aura_genze_trousers_assets/hd/02_cream_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/02_cream_side.png",
      desc:  "Relaxed tailored-drape utility cargo in warm bone cream twill with clean waist pleats, internal drawcord and structured flaps."
    },
    {
      key: "charcoal", name: "Charcoal Slate Cargo", swatch: "#47484a", price: "Rs. 6,499",
      front: "assets/aura_genze_trousers_assets/hd/03_charcoal_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/03_charcoal_side.png",
      desc:  "Washed slate-charcoal cotton weave with double-pleated front, oversized gusseted side pockets and clean wide hem."
    },
    {
      key: "grey", name: "Heather Grey Cargo", swatch: "#96989b", price: "Rs. 6,299",
      front: "assets/aura_genze_trousers_assets/hd/04_light_grey_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/04_light_grey_side.png",
      desc:  "Cool mist-grey brushed twill silhouette combining tailored waistband structure with studio utility pocketing."
    },
    {
      key: "olive", name: "Olive Drab Cargo", swatch: "#4a4d36", price: "Rs. 6,699",
      front: "assets/aura_genze_trousers_assets/hd/05_olive_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/05_olive_side.png",
      desc:  "Military olive garment-dyed cotton cargo built with reinforced pocket bellows, horn button closure and fluid wide cut."
    },
    {
      key: "brown", name: "Espresso Brown Cargo", swatch: "#443730", price: "Rs. 6,699",
      front: "assets/aura_genze_trousers_assets/hd/06_brown_front.png",
      side:  "assets/aura_genze_trousers_assets/hd/06_brown_side.png",
      desc:  "Rich espresso-umber heavy twill cargo featuring sharp waist pleats, brass-toned hardware and architectural leg volume."
    }
  ];

  // 15-hanger gallery distribution matching the curved studio reference corner-to-corner
  const RACK_PATTERN = [0, 2, 0, 3, 1, 4, 4, 1, 4, 5, 0, 3, 2, 1, 0];
  const TROUSERS = RACK_PATTERN.map(ci => CATALOG[ci]);
  const N = TROUSERS.length;

  CATALOG.forEach(c => { new Image().src = c.front; new Image().src = c.side; });

  const curEl = document.getElementById("txCur");
  const nameEl = document.getElementById("txName");
  const priceEl = document.getElementById("txPrice");
  const swatchesWrap = document.getElementById("txSwatches");

  const items = TROUSERS.map((t, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tx-item";
    b.setAttribute("aria-label", `${t.name} (${i + 1} of ${N})`);
    b.innerHTML =
      `<div class="tx-turn">` +
        `<img class="tx-img tx-img-side" src="${t.side}" alt="${t.name} side view" draggable="false">` +
        `<img class="tx-img tx-img-front" src="${t.front}" alt="${t.name} front view" draggable="false">` +
      `</div>` +
      `<span class="tx-floor-shadow" aria-hidden="true"></span>`;
    itemsWrap.appendChild(b);
    return b;
  });

  // 6 bottom color swatches jump straight to the primary showcase hanger of each shade
  const PRIMARY_IDX = [10, 7, 12, 3, 5, 9];
  const swatchBtns = CATALOG.map((c, ci) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tx-swatch";
    b.style.setProperty("--sw", c.swatch);
    b.setAttribute("aria-label", `Inspect ${c.name}`);
    b.addEventListener("click", () => {
      const idx = PRIMARY_IDX[ci];
      setActive(active === idx ? -1 : idx);
    });
    swatchesWrap && swatchesWrap.appendChild(b);
    return b;
  });

  class Spring {
    constructor(v) { this.v = v; this.t = v; this.vel = 0; }
    set(t) { this.t = t; }
    step(dt, k, d) {
      const f = (this.t - this.v) * k - this.vel * d;
      this.vel += f * dt;
      this.v += this.vel * dt;
      return this.v;
    }
    settled(eps = 0.008) { return Math.abs(this.t - this.v) < eps && Math.abs(this.vel) < eps; }
  }

  let stageW = 1000, stageH = 480;
  let x0 = 0, x1 = 1000, yEdge = 28, sag = 56, trouserH = 360;
  let active = -1;
  let lastExplored = 7; // center Cream trouser default for CTA quick-view
  let rafId = null, lastT = 0;
  let leaveTimer = null, switchTimer = null, pendingIdx = null;
  let railDip = new Spring(0);

  const states = TROUSERS.map((_, i) => {
    const u = 0.038 + (i / (N - 1)) * 0.928;
    return {
      uRest: u,
      u: new Spring(u),
      turn: new Spring(0),   // 0 = resting side angle, 1 = turned forward front view
      scale: new Spring(1),
      theta: 0,
      thetaVel: 0,
      turnEl: items[i].querySelector(".tx-turn"),
      sideImg: items[i].querySelector(".tx-img-side"),
      frontImg: items[i].querySelector(".tx-img-front")
    };
  });

  function railY(u, extraDip = 0) {
    const s = sag + extraDip;
    return yEdge + 4 * s * u * (1 - u);
  }
  function railSlope(u, extraDip = 0) {
    const s = sag + extraDip;
    const span = Math.max(1, x1 - x0);
    return (4 * s * (1 - 2 * u)) / span;
  }

  function renderRail(dip = 0) {
    const s = sag + dip;
    const cy = yEdge + 2 * s;
    const midX = (x0 + x1) * 0.5;
    const pipePath = `M ${(x0 - 4).toFixed(1)},${yEdge.toFixed(1)} Q ${midX.toFixed(1)},${cy.toFixed(1)} ${(x1 + 4).toFixed(1)},${yEdge.toFixed(1)}`;
    const glintPath = `M ${x0.toFixed(1)},${(yEdge - 1.7).toFixed(1)} Q ${midX.toFixed(1)},${(cy - 1.7).toFixed(1)} ${x1.toFixed(1)},${(yEdge - 1.7).toFixed(1)}`;
    const shadowPath = `M ${x0.toFixed(1)},${(yEdge + 9).toFixed(1)} Q ${midX.toFixed(1)},${(cy + 12).toFixed(1)} ${x1.toFixed(1)},${(yEdge + 9).toFixed(1)}`;

    railSvg.setAttribute("viewBox", `0 0 ${stageW} ${stageH}`);
    railSvg.innerHTML =
      `<defs>` +
        `<linearGradient id="txPipeGrad" x1="0" y1="0" x2="0" y2="1">` +
          `<stop offset="0%" stop-color="#3c3c40"/>` +
          `<stop offset="32%" stop-color="#19191c"/>` +
          `<stop offset="100%" stop-color="#070709"/>` +
        `</linearGradient>` +
        `<radialGradient id="txFlangeGrad" cx="38%" cy="35%">` +
          `<stop offset="0%" stop-color="#3a3a3f"/>` +
          `<stop offset="65%" stop-color="#17171a"/>` +
          `<stop offset="100%" stop-color="#08080a"/>` +
        `</radialGradient>` +
        `<filter id="txRailShadow" x="-5%" y="-20%" width="110%" height="180%">` +
          `<feGaussianBlur stdDeviation="3.2"/>` +
        `</filter>` +
      `</defs>` +
      `<path d="${shadowPath}" fill="none" stroke="rgba(16,14,12,.16)" stroke-width="7.5" stroke-linecap="round" filter="url(#txRailShadow)"/>` +
      `<path d="${pipePath}" fill="none" stroke="url(#txPipeGrad)" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="${glintPath}" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="1.15" stroke-linecap="round"/>` +
      `<ellipse cx="2" cy="${yEdge.toFixed(1)}" rx="7" ry="12" fill="url(#txFlangeGrad)" stroke="rgba(255,255,255,.16)" stroke-width="0.8"/>` +
      `<ellipse cx="${(stageW - 2).toFixed(1)}" cy="${yEdge.toFixed(1)}" rx="7" ry="12" fill="url(#txFlangeGrad)" stroke="rgba(255,255,255,.16)" stroke-width="0.8"/>`;
  }

  function applyVisuals() {
    const dip = railDip.v;
    const center = (N - 1) * 0.5;
    if (Math.abs(dip) > 0.02 || Math.abs(railDip.vel) > 0.02) renderRail(dip);

    states.forEach((st, i) => {
      const u = clamp(st.u.v, 0.022, 0.978);
      const px = x0 + u * (x1 - x0);
      const py = railY(u, dip);
      const slopeDeg = Math.atan(railSlope(u, dip)) * (180 / Math.PI);
      const tv = clamp(st.turn.v, 0, 1);

      // Gentle amphitheater layering when idle, elevated spotlight when turned front
      const baseZ = 24 - Math.round(Math.abs(i - center));
      const z = i === active ? 46 : (tv > 0.15 ? 36 + Math.round(tv * 8) : baseZ);
      const dim = active < 0 ? 1 : (i === active ? 1.03 : 0.94 - Math.min(0.06, Math.abs(i - active) * 0.01));
      const totalTilt = st.theta + slopeDeg * (0.18 * (1 - tv * 0.65));

      const el = items[i];
      el.style.zIndex = z;
      el.style.filter = `brightness(${dim.toFixed(3)})`;
      el.style.transform =
        `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0) translate(-50%,-2.95%) rotate(${totalTilt.toFixed(2)}deg) scale(${st.scale.v.toFixed(4)})`;

      // Physical 3D hanger swivel around the top hook axis: side (-55deg) -> front (0deg)
      const sideOp = clamp(1 - (tv - 0.16) / 0.42, 0, 1);
      const frontOp = clamp((tv - 0.22) / 0.44, 0, 1);
      const sideYaw = tv * 35;
      const frontYaw = (tv - 1) * 33;

      st.sideImg.style.opacity = sideOp.toFixed(3);
      st.sideImg.style.transform = `rotateY(${sideYaw.toFixed(2)}deg)`;
      st.frontImg.style.opacity = frontOp.toFixed(3);
      st.frontImg.style.transform = `rotateY(${frontYaw.toFixed(2)}deg)`;
      el.classList.toggle("is-active", i === active);
    });
  }

  function stepPhysics(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    railDip.step(dt, 140, 20);
    let moving = !railDip.settled(0.01);

    states.forEach((st, i) => {
      const prevU = st.u.v;
      const prevUVel = st.u.vel;
      const prevTVel = st.turn.vel;

      st.u.step(dt, 118, 18.5);
      st.turn.step(dt, 108, 17);
      st.scale.step(dt, 130, 19.5);

      // Rail sliding acceleration + turn swivel momentum drive physical fabric pendulum
      const uAcc = (st.u.vel - prevUVel) / dt;
      const tAcc = (st.turn.vel - prevTVel) / dt;
      const dxDelta = (st.u.v - prevU) * (x1 - x0);
      const springBack = -22 * st.theta - 4.4 * st.thetaVel;
      const drive = -uAcc * 0.22 - (dxDelta / dt) * 0.0045 + tAcc * 0.038;
      st.thetaVel = clamp(st.thetaVel + (springBack + drive) * dt, -14, 14);
      st.theta = clamp(st.theta + st.thetaVel * dt, -9, 9);

      if (!st.u.settled(0.0004) || !st.turn.settled(0.003) || !st.scale.settled(0.003) ||
          Math.abs(st.theta) > 0.04 || Math.abs(st.thetaVel) > 0.05) {
        moving = true;
      } else {
        st.u.v = st.u.t; st.u.vel = 0;
        st.turn.v = st.turn.t; st.turn.vel = 0;
        st.scale.v = st.scale.t; st.scale.vel = 0;
        st.theta = 0; st.thetaVel = 0;
      }
    });

    applyVisuals();
    if (moving) rafId = requestAnimationFrame(stepPhysics);
    else {
      renderRail(railDip.t);
      rafId = null;
    }
  }

  function wake() {
    if (calm) {
      railDip.v = railDip.t; railDip.vel = 0;
      states.forEach(st => {
        st.u.v = st.u.t; st.u.vel = 0;
        st.turn.v = st.turn.t; st.turn.vel = 0;
        st.scale.v = st.scale.t; st.scale.vel = 0;
        st.theta = 0; st.thetaVel = 0;
      });
      applyVisuals();
      return;
    }
    if (rafId !== null) return;
    lastT = performance.now();
    rafId = requestAnimationFrame(stepPhysics);
  }

  function updateTargets() {
    const span = Math.max(1, x1 - x0);
    // Calculate pocket width in normalized curve space [0..1] based on garment width
    const partU = clamp((trouserH * 0.145) / span, 0.022, 0.068);
    const activePull = active >= 0 ? (trouserH > 320 ? 1.15 : 1.13) : 1;

    railDip.set(active >= 0 ? 2.2 : 0);

    states.forEach((st, i) => {
      if (active < 0) {
        st.u.set(st.uRest);
        st.turn.set(0);
        st.scale.set(1);
      } else if (i === active) {
        // Gentle nudge inward from extreme corners so open front hem clears the studio border
        const edgeNudge = clamp((0.5 - st.uRest) * 0.022, -0.012, 0.012);
        st.u.set(st.uRest + edgeNudge);
        st.turn.set(1);
        st.scale.set(activePull);
      } else {
        const d = i - active;
        const absD = Math.abs(d);
        const dir = d > 0 ? 1 : -1;
        const shift = (partU * 1.35) / (0.85 + 0.58 * (absD - 1));
        st.u.set(clamp(st.uRest + dir * shift, 0.024, 0.976));
        st.turn.set(0);
        st.scale.set(absD === 1 ? 0.965 : 0.985);
      }
    });
  }

  function updateReadout() {
    if (active >= 0) {
      const it = TROUSERS[active];
      if (curEl) curEl.textContent = String(active + 1).padStart(2, "0");
      if (nameEl) nameEl.textContent = it.name;
      if (priceEl) priceEl.textContent = it.price;
      swatchBtns.forEach((b, ci) => b.classList.toggle("is-on", CATALOG[ci].key === it.key));
    } else {
      if (curEl) curEl.textContent = String(N);
      if (nameEl) nameEl.textContent = "Hover rack to turn & inspect";
      if (priceEl) priceEl.textContent = "Rs. 6,299+";
      swatchBtns.forEach(b => b.classList.remove("is-on"));
    }
  }

  function setActive(idx) {
    const next = (idx >= 0 && idx < N) ? idx : -1;
    if (next === active) return;
    const prev = active;
    active = next;
    if (next >= 0) lastExplored = next;

    if (!calm && next >= 0) {
      const kick = prev >= 0 ? Math.sign(next - prev) * 3.4 : 2.6;
      states.forEach((st, i) => {
        if (i === next) st.thetaVel = clamp(st.thetaVel + kick, -11, 11);
        else if (Math.abs(i - next) <= 2) {
          st.thetaVel = clamp(st.thetaVel - Math.sign(i - next) * 2.1, -9, 9);
        }
      });
    }

    updateTargets();
    updateReadout();
    wake();
  }

  function measure() {
    stageW = stage.clientWidth || innerWidth || 1200;
    stageH = stage.clientHeight || 520;
    x0 = 0;
    x1 = stageW;
    yEdge = clamp(stageH * 0.055, 16, 38);
    sag = clamp(stageH * 0.16, 40, 78);
    trouserH = clamp((stageH - yEdge - sag) * 0.80, 215, 445);
    sec.style.setProperty("--tx-h", trouserH.toFixed(1) + "px");
    renderRail(railDip.v);
    updateTargets();
    applyVisuals();
  }

  function zoneFromPointer(clientX) {
    const rect = stage.getBoundingClientRect();
    const span = Math.max(1, x1 - x0);
    const localX = clientX - rect.left;
    const uPtr = clamp((localX - x0) / span, 0, 1);

    // Match closest hanger with subtle stickiness on currently open garment to avoid jitter
    let best = 0, bestDist = Infinity;
    states.forEach((st, i) => {
      const hitU = st.u.v * 0.65 + st.uRest * 0.35;
      let d = Math.abs(uPtr - hitU);
      if (i === active) d *= 0.72;
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }

  stage.addEventListener("pointerenter", e => {
    clearTimeout(leaveTimer);
    clearTimeout(switchTimer);
    pendingIdx = null;
    if (e.pointerType === "touch") return;
    setActive(zoneFromPointer(e.clientX));
  });

  stage.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    clearTimeout(leaveTimer);
    const next = zoneFromPointer(e.clientX);
    if (next === active) {
      clearTimeout(switchTimer);
      pendingIdx = null;
      return;
    }
    if (pendingIdx !== next) {
      clearTimeout(switchTimer);
      pendingIdx = next;
      switchTimer = setTimeout(() => {
        setActive(next);
        pendingIdx = null;
      }, 40);
    }
  });

  stage.addEventListener("pointerleave", e => {
    if (e.pointerType === "touch") return;
    clearTimeout(switchTimer);
    pendingIdx = null;
    leaveTimer = setTimeout(() => setActive(-1), 160);
  });

  items.forEach((el, i) => {
    el.addEventListener("click", e => {
      if (e.detail === 0) return;
      if (matchMedia("(hover:none)").matches) {
        if (active !== i) setActive(i);
        else openQuickView(i);
      } else {
        setActive(i);
        openQuickView(i);
      }
    });
    el.addEventListener("focus", () => setActive(i));
  });

  function openQuickView(idx = active >= 0 ? active : lastExplored) {
    const it = TROUSERS[clamp(idx, 0, N - 1)];
    window.__auraQuickView && window.__auraQuickView({
      name: it.name, price: it.price, desc: it.desc, jacket: it.front
    });
  }

  document.getElementById("txExplore")?.addEventListener("click", () => openQuickView());

  /* Keyboard arrows + Escape when section is active */
  addEventListener("keydown", e => {
    const r = sec.getBoundingClientRect();
    if (!(r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.45)) return;
    if (document.getElementById("cxModal")?.classList.contains("is-open")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); setActive(active < 0 ? 0 : (active + 1) % N); }
    if (e.key === "ArrowLeft")  { e.preventDefault(); setActive(active < 0 ? N - 1 : (active - 1 + N) % N); }
    if (e.key === "Escape" && active >= 0) setActive(-1);
  });

  /* Touch swipe across rack on mobile/tablet */
  let touchX = null, touchY = 0;
  stage.addEventListener("touchstart", e => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (touchX === null || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
      const base = active < 0 ? Math.floor(N / 2) : active;
      setActive(dx < 0 ? Math.min(N - 1, base + 1) : Math.max(0, base - 1));
    }
  }, { passive: true });

  /* Scroll-in reveal + ambient brushed-rail wave rustle */
  if (calm || !("IntersectionObserver" in window)) sec.classList.add("is-live");
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        sec.classList.add("is-live");
        states.forEach((st, i) => {
          st.u.v = clamp(st.uRest + 0.035 + i * 0.004, 0.02, 0.98);
          st.thetaVel = clamp(4.8 - i * 0.25, -8, 8);
        });
        wake();
        io.disconnect();
      }
    }), { threshold: 0.2 });
    io.observe(sec);
  }

  if (!calm) {
    let tick = false, lastY = window.scrollY;
    const syncScroll = () => {
      tick = false;
      const curY = window.scrollY;
      const dy = curY - lastY;
      lastY = curY;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -80 || r.top > innerHeight + 80) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      sec.style.setProperty("--tx-sy", ((p - 0.5) * 44).toFixed(1));
      if (Math.abs(dy) > 4 && active < 0) {
        const imp = clamp(dy * 0.04, -2.5, 2.5);
        states.forEach((st, i) => {
          st.thetaVel = clamp(st.thetaVel + imp * Math.cos((i / N) * Math.PI), -8, 8);
        });
        wake();
      }
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(syncScroll); } }, { passive: true });
  }

  measure();
  updateReadout();
  addEventListener("resize", measure);
})();
