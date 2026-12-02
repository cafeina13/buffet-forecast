// Page motion: scroll reveals, headline word rise, the service-day line, the sticky AI story,
// the typed explanation and the header state. Nothing moves when the visitor asks for reduced
// motion; js/theme.js adds the "motion" class to <html> only when motion is allowed.
(function () {
  "use strict";
  const root = document.documentElement;
  const motion = root.classList.contains("motion");
  root.classList.add("motion-ready");

  // Header: thinner, with a rule, once the page has scrolled. Its height is shared as --top-h
  // so anchors and sticky parts stop below it.
  const top = document.querySelector("[data-top]");
  if (top) {
    const onScroll = () => top.classList.toggle("is-scrolled", window.scrollY > 8);
    const measure = () => root.style.setProperty("--top-h", top.offsetHeight + "px");
    onScroll(); measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    // The header shrinks once the page scrolls; re-measure whenever its size changes, or
    // anything pinned under it (the demo's risk bar) would leave a gap.
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(top);
    else window.addEventListener("resize", measure);
    if (document.fonts) document.fonts.ready.then(measure);
  }

  // Inner pages without hand-placed reveals (not the chef's screen, which re-renders).
  if (!document.body.classList.contains("demo-page")) {
    document.querySelectorAll("main .section-head > h1, main .section-head > h2").forEach((h) => {
      if (!h.hasAttribute("data-reveal")) h.dataset.reveal = "mask";
    });
    document.querySelectorAll("main .chart-card, main .card, main .prototype-note, main .section-head > .lead, main .section-head > .eyebrow").forEach((el) => {
      if (!el.hasAttribute("data-reveal")) el.dataset.reveal = "";
    });
  }

  // Headline: each word rises out of its own mask.
  if (motion) {
    document.querySelectorAll("[data-split]").forEach((h) => {
      let i = 0;
      const wrap = (node) => {
        const outer = document.createElement("span");
        outer.className = "split-word";
        const inner = document.createElement("span");
        inner.style.setProperty("--i", i++);
        inner.appendChild(node);
        outer.appendChild(inner);
        return outer;
      };
      const label = h.textContent;
      const parts = [];
      [...h.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            parts.push(/^\s+$/.test(w) ? document.createTextNode(" ") : wrap(document.createTextNode(w)));
          });
        } else parts.push(wrap(n.cloneNode(true)));
      });
      h.textContent = "";
      parts.forEach((p) => h.appendChild(p));
      h.setAttribute("aria-label", label);
    });
  }

  // Reveal on scroll, with a short stagger between siblings.
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  if (motion && "IntersectionObserver" in window) {
    reveals.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute("data-reveal"));
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 4) * 90 + "ms");
    });
    // A fully clipped heading has no visible area, so the observer would never see it:
    // masked elements are watched through their parent instead.
    const watched = new Map();
    reveals.forEach((el) => {
      const target = el.dataset.reveal === "mask" ? el.parentElement : el;
      if (!watched.has(target)) watched.set(target, []);
      watched.get(target).push(el);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        watched.get(e.target).forEach((el) => el.classList.add("in"));
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    watched.forEach((_, target) => io.observe(target));
  } else reveals.forEach((el) => el.classList.add("in"));

  // Service-day line: fills with scroll progress; dots turn on as the line passes them.
  const steps = [...document.querySelectorAll("[data-steps]")];
  function updateSteps() {
    const vh = window.innerHeight;
    steps.forEach((s) => {
      const r = s.getBoundingClientRect();
      const p = motion ? Math.max(0, Math.min(1, (vh * 0.72 - r.top) / (r.height + vh * 0.2))) : 1;
      s.style.setProperty("--p", p.toFixed(3));
      const items = [...s.children];
      items.forEach((li, i) => li.classList.toggle("passed", p > 0 && p >= i / items.length));
    });
  }
  if (steps.length) {
    updateSteps();
    if (motion) {
      let ticking = false;
      window.addEventListener("scroll", () => {
        if (!ticking) { ticking = true; requestAnimationFrame(() => { updateSteps(); ticking = false; }); }
      }, { passive: true });
      window.addEventListener("resize", updateSteps);
    }
  }

  // AI story: the step in the middle of the screen lights up its part of the diagram.
  document.querySelectorAll("[data-story]").forEach((story) => {
    const stepEls = [...story.querySelectorAll("[data-step]")];
    const nodes = [...story.querySelectorAll("[data-node]")];
    const lit = { 0: [0], 1: [0, 1], 2: [0, 1, 2], 3: [0, 1, 2, 3] };
    const setStep = (n) => {
      stepEls.forEach((s) => s.classList.toggle("now", Number(s.dataset.step) === n));
      nodes.forEach((nd) => {
        const k = Number(nd.dataset.node);
        nd.classList.toggle("on", lit[n].includes(k));
        nd.classList.toggle("now", k === n);
      });
    };
    // The active step is worked out from the scroll position on every frame (not from
    // observer events), so a fast scroll and a quick reversal can never leave it behind.
    let current = -1;
    const pick = () => {
      const mid = window.innerHeight * 0.5;
      let best = 0, bestDist = Infinity;
      stepEls.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best !== current) { current = best; setStep(Number(stepEls[best].dataset.step)); }
    };
    pick();
    let queued = false;
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); }); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  });

  // Photo band: the photo drifts a little slower than the page (subtle parallax).
  const parallax = [...document.querySelectorAll("[data-parallax]")];
  if (motion && parallax.length) {
    let queued = false;
    const drift = () => {
      queued = false;
      const vh = window.innerHeight;
      parallax.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const progress = (r.top + r.height / 2 - vh / 2) / vh;   // -1 … 1 while on screen
        img.style.setProperty("--py", (progress * -50).toFixed(1) + "px");
      });
    };
    drift();
    window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(drift); } }, { passive: true });
  }

  // The model's explanation types itself out once, when it comes into view.
  document.querySelectorAll("[data-type]").forEach((el) => {
    if (!motion || !("IntersectionObserver" in window)) return;
    const full = el.textContent.trim();
    const sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = full;
    const shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    const caret = document.createElement("span");
    caret.className = "caret";
    caret.setAttribute("aria-hidden", "true");
    el.textContent = "";
    el.append(sr, shown, caret);
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      let i = 0;
      const tick = () => {
        i += 2;
        shown.textContent = full.slice(0, i);
        if (i < full.length) setTimeout(tick, 24);
        else setTimeout(() => caret.remove(), 1600);
      };
      tick();
    }, { threshold: 0.6 });
    io.observe(el);
  });
})();
