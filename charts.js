'use strict';
/* Kakebo - grafici in SVG/HTML, senza librerie esterne */

function donutSVG(slices, topText, bottomText) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const R = 70, C = 2 * Math.PI * R;
  let off = 0;
  const arcs = slices.map(s => {
    const len = total > 0 ? (s.value / total) * C : 0;
    const gap = slices.length > 1 ? Math.min(1.5, len / 2) : 0;
    const el = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${s.color}" stroke-width="28"
      stroke-dasharray="${Math.max(len - gap, 0)} ${C - Math.max(len - gap, 0)}" stroke-dashoffset="${-off}"
      transform="rotate(-90 100 100)"/>`;
    off += len;
    return el;
  }).join('');
  return `<svg viewBox="0 0 200 200" class="donut" role="img" aria-label="Composizione delle spese">
    <circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--track)" stroke-width="28"/>
    ${arcs}
    <text x="100" y="94" text-anchor="middle" class="dt1">${esc(topText)}</text>
    <text x="100" y="116" text-anchor="middle" class="dt2">${esc(bottomText)}</text>
  </svg>`;
}

function shortMoney(v) {
  if (v >= 1000) return (Math.round(v / 100) / 10).toString().replace('.', ',') + 'k';
  return String(Math.round(v));
}

/** months: [{key, fixed, variable, total, income}] ; showIncome: bool */
function trendSVG(months, avg, showIncome) {
  const W = 360, H = 260, pl = 40, pr = 10, pt = 18, pb = 28;
  const pw = W - pl - pr, ph = H - pt - pb;
  const n = months.length;
  let max = 0;
  for (const m of months) { max = Math.max(max, m.total, showIncome ? m.income : 0); }
  if (max <= 0) max = 1;
  // scala "tonda": 4 intervalli con passo 1, 2, 2,5, 5 o 10 per una potenza di dieci
  const raw = (max * 1.05) / 4, pw10 = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / pw10;
  const top = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pw10 * 4;
  const y = v => pt + ph - (v / top) * ph;
  const slot = pw / n, bw = Math.min(slot * 0.62, 26);
  const x = i => pl + slot * i + slot / 2;

  let g = '';
  for (let t = 0; t <= 4; t++) {
    const v = (top / 4) * t, yy = y(v);
    g += `<line x1="${pl}" x2="${W - pr}" y1="${yy}" y2="${yy}" class="grid"/>
          <text x="${pl - 5}" y="${yy + 3}" text-anchor="end" class="ax">${shortMoney(v)}</text>`;
  }
  let bars = '', pts = [], inc = [], labels = '';
  const every = n > 14 ? 2 : 1;
  months.forEach((m, i) => {
    const hv = (m.variable / top) * ph, hf = (m.fixed / top) * ph;
    bars += `<rect x="${x(i) - bw / 2}" y="${y(m.fixed)}" width="${bw}" height="${hf}" fill="var(--c-fixed)" rx="2"/>`;
    bars += `<rect x="${x(i) - bw / 2}" y="${y(m.fixed + m.variable)}" width="${bw}" height="${hv}" fill="var(--c-var)" rx="2"/>`;
    pts.push([x(i), y(m.total)]);
    if (showIncome && m.income > 0) inc.push([x(i), y(m.income)]);
    if (i % every === 0) labels += `<text x="${x(i)}" y="${H - 9}" text-anchor="middle" class="ax">${MONTHS_SHORT[+m.key.slice(5) - 1]}</text>`;
  });
  const line = (arr, col) => arr.length < 1 ? '' :
    `<polyline points="${arr.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` +
    arr.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${col}"/>`).join('');
  const ay = y(avg);
  return `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Andamento mensile delle spese">
    ${g}${bars}
    <line x1="${pl}" x2="${W - pr}" y1="${ay}" y2="${ay}" class="avg"/>
    <text x="${W - pr}" y="${ay - 4}" text-anchor="end" class="ax">media ${shortMoney(avg)}</text>
    ${line(pts, 'var(--ink)')}${line(inc, '#30D158')}${labels}
  </svg>`;
}

/** Colonne del budget: si "illuminano" in base alla percentuale di spesa. rows: [{name, icon, color, budget, spent}] */
function budgetColumnsHTML(rows) {
  const cols = rows.map(r => {
    const pct = r.budget > 0 ? (r.spent / r.budget) * 100 : 0;
    const sc = statusColor(pct);
    const h = Math.min(pct, 100);
    const glow = Math.min(pct, 100) / 100;
    return `<div class="col">
      <div class="cpct" style="color:${sc}">${Math.round(pct)}%</div>
      <div class="ctrack" style="--tc:${r.color}">
        <div class="cfill" data-h="${h}" style="height:0;background:linear-gradient(to top, ${sc}99, ${sc});box-shadow:0 0 ${Math.round(glow * 16)}px ${sc}${pct > 0 ? '' : '00'}"></div>
      </div>
      <div class="cname">${r.icon ? esc(r.icon) + '<br>' : ''}${esc(r.name)}</div>
    </div>`;
  }).join('');
  return `<div class="cols">${cols}</div>`;
}

function animateColumns() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.cfill').forEach(f => { f.style.height = f.dataset.h + '%'; });
  }));
}
