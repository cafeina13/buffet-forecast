// Colour palettes. Loaded in <head> right after site-config.js so the page never flashes
// in the wrong colours. Visitors get SITE_CONFIG.theme. The team can open a switcher by
// adding ?tema to the URL; their choice is kept in this browser only (localStorage).
(function () {
  "use strict";

  // Every palette sets the same tokens. css/style.css only ever uses these names.
  //   bg / bg-alt      page and alternate section background
  //   surface          cards, panels
  //   ink / mute       main and secondary text
  //   line             borders, rules
  //   accent           brand colour for buttons, highlights, bars
  //   on-accent        text on top of accent
  //   accent-text      accent that is readable as text on bg (darker when accent is light)
  //   accent-soft      tinted fills (ranges, selected rows)
  //   inv-*            inverted sections (dark band on light palettes, light band on dark)
  //   accent-inv       accent that is readable on inv-bg
  //   banner-bg / banner-ink   the always-visible "yarı sentetik veri" strip
  const PALETTES = {
    b: {
      label: "B: siyah + termal kırmızı",
      bg: "#f3f4f2", "bg-alt": "#ffffff", surface: "#ffffff", ink: "#1b1d1e", mute: "#5a6064", line: "#d7dbd8",
      accent: "#cf2a1f", "on-accent": "#ffffff", "accent-text": "#c0271d", "accent-soft": "#f6d0cb",
      "inv-bg": "#1b1d1e", "inv-surface": "#26292b", "inv-ink": "#f3f4f2", "inv-mute": "#b5bbb8", "inv-line": "#3b3f41", "accent-inv": "#ff7d70",
      "banner-bg": "#1b1d1e", "banner-ink": "#f3f4f2",
    },
    dark: {
      label: "Gece mutfağı (koyu)",
      bg: "#121314", "bg-alt": "#18191b", surface: "#1f2123", ink: "#eceeec", mute: "#a2a9a6", line: "#33373a",
      accent: "#ff5f50", "on-accent": "#1a0b09", "accent-text": "#ff7d70", "accent-soft": "#4a211d",
      "inv-bg": "#eceeec", "inv-surface": "#ffffff", "inv-ink": "#161718", "inv-mute": "#4f5559", "inv-line": "#cfd3d1", "accent-inv": "#c0271d",
      "banner-bg": "#ff5f50", "banner-ink": "#1a0b09",
    },
    e: {
      label: "E: kâğıt + fosforlu + tükenmez",
      bg: "#e6e7e3", "bg-alt": "#ffffff", surface: "#ffffff", ink: "#161718", mute: "#5b5f62", line: "#cfd2cd",
      accent: "#2346b8", "on-accent": "#ffffff", "accent-text": "#2346b8", "accent-soft": "#ffe86b",
      "inv-bg": "#161718", "inv-surface": "#232527", "inv-ink": "#f4f4f1", "inv-mute": "#b9bcb8", "inv-line": "#3a3d3f", "accent-inv": "#ffe86b",
      "banner-bg": "#ffe86b", "banner-ink": "#161718",
    },
    d: {
      label: "D: lacivert + safran",
      bg: "#f2f4f6", "bg-alt": "#ffffff", surface: "#ffffff", ink: "#102a43", mute: "#4e6378", line: "#d6dfe8",
      accent: "#f0a202", "on-accent": "#2e1f00", "accent-text": "#8f5b00", "accent-soft": "#fbe6b0",
      "inv-bg": "#102a43", "inv-surface": "#183654", "inv-ink": "#f2f4f6", "inv-mute": "#a9bccf", "inv-line": "#2b4a69", "accent-inv": "#f6b73c",
      "banner-bg": "#102a43", "banner-ink": "#f2f4f6",
    },
  };

  const KEY = "traycast-theme";
  const KEY_CUSTOM = "traycast-theme-custom";
  const KEY_PANEL = "traycast-theme-panel";
  const root = document.documentElement;
  const cfg = window.SITE_CONFIG || {};
  const fallback = PALETTES[cfg.theme] ? cfg.theme : "b";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };

  // --- colour helpers for the custom palette -------------------------------------------
  const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbToHex = (r) => "#" + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => rgbToHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
  const lum = (h) => {
    const c = hexToRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const readableOn = (bg) => (contrast(bg, "#ffffff") >= contrast(bg, "#111111") ? "#ffffff" : "#111111");
  // Darken or lighten the accent until it reads as text on the background (WCAG 4.5:1).
  const textSafe = (accent, bg) => {
    let c = accent;
    const towards = lum(bg) > 0.4 ? "#000000" : "#ffffff";
    for (let i = 0; i < 20 && contrast(c, bg) < 4.5; i++) c = mix(c, towards, 0.1);
    return c;
  };

  // Three picked colours become a full palette.
  function derive(c) {
    const dark = lum(c.bg) < 0.2;
    const surface = dark ? mix(c.bg, "#ffffff", 0.06) : mix(c.bg, "#ffffff", 0.7);
    return {
      label: "Özel",
      bg: c.bg, "bg-alt": dark ? mix(c.bg, "#ffffff", 0.03) : mix(c.bg, "#ffffff", 0.5), surface,
      ink: c.ink, mute: mix(c.ink, c.bg, 0.38), line: mix(c.ink, c.bg, 0.82),
      accent: c.accent, "on-accent": readableOn(c.accent), "accent-text": textSafe(c.accent, c.bg),
      "accent-soft": mix(c.accent, c.bg, 0.78),
      "inv-bg": c.ink, "inv-surface": mix(c.ink, c.bg, 0.1), "inv-ink": c.bg, "inv-mute": mix(c.bg, c.ink, 0.3),
      "inv-line": mix(c.ink, c.bg, 0.22), "accent-inv": textSafe(c.accent, c.ink),
      "banner-bg": c.ink, "banner-ink": c.bg,
    };
  }

  function readCustom() {
    try {
      const c = JSON.parse(store.get(KEY_CUSTOM) || "null");
      if (c && /^#[0-9a-f]{6}$/i.test(c.bg) && /^#[0-9a-f]{6}$/i.test(c.ink) && /^#[0-9a-f]{6}$/i.test(c.accent)) return c;
    } catch (e) { /* ignore */ }
    return { bg: PALETTES.b.bg, ink: PALETTES.b.ink, accent: PALETTES.b.accent };
  }

  function apply(name) {
    const p = name === "custom" ? derive(readCustom()) : PALETTES[name] || PALETTES[fallback];
    for (const [k, v] of Object.entries(p)) if (k !== "label") root.style.setProperty("--" + k, v);
    root.dataset.theme = name;
    root.style.colorScheme = lum(p.bg) < 0.2 ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = p["banner-bg"];
  }

  // Team choices apply only while the switcher has been opened in this browser.
  const params = new URLSearchParams(location.search);
  if (params.has("tema")) store.set(KEY_PANEL, "1");
  const teamMode = store.get(KEY_PANEL) === "1";
  const saved = store.get(KEY);
  const current = teamMode && saved && (saved === "custom" || PALETTES[saved]) ? saved : fallback;
  apply(current);

  // Motion is on unless the visitor asked for less. If js/motion.js never runs (blocked or
  // failed), drop the flag so content hidden for its entrance animation becomes visible.
  if (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("motion");
    setTimeout(() => { if (!root.classList.contains("motion-ready")) root.classList.remove("motion"); }, 3000);
  }

  // --- switcher panel (team only) ------------------------------------------------------
  function buildPanel() {
    if (!teamMode) return;
    const panel = document.createElement("aside");
    panel.className = "theme-panel";
    panel.setAttribute("aria-label", "Palet seçici (yalnızca ekip)");
    const opts = Object.entries(PALETTES).map(([k, p]) =>
      `<label class="tp-opt"><input type="radio" name="tp" value="${k}"><span class="tp-sw" style="--a:${p.bg};--b:${p.ink};--c:${p.accent}"></span>${p.label}${k === fallback ? " <em>(varsayılan)</em>" : ""}</label>`).join("");
    const c = readCustom();
    panel.innerHTML = `
      <button type="button" class="tp-toggle" aria-expanded="true">Palet</button>
      <div class="tp-body">
        <p class="tp-title">Palet seçici <span>yalnızca ekip görür</span></p>
        <div class="tp-opts">${opts}
          <label class="tp-opt"><input type="radio" name="tp" value="custom"><span class="tp-sw tp-custom"></span>Özel</label>
        </div>
        <div class="tp-custom-row" hidden>
          <label>Arka plan <input type="color" data-k="bg" value="${c.bg}"></label>
          <label>Yazı <input type="color" data-k="ink" value="${c.ink}"></label>
          <label>Vurgu <input type="color" data-k="accent" value="${c.accent}"></label>
          <p class="tp-code"></p>
        </div>
        <p class="tp-note">Herkes için değiştirmek: <code>js/site-config.js</code> içinde <code>theme</code>.</p>
        <button type="button" class="tp-close">Seçiciyi kapat, varsayılana dön</button>
      </div>`;
    document.body.appendChild(panel);

    const customRow = panel.querySelector(".tp-custom-row");
    const code = panel.querySelector(".tp-code");
    const showCode = () => { const k = readCustom(); code.textContent = `bg ${k.bg} · yazı ${k.ink} · vurgu ${k.accent}`; };
    const select = (name) => {
      panel.querySelectorAll('input[name="tp"]').forEach((r) => { r.checked = r.value === name; });
      customRow.hidden = name !== "custom";
      if (name === "custom") showCode();
    };
    select(current);
    panel.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "tp") { store.set(KEY, t.value); apply(t.value); select(t.value); }
    });
    panel.querySelectorAll('input[type="color"]').forEach((inp) => inp.addEventListener("input", () => {
      const k = readCustom(); k[inp.dataset.k] = inp.value;
      store.set(KEY_CUSTOM, JSON.stringify(k)); store.set(KEY, "custom");
      apply("custom"); select("custom");
    }));
    panel.querySelector(".tp-toggle").addEventListener("click", (e) => {
      const open = panel.classList.toggle("is-min");
      e.currentTarget.setAttribute("aria-expanded", String(!open));
    });
    panel.querySelector(".tp-close").addEventListener("click", () => {
      store.del(KEY_PANEL); store.del(KEY);
      apply(fallback); panel.remove();
      if (params.has("tema")) { params.delete("tema"); history.replaceState(null, "", location.pathname + (params.size ? "?" + params : "") + location.hash); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildPanel);
  else buildPanel();
})();
