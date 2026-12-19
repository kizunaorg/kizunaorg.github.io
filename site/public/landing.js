// Kizuna landing page: the cord between the two screens, the library filter, the reader demo and
// the paragraph meters. Everything works without animation; GSAP only adds motion.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- The cord: from the marked paragraph on the phone to the same one on Windows ----
  const pair = $(".pair");
  const path = $(".cord path");
  function drawCord() {
    const a = $('[data-cord="a"]'), b = $('[data-cord="b"]');
    if (!pair || !a || !b) return;
    const box = pair.getBoundingClientRect();
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const fa = $(".phone").getBoundingClientRect(), fb = $(".desk").getBoundingClientRect();
    const stacked = fa.right > fb.left && fb.right > fa.left;
    let d;
    if (stacked) {
      // Phone above the window: drop down the right-hand margin.
      const x1 = ra.right - box.left + 6, y1 = ra.top + ra.height / 2 - box.top;
      const x2 = rb.right - box.left + 6, y2 = rb.top + rb.height / 2 - box.top;
      const out = Math.max(x1, x2) + 24;
      d = `M${x1},${y1} C${out},${y1} ${out},${y2} ${x2},${y2}`;
    } else {
      const x1 = ra.right - box.left + 8, y1 = ra.top + ra.height / 2 - box.top;
      const x2 = rb.left - box.left - 8, y2 = rb.top + rb.height / 2 - box.top;
      const mid = (x1 + x2) / 2, sag = Math.abs(x2 - x1) * 0.18;
      d = `M${x1},${y1} C${mid},${y1 + sag} ${mid},${y2 + sag} ${x2},${y2}`;
    }
    path.setAttribute("d", d);
  }
  drawCord();
  addEventListener("resize", drawCord);
  document.fonts?.ready.then(drawCord);

  // ---- Library filter ----
  const tabs = $$(".tabs [role=tab]");
  const books = $$(".shelf li");
  function filter(kind) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.filter === kind)));
    const shown = [];
    books.forEach((b) => {
      const on = kind === "all" || b.dataset.kind === kind;
      b.hidden = !on;
      if (on) shown.push(b);
    });
    if (window.gsap && !reduce()) gsap.fromTo(shown, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.04, ease: "power2.out" });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => filter(t.dataset.filter));
    t.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus();
      filter(next.dataset.filter);
    });
  });

  // ---- Reader demo ----
  const reader = $("[data-reader]");
  const defaults = { theme: "paper", font: "serif", size: 19, lh: 1.6 };
  const state = { ...defaults };
  function apply() {
    reader.className = `reader ${state.theme}${state.font === "sans" ? " sans" : ""}`;
    reader.style.setProperty("--size", `${state.size}px`);
    reader.style.setProperty("--lh", String(state.lh));
    $$("[data-theme]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.theme === state.theme)));
    $$("[data-font]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.font === state.font)));
    $('[data-set="size"]').value = state.size;
    $('[data-set="lh"]').value = state.lh;
    $('[data-out="size"]').textContent = `${state.size} px`;
    $('[data-out="lh"]').textContent = Number(state.lh).toFixed(1);
  }
  $$("[data-theme]").forEach((b) => b.addEventListener("click", () => { state.theme = b.dataset.theme; apply(); }));
  $$("[data-font]").forEach((b) => b.addEventListener("click", () => { state.font = b.dataset.font; apply(); }));
  $('[data-set="size"]').addEventListener("input", (e) => { state.size = Number(e.target.value); apply(); });
  $('[data-set="lh"]').addEventListener("input", (e) => { state.lh = Number(e.target.value); apply(); });
  $("[data-reset]").addEventListener("click", () => { Object.assign(state, defaults); apply(); });
  apply();

  // ---- Motion (GSAP) ----
  function reduce() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function motion() {
    if (!window.gsap) return document.documentElement.classList.remove("motion");
    gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
    drawCord();
    const mm = gsap.matchMedia();

    mm.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 861px)" }, (ctx) => {
      if (!ctx.conditions.motion) return;

      // Opening: the title rises, the screens settle, then the cord is tied between them.
      SplitText.create(".open h1", {
        type: "lines", autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, { y: 36, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }),
      });
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".lede, .actions", { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.35)
        .from(".phone", { y: 40, autoAlpha: 0, rotation: -3, duration: 0.9 }, 0.45)
        .from(".desk", { y: 40, autoAlpha: 0, duration: 0.9 }, 0.55)
        .from(".cord path", { drawSVG: "0%", duration: 1.1, ease: "power2.inOut" }, 1.2)
        .from(".page p.mark", { backgroundColor: "rgba(184,50,42,0)", boxShadow: "none", duration: 0.5, stagger: 0.35 }, 1.2);

      // Print: the art eases into place as it scrolls by.
      gsap.fromTo(".print img", { scale: 1.08 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".print", start: "top bottom", end: "bottom top", scrub: true } });

      // Section headings rise once.
      gsap.utils.toArray("main section:not(.open) h2").forEach((h) => {
        gsap.from(h, { y: 28, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 85%", once: true } });
      });
      ScrollTrigger.batch(".shelf li", { start: "top 90%", once: true, onEnter: (els) => gsap.from(els, { y: 24, autoAlpha: 0, stagger: 0.06, duration: 0.6, ease: "power2.out" }) });

      // Precision: both meters move together as the section scrolls (pinned on wide screens).
      const fills = $$("[data-fill]"), nums = $$("[data-num]");
      const st = { pct: 0 };
      gsap.to(st, {
        pct: 1, ease: "none",
        scrollTrigger: { trigger: ".exact", start: "top 75%", end: "bottom 35%", scrub: 0.4 },
        onUpdate: () => {
          const n = Math.max(1, Math.round(st.pct * 118));
          fills.forEach((f) => (f.style.width = `${(n / 118) * 100}%`));
          nums.forEach((b) => (b.textContent = `Paragraph ${n} of 118`));
        },
      });

      gsap.from(".platform", { y: 24, autoAlpha: 0, stagger: 0.1, duration: 0.7, ease: "power2.out", scrollTrigger: { trigger: ".platforms", start: "top 90%", once: true } });
    });

    // Without motion: the meters show the finished state.
    mm.add("(prefers-reduced-motion: reduce)", () => {
      $$("[data-fill]").forEach((f) => (f.style.width = "35%"));
      $$("[data-num]").forEach((b) => (b.textContent = "Paragraph 41 of 118"));
    });

    document.documentElement.classList.remove("motion");
    // Images and fonts change the layout after this: measure again once they're in.
    addEventListener("load", () => { drawCord(); ScrollTrigger.refresh(); });
  }
  // Scripts are deferred, so the page is parsed by now: start before images finish loading.
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", motion);
  else motion();
})();
