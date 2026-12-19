// Kizuna landing page: the cord between the two screens, the library filter, the reader demo and
// the paragraph meters. Everything works without animation; GSAP only adds motion.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- The two screens: the real reader, scaled to fit; scroll one and the other follows ----
  // Positions are kept the way Kizuna's sync keeps them: a paragraph, plus how far into it.
  const pair = $(".pair");
  const path = $(".cord path");
  const devices = $$("[data-kz]").map((root) => ({
    root,
    page: $(".kz-page", root),
    paras: $$(".kz-page article p", root),
    frame: root.parentElement,
    expect: -1, // a scrollTop this script set, so its own scroll event isn't passed back
  }));
  const [phone, desk] = devices;
  let here = 3; // "Have some wine," on first view

  function fit() {
    for (const d of devices) {
      const w = d.frame.clientWidth, h = d.frame.clientHeight;
      if (!w || !h) continue;
      // The phone is a phone: 360 px wide. The window keeps the desktop layout, down to 560 px.
      const logical = d === phone ? 360 : Math.min(900, Math.max(560, w / 0.85));
      const s = w / logical;
      d.root.style.setProperty("--s", String(s));
      d.root.style.setProperty("--w", `${logical}px`);
      d.root.style.setProperty("--h", `${h / s}px`);
    }
  }

  // First paragraph still on screen, and how far it has scrolled past the top (0..1).
  // The line is just under the top bar, so the shared paragraph never hides behind it.
  const LINE = 72;
  const start = (d, i) => (i === 0 ? 0 : d.paras[i].offsetTop - LINE);
  function anchor(d) {
    const top = d.page.scrollTop;
    for (let i = 0; i < d.paras.length; i++) {
      const p = d.paras[i], end = p.offsetTop + p.offsetHeight - LINE;
      if (end > top) return { i, f: Math.max(0, (top - start(d, i)) / (end - start(d, i))) };
    }
    return { i: d.paras.length - 1, f: 0 };
  }
  function goTo(d, i, f) {
    const p = d.paras[i], s0 = start(d, i), end = p.offsetTop + p.offsetHeight - LINE;
    const max = d.page.scrollHeight - d.page.clientHeight;
    const y = Math.round(Math.min(max, Math.max(0, s0 + f * (end - s0))));
    if (Math.abs(d.page.scrollTop - y) < 1) return;
    d.expect = y;
    d.page.scrollTop = y;
  }
  const atEnd = (d) => d.page.scrollTop + d.page.clientHeight >= d.page.scrollHeight - 2;
  function show(d) {
    // As in the app: the first visible paragraph out of all of them, 100 at the end.
    const i = anchor(d).i;
    const pct = atEnd(d) ? 100 : Math.min(100, Math.trunc((i / (d.paras.length - 1)) * 100));
    $$("[data-pct]", d.root).forEach((e) => (e.textContent = `${pct}%`));
    $$("[data-pct-n]", d.root).forEach((e) => (e.textContent = String(pct)));
    $("[data-rail]", d.root).style.setProperty("--p", `${pct}%`);
  }
  function mark(i) {
    devices.forEach((d) => d.paras.forEach((p, n) => p.classList.toggle("here", n === i)));
    here = i;
  }

  // The cord runs from the shared paragraph on one screen to the same one on the other, kept
  // inside each screen when the paragraph is partly scrolled out.
  function drawCord() {
    if (!pair || !path || !phone) return;
    const box = pair.getBoundingClientRect();
    const [a, b] = devices.map((d) => {
      const r = d.paras[here].getBoundingClientRect(), f = d.frame.getBoundingClientRect();
      const y = Math.min(f.bottom - 14, Math.max(f.top + 14, r.top + Math.min(r.height, 60) / 2));
      return { r, f, y: y - box.top };
    });
    const stacked = a.f.right > b.f.left && b.f.right > a.f.left;
    let d;
    if (stacked) {
      // Phone above the window: drop down the right-hand margin.
      const x1 = a.f.right - box.left - 10, x2 = b.f.right - box.left - 10;
      const out = Math.max(x1, x2) + 36;
      d = `M${x1},${a.y} C${out},${a.y} ${out},${b.y} ${x2},${b.y}`;
    } else {
      const x1 = Math.min(a.r.right, a.f.right - 10) - box.left, x2 = Math.max(b.r.left, b.f.left + 10) - box.left;
      const mid = (x1 + x2) / 2, sag = Math.abs(x2 - x1) * 0.18;
      d = `M${x1},${a.y} C${mid},${a.y + sag} ${mid},${b.y + sag} ${x2},${b.y}`;
    }
    path.setAttribute("d", d);
  }

  let frame = 0;
  function follow(from) {
    const { i, f } = anchor(from);
    for (const d of devices) if (d !== from) goTo(d, i, f);
    if (i !== here) mark(i);
    devices.forEach(show);
    drawCord();
  }
  devices.forEach((d) => {
    d.page.addEventListener("scroll", () => {
      const mine = d.expect >= 0 && Math.abs(d.page.scrollTop - d.expect) <= 1;
      d.expect = -1;
      if (mine) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => follow(d));
    }, { passive: true });

    // A tap shows or hides that screen's bars, as in the app.
    let down = null;
    d.page.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY, t: d.page.scrollTop }));
    d.page.addEventListener("click", (e) => {
      if (down && (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || Math.abs(d.page.scrollTop - down.t) > 4)) return;
      if (getSelection()?.toString()) return;
      d.root.classList.toggle("bars");
    });
    d.page.addEventListener("keydown", (e) => {
      if (e.key === "Enter") d.root.classList.toggle("bars");
    });

    $("[data-top]", d.root)?.addEventListener("click", () => d.page.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }));

    // The seek slider: drag along it to move through the chapter.
    const rail = $("[data-rail]", d.root);
    const seek = (e) => {
      const r = rail.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      goTo(d, Math.round(t * (d.paras.length - 1)), 0);
      d.expect = -1;
      follow(d);
    };
    rail.addEventListener("pointerdown", (e) => { rail.setPointerCapture(e.pointerId); seek(e); });
    rail.addEventListener("pointermove", (e) => { if (rail.hasPointerCapture(e.pointerId)) seek(e); });
  });

  // A bookmark set on one device shows on the other.
  const marks = $$("[data-bookmark]");
  marks.forEach((b) => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    marks.forEach((m) => {
      m.setAttribute("aria-pressed", String(on));
      m.setAttribute("aria-label", on ? "Remove the bookmark" : "Bookmark this chapter");
    });
  }));

  // The strip's clock shows the visitor's own time, like the app's.
  const clock = () => {
    const t = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
    $$("[data-clock]").forEach((e) => (e.textContent = t));
  };
  clock();
  setInterval(clock, 30_000);

  function layout() {
    if (!phone) return;
    fit();
    goTo(phone, here, 0);
    goTo(desk, here, 0);
    mark(here);
    devices.forEach(show);
    drawCord();
  }
  layout();
  // On a resize, keep the shared paragraph in view.
  addEventListener("resize", () => { if (phone) { here = anchor(phone).i; layout(); } });
  addEventListener("scroll", drawCord, { passive: true });
  document.fonts?.ready.then(layout);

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
    layout();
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
        .from(".kz p.here", { backgroundColor: "rgba(184,50,42,0)", boxShadow: "none", duration: 0.5, stagger: 0.35 }, 1.2);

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
    addEventListener("load", () => { layout(); ScrollTrigger.refresh(); });
  }
  // Scripts are deferred, so the page is parsed by now: start before images finish loading.
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", motion);
  else motion();
})();
