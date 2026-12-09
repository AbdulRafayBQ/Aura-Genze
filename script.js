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
   COLLECTION SHOWCASE MODULE (Interactive Floating Jackets & Model Slide)
   ========================================================================== */
(() => {
  const COLLECTION = [
    {
      name: "Apex Varsity Bomber",
      price: "Rs. 9,499",
      desc: "Heavyweight wool-blend body with chenille crest embroidery, striped rib-knit trim, and snap storm placket.",
      model: "assets/col-model-1.png",
      jacket: "assets/col-jacket-1.png",
      delay: "-0.4s"
    },
    {
      name: "Sandstone Harrington",
      price: "Rs. 7,999",
      desc: "Structured brushed cotton twill with tailored spread collar, metal chest emblem, and smooth zip closure.",
      model: "assets/col-model-2.png",
      jacket: "assets/col-jacket-2.png",
      delay: "-1.9s"
    },
    {
      name: "Alpine Matte Puffer",
      price: "Rs. 10,499",
      desc: "High-loft insulated baffle chambers with detachable storm hood and matte weather-resistant shell.",
      model: "assets/col-model-3.png",
      jacket: "assets/col-jacket-3.png",
      delay: "-3.2s"
    },
    {
      name: "Urban Hooded Shell",
      price: "Rs. 8,999",
      desc: "Signature matte black technical shell featuring layered scuba hood, utility chest pocket, and ribbed cuffs.",
      model: "assets/col-model-4.png",
      jacket: "assets/col-jacket-4.png",
      delay: "-1.1s"
    },
    {
      name: "Aura Apex Windbreaker",
      price: "Rs. 8,499",
      desc: "Architectural storm-grey and obsidian colorblock shell engineered with breathable mesh lining.",
      model: "assets/col-model-5.png",
      jacket: "assets/col-jacket-5.png",
      delay: "-2.7s"
    },
    {
      name: "Obsidian Field Jacket",
      price: "Rs. 9,299",
      desc: "Tailored stand-collar silhouette with tonal Aura crest, concealed placket, and articulated sleeves.",
      model: "assets/col-model-6.png",
      jacket: "assets/col-jacket-6.png",
      delay: "-4.1s"
    }
  ];

  const section = document.getElementById("collections");
  if (!section) return;

  const rackLeft = document.getElementById("csRackLeft");
  const rackRight = document.getElementById("csRackRight");
  const centerEl = document.getElementById("csCenter");
  const viewport = document.getElementById("csModelViewport");
  const pill = document.getElementById("csPill");
  const pillName = document.getElementById("csPillName");
  const pillPrice = document.getElementById("csPillPrice");
  const pillBtn = document.getElementById("csPillBtn");
  const curEl = document.getElementById("csCur");
  const prevBtn = document.getElementById("csPrev");
  const nextBtn = document.getElementById("csNext");
  const scrollCue = document.getElementById("csScrollCue");

  const modal = document.getElementById("csModal");
  const modalBackdrop = document.getElementById("csModalBackdrop");
  const modalClose = document.getElementById("csModalClose");
  const modalImg = document.getElementById("csModalImg");
  const modalTitle = document.getElementById("csModalTitle");
  const modalPrice = document.getElementById("csModalPrice");
  const modalDesc = document.getElementById("csModalDesc");
  const addToBagBtn = document.getElementById("csAddToBag");
  const cartBadge = document.querySelector(".nav .badge");

  const total = COLLECTION.length;
  let activeIndex = 3; // Default: Urban Hooded Shell (matches reference composition)
  let currentLayer = null;
  let pillTimer = null;
  let slideTimer = null;
  let cartCount = 0;

  // Preload all model & jacket images for instant zero-flicker swaps
  COLLECTION.forEach(item => {
    const m = new Image(); m.src = item.model;
    const j = new Image(); j.src = item.jacket;
  });

  // Build 3 left + 3 right jacket cards
  const cards = COLLECTION.map((item, idx) => {
    const slot = document.createElement("div");
    slot.className = "cs-j-slot";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cs-j-card";
    btn.setAttribute("aria-label", `Preview model wearing ${item.name}, ${item.price}`);
    btn.setAttribute("aria-pressed", idx === activeIndex ? "true" : "false");
    btn.style.setProperty("--float-delay", item.delay);

    btn.innerHTML = `
      <span class="cs-j-tooltip" aria-hidden="true"><b>${item.name}</b><span>Try On</span></span>
      <span class="cs-j-shadow" aria-hidden="true"></span>
      <span class="cs-j-float">
        <span class="cs-j-visual">
          <img src="${item.jacket}" alt="${item.name}" draggable="false">
        </span>
      </span>
      <span class="cs-j-active-dot" aria-hidden="true">WEARING</span>
    `;

    btn.addEventListener("click", () => {
      if (idx === activeIndex) return;
      const dir = idx > activeIndex ? 1 : -1;
      selectPiece(idx, dir);
    });

    slot.appendChild(btn);
    if (idx < 3) rackLeft.appendChild(slot);
    else rackRight.appendChild(slot);
    return btn;
  });

  function createModelLayer(item) {
    const layer = document.createElement("div");
    layer.className = "cs-model-layer";
    const img = document.createElement("img");
    img.src = item.model;
    img.alt = `Model wearing ${item.name}`;
    img.draggable = false;
    layer.appendChild(img);
    return layer;
  }

  function updateUI(idx, animatePill) {
    const item = COLLECTION[idx];
    cards.forEach((btn, i) => {
      const isAct = i === idx;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });

    curEl.textContent = String(idx + 1).padStart(2, "0");

    if (!animatePill) {
      pillName.textContent = item.name;
      pillPrice.textContent = item.price;
      return;
    }

    clearTimeout(pillTimer);
    pill.classList.add("is-updating");
    pillTimer = setTimeout(() => {
      pillName.textContent = item.name;
      pillPrice.textContent = item.price;
      pill.classList.remove("is-updating");
    }, 180);
  }

  function selectPiece(nextIdx, dir) {
    const wrapped = ((nextIdx % total) + total) % total;
    if (wrapped === activeIndex && currentLayer) return;

    const item = COLLECTION[wrapped];
    const prevLayer = currentLayer;

    viewport.style.setProperty("--dir", String(dir));
    centerEl.classList.add("is-sliding");
    clearTimeout(slideTimer);
    slideTimer = setTimeout(() => centerEl.classList.remove("is-sliding"), 520);

    // Clean any previously leaving layers so rapid clicks stay crisp
    viewport.querySelectorAll(".cs-model-layer.is-leave").forEach(el => el.remove());

    if (prevLayer) {
      prevLayer.classList.remove("is-enter");
      prevLayer.classList.add("is-leave");
      const removePrev = () => { if (prevLayer.parentNode) prevLayer.remove(); };
      prevLayer.addEventListener("animationend", removePrev, { once: true });
      setTimeout(removePrev, 560);
    }

    const nextLayer = createModelLayer(item);
    nextLayer.classList.add("is-enter");
    viewport.appendChild(nextLayer);
    currentLayer = nextLayer;

    activeIndex = wrapped;
    updateUI(activeIndex, true);
  }

  // Initial mount without entry slide
  currentLayer = createModelLayer(COLLECTION[activeIndex]);
  viewport.appendChild(currentLayer);
  updateUI(activeIndex, false);

  // Prev / Next arrow buttons
  prevBtn.addEventListener("click", () => selectPiece(activeIndex - 1, -1));
  nextBtn.addEventListener("click", () => selectPiece(activeIndex + 1, 1));

  // Scroll cue smoothly centers the section
  scrollCue.addEventListener("click", e => {
    e.preventDefault();
    selectPiece(activeIndex + 1, 1);
  });

  // Keyboard arrows when collection section is in viewport
  window.addEventListener("keydown", e => {
    if (modal.classList.contains("is-open")) {
      if (e.key === "Escape") closeModal();
      return;
    }
    const rect = section.getBoundingClientRect();
    const inView = rect.top < window.innerHeight * 0.55 && rect.bottom > window.innerHeight * 0.45;
    if (!inView) return;
    if (e.key === "ArrowRight") selectPiece(activeIndex + 1, 1);
    if (e.key === "ArrowLeft") selectPiece(activeIndex - 1, -1);
  });

  // Touch swipe on center stage
  let touchX = null, touchY = 0;
  section.addEventListener("pointerdown", e => {
    if (e.target.closest("button,a")) return;
    touchX = e.clientX;
    touchY = e.clientY;
  });
  window.addEventListener("pointerup", e => {
    if (touchX === null) return;
    const dx = e.clientX - touchX;
    const dy = e.clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      selectPiece(activeIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
  });
  window.addEventListener("pointercancel", () => { touchX = null; });

  // Subtle GPU-damped studio mouse parallax
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (!reduceMotion && finePointer) {
    let targetX = 0, targetY = 0, curX = 0, curY = 0, rafId = null;
    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      section.style.setProperty("--px", curX.toFixed(2) + "px");
      section.style.setProperty("--py", curY.toFixed(2) + "px");
      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };
    section.addEventListener("pointermove", e => {
      const r = section.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      targetX = nx * -16;
      targetY = ny * -10;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
    section.addEventListener("pointerleave", () => {
      targetX = 0; targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
  }

  // Quick-View Modal interactions
  function openModal() {
    const item = COLLECTION[activeIndex];
    modalImg.src = item.jacket;
    modalImg.alt = item.name;
    modalTitle.textContent = item.name;
    modalPrice.textContent = item.price;
    modalDesc.textContent = item.desc;
    addToBagBtn.querySelector("span").textContent = "ADD TO BAG";
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }
  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  pill.addEventListener("click", openModal);
  pillBtn.addEventListener("click", e => { e.stopPropagation(); openModal(); });
  modalClose.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", closeModal);

  modal.querySelectorAll(".cs-size").forEach(btn => {
    btn.addEventListener("click", () => {
      modal.querySelectorAll(".cs-size").forEach(s => s.classList.remove("is-selected"));
      btn.classList.add("is-selected");
    });
  });

  addToBagBtn.addEventListener("click", () => {
    cartCount += 1;
    if (cartBadge) {
      cartBadge.textContent = String(cartCount);
      cartBadge.parentElement?.setAttribute("aria-label", `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`);
    }
    addToBagBtn.querySelector("span").textContent = "ADDED TO BAG ✓";
    setTimeout(closeModal, 650);
  });
})();
