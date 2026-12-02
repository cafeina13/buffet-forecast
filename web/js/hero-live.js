// Home page: plays the 29 June dinner service in the hero panel. The quantities and refill
// times are the model's plan at 10 % risk as shown on the chef's screen (demo.html, same day);
// arrivals follow the demo's match-night profile. Without motion the panel shows the end state.
(function () {
  "use strict";
  const panel = document.getElementById("live");
  if (!panel || !document.documentElement.classList.contains("motion")) return;

  const START = 19 * 60, LENGTH = 150;           // 19:00–21:30
  const GUESTS = 568;
  const PROFILE = [13.4, 16.5, 17.1, 14.9, 10.9, 6.8, 4.5, 5.7, 6.8, 3.6]; // % per 15 min, match night
  const SPEED = 10;                               // service minutes per second
  const HOLD = 3200;                              // pause on the finished service, ms
  const nf = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
  const hhmm = (m) => `${String(Math.floor((START + m) / 60)).padStart(2, "0")}:${String((START + m) % 60).padStart(2, "0")}`;

  const sum = PROFILE.reduce((a, b) => a + b, 0);
  const cum = [0];
  PROFILE.forEach((p) => cum.push(cum[cum.length - 1] + p / sum));
  const arrivedShare = (t) => {
    const i = Math.min(9, Math.floor(t / 15));
    return cum[i] + (cum[i + 1] - cum[i]) * Math.min(1, (t - i * 15) / 15);
  };

  const clock = panel.querySelector("[data-clock]");
  const guests = panel.querySelector("[data-guests]");
  const bars = [...panel.querySelectorAll("[data-arrivals] span")];
  const eventEl = panel.querySelector("[data-event]");
  const play = panel.querySelector("[data-play]");
  const dishes = [...panel.querySelectorAll("[data-dish]")].map((li) => ({
    li,
    name: li.querySelector(".ld-name").textContent,
    unit: li.dataset.unit,
    total: Number(li.dataset.total),
    events: li.dataset.events.split(",").map((e) => e.split(":").map(Number)),
    placedEl: li.querySelector("[data-placed]"),
    fill: li.querySelector(".ld-fill"),
  }));

  let t = 0, last = 0, running = true, visible = true, holdUntil = 0, raf = 0;

  function say(text) {
    eventEl.textContent = text;
    eventEl.classList.remove("pop");
    void eventEl.offsetWidth;
    eventEl.classList.add("pop");
  }

  function render(prev) {
    clock.textContent = hhmm(Math.floor(t));
    guests.textContent = Math.round(GUESTS * arrivedShare(t));
    const slot = Math.min(9, Math.floor(t / 15));
    bars.forEach((b, i) => {
      b.classList.toggle("on", i < slot || t >= LENGTH);
      b.classList.toggle("now", i === slot && t < LENGTH);
    });
    const fired = [];
    dishes.forEach((d) => {
      const placed = d.events.filter(([m]) => m <= t).reduce((a, [, q]) => a + q, 0);
      d.placedEl.textContent = nf.format(placed);
      d.fill.style.setProperty("--f", (placed / d.total).toFixed(3));
      d.events.forEach(([m, q]) => {
        if (m > 0 && m > prev && m <= t) {
          fired.push(`${hhmm(m)} ${d.name} +${nf.format(q)} ${d.unit}`);
          d.li.classList.add("is-refill");
          setTimeout(() => d.li.classList.remove("is-refill"), 1400);
        }
      });
    });
    if (fired.length) say(`Tahmini tazeleme: ${fired.join(", ")}`);
  }

  function reset() {
    t = 0;
    render(-1);
    say("19:00 Servis başladı, ilk tepsiler büfede");
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!running || !visible) { last = now; return; }
    if (holdUntil) {
      if (now < holdUntil) return;
      holdUntil = 0; reset(); last = now; return;
    }
    const prev = t;
    t = Math.min(LENGTH, t + ((now - last) / 1000) * SPEED);
    last = now;
    if (Math.floor(t) !== Math.floor(prev) || t === LENGTH) render(prev);
    if (t >= LENGTH) { say("21:30 Servis bitti"); holdUntil = now + HOLD; }
  }

  play.hidden = false;
  play.addEventListener("click", () => {
    running = !running;
    play.textContent = running ? "Duraklat" : "Oynat";
    play.setAttribute("aria-pressed", String(!running));
  });
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { visible = e[0].isIntersecting && !document.hidden; }, { threshold: 0.2 }).observe(panel);
  }
  reset();
  last = performance.now();
  raf = requestAnimationFrame(frame);
})();
