// Charts for the "how it works" page, drawn from data/demo.json (written by olculu.train).
(function () {
  "use strict";
  const nf = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
  // One fixed decimal in tables and cards, so "46,0 t" sits next to "65,5 t".
  const nf1 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct1 = (x) => "%" + nf1.format(x * 100);
  const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
  const pct = (x) => "%" + nf.format(x * 100);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function riskChart(m) {
    const pts = m.risk_curve.map((p) => ({ x: p.stockout_rate * 100, y: p.waste_kg / 1000, r: p.risk }));
    const chef = { x: m.chef.stockout_rate * 100, y: m.chef.waste_kg / 1000 };
    const W = 760, H = 420, L = 70, R = 48, T = 20, B = 60;
    const xmax = Math.ceil(Math.max(...pts.map((p) => p.x), chef.x) / 5) * 5;
    const ymax = Math.ceil(Math.max(...pts.map((p) => p.y), chef.y) / 20) * 20;
    const sx = (x) => L + (x / xmax) * (W - L - R);
    const sy = (y) => H - B - (y / ymax) * (H - T - B);
    let g = "";
    for (let x = 0; x <= xmax; x += 5) {
      g += `<line x1="${sx(x)}" x2="${sx(x)}" y1="${T}" y2="${H - B}" style="stroke:var(--line)"/>`;
      g += `<text x="${sx(x)}" y="${H - B + 22}" text-anchor="middle" font-size="14" style="fill:var(--mute)">%${x}</text>`;
    }
    for (let y = 0; y <= ymax; y += 20) {
      g += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}" style="stroke:var(--line)"/>`;
      g += `<text x="${L - 10}" y="${sy(y) + 5}" text-anchor="end" font-size="14" style="fill:var(--mute)">${y} t</text>`;
    }
    g += `<text x="${(L + W - R) / 2}" y="${H - 12}" text-anchor="middle" font-size="14" style="fill:var(--ink)">Servis edilen yemeklerin tükenen payı (ek pişirme sonrası)</text>`;
    g += `<text x="18" y="${(T + H - B) / 2}" text-anchor="middle" font-size="14" style="fill:var(--ink)" transform="rotate(-90 18 ${(T + H - B) / 2})">Üretim fazlası (ton)</text>`;
    g += `<polyline fill="none" style="stroke:var(--ink)" stroke-width="3" points="${pts.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")}"/>`;
    pts.forEach((p) => {
      g += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="7" style="fill:var(--ink)"><title>Risk ayarı %${nf0.format(p.r * 100)}: ${nf.format(p.y)} t atık, tükenen yemek payı %${nf.format(p.x)}</title></circle>`;
      g += `<text x="${sx(p.x) + 10}" y="${sy(p.y) - 10}" font-size="13" style="fill:var(--ink)">%${nf0.format(p.r * 100)}</text>`;
    });
    g += `<circle cx="${sx(chef.x)}" cy="${sy(chef.y)}" r="10" style="fill:var(--accent)"><title>Simüle şef: ${nf.format(chef.y)} t atık, tükenen yemek payı %${nf.format(chef.x)}</title></circle>`;
    g += `<text x="${sx(chef.x) + 14}" y="${sy(chef.y) + 5}" font-size="14" font-weight="700" style="fill:var(--accent-text)">Klasik plan</text>`;
    document.getElementById("risk-chart").innerHTML =
      `<svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="legend"><span class="lg-model">Model; etiket: hedeflenen risk (talebin önerilen toplam miktarı aşma olasılığı)</span><span class="lg-chef">Simüle şefin klasik planı</span></div>`;

    // The same evaluation in a table, with the meal-level view: a meal counts if any dish ran out.
    const rows = [["Simüle şef", m.chef]].concat(
      m.risk_curve.filter((c) => [0.2, 0.1, 0.05].includes(c.risk)).map((c) => [`Model, %${nf0.format(c.risk * 100)} risk`, c]));
    document.getElementById("risk-table").innerHTML = `<table class="data-table">
      <thead><tr><th></th><th>Üretim fazlası</th><th>Talebin planı aştığı yemek servisleri</th><th>Ek pişirmeye rağmen tükenen yemekler</th><th>En az bir yemeği biten öğünler</th></tr></thead>
      <tbody>${rows.map(([name, c]) => `<tr><th>${name}</th><td>${nf1.format(c.waste_kg / 1000)} t</td><td>${pct1(c.plan_short_rate)}</td><td>${pct1(c.stockout_rate)}</td><td>${pct1(c.services_with_stockout)}</td></tr>`).join("")}</tbody>
    </table>`;

    const c20 = m.risk_curve.find((c) => c.risk === 0.2);
    const c10 = m.risk_curve.find((c) => c.risk === 0.1);
    // Wording follows the data: say "more" or "fewer" from the numbers, never assume a direction.
    const wasteDiff = (c) => {
      const d = 1 - c.waste_kg / m.chef.waste_kg;
      return d >= 0 ? `%${nf0.format(d * 100)} daha az` : `%${nf0.format(-d * 100)} daha fazla`;
    };
    const mealsVsChef = (c) => (c.services_with_stockout <= m.chef.services_with_stockout ? "daha düşük" : "daha yüksek");
    document.getElementById("risk-note").textContent =
      `Denge gerçek: %20 ayarında model şeften ${wasteDiff(c20)} atık üretiyor; en az bir yemeği biten öğün payı şeften ${mealsVsChef(c20)} (${pct(c20.services_with_stockout)} / şef ${pct(m.chef.services_with_stockout)}). %10 ayarında atık şefe yakın (${wasteDiff(c10)}) ve yemek bitmesi belirgin biçimde daha az (en az bir yemeği biten öğün payı ${pct(c10.services_with_stockout)}). Bu rakamlar yarı sentetik veriden gelir; ölçüm sonucu değildir.`;
  }

  function guestCards(m) {
    const g = m.guest;
    const card = (step, value, text) =>
      `<div class="card"><p class="step">${step}</p><p class="stat">${nf1.format(value)}</p><p>${text}</p></div>`;
    document.getElementById("guest-cards").innerHTML =
      card("OTELDE KONAKLAYAN MİSAFİR × ÖĞÜNÜN ORTALAMA ORANI", g.mae_in_house_times_meal_rate, "kişi ortalama mutlak hata; en basit kural") +
      card("ÖN BÜRO KURALI × ÖĞÜNÜN ORTALAMA ORANI", g.mae_presence_rule_times_meal_rate, "kişi ortalama mutlak hata; model yok") +
      card("ÖN BÜRO KURALI + MODEL (ÖĞRENİLEN: MAÇ, TEMA GECESİ)", g.mae_full, "kişi ortalama mutlak hata; şefin ekranındaki tahmin");
    document.getElementById("occ-only").textContent = nf.format(g.mae_occupancy_only);
  }

  function neighbourList(d) {
    const items = Object.values(d.dishes).filter((dish) => dish.new).map((dish) =>
      `<li><b>${esc(dish.name)}</b> <span class="muted">(${esc(dish.ingredients.join(", "))})</span><br>→ ${dish.neighbours.map(esc).join(" · ")}</li>`);
    document.getElementById("map-chart").innerHTML = `<ul class="neighbour-list">${items.join("")}</ul>`;
  }

  fetch("data/demo.json").then((r) => r.json()).then((d) => {
    document.getElementById("record").textContent = d.record;
    riskChart(d.metrics);
    guestCards(d.metrics);
    neighbourList(d);
  }).catch(() => {
    document.getElementById("risk-chart").textContent = "Grafik yüklenemedi.";
  });
})();
