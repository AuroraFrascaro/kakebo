'use strict';
/* Kakebo - interfaccia */

const ui = {
  tab: 'spese', page: null, accId: null,
  mSpese: thisMonth(), mBudget: thisMonth(), mChart: thisMonth(),
  chartMode: 'comp', compKind: 'all', compGroup: 'cat',
  trendN: 12, trendCat: '', budgetMode: 'groups'
};

const TABS = [['spese', 'Spese', '🧾'], ['fisse', 'Fisse', '🔁'], ['budget', 'Budget', '🎯'], ['grafici', 'Grafici', '📊'], ['altro', 'Altro', '⚙️']];

/* ---------- componenti ---------- */

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 2200);
}

const header = (title, right = '') => `<h1><span>${esc(title)}</span>${right}</h1>`;

const monthSwitch = key => `<div class="mswitch">
  <button data-a="mprev" data-k="${key}" aria-label="Mese precedente">‹</button><b>${mTitle(ui[key])}</b>
  <button data-a="mnext" data-k="${key}" aria-label="Mese successivo">›</button></div>`;

const seg = (k, opts) => `<div class="seg">${opts.map(([v, label]) =>
  `<button class="${String(ui[k]) === String(v) ? 'on' : ''}" data-a="seg" data-k="${k}" data-v="${v}">${label}</button>`).join('')}</div>`;

function row(o) {
  return `<div class="row"${o.a ? ` data-a="${o.a}" data-id="${esc(o.id || '')}"` : ''}>
    <div class="ico" style="background:${o.color || '#8e8e93'}2e">${o.icon || '❔'}</div>
    <div class="rmain"><div class="rt">${esc(o.title)}</div>${o.sub ? `<div class="rs">${esc(o.sub)}</div>` : ''}</div>
    <div class="rr">${o.right || ''}${o.a ? '<span class="chev">›</span>' : ''}</div></div>`;
}

function progress(name, icon, color, budget, spent) {
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const sc = statusColor(pct), left = budget - spent;
  return `<div class="pr"><div class="spread"><b>${icon ? esc(icon) + ' ' : ''}${esc(name)}</b>${budget > 0 ? `<b style="color:${sc}">${Math.round(pct)}%</b>` : ''}</div>
    ${budget > 0 ? `<div class="bar"><i style="width:${Math.min(pct, 100)}%;background:${sc}"></i></div>` : ''}
    <div class="spread small muted"><span>Speso ${eur(spent)}</span>
    <span class="${budget > 0 && left < 0 ? 'bad' : ''}">${budget > 0 ? (left >= 0 ? 'Restano ' + eur(left) : 'Sforato di ' + eur(-left)) : 'Nessun budget'}</span></div></div>`;
}

const paymentOptions = sel => Object.entries(PAYMENTS).map(([k, p]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${p.icon} ${p.title}</option>`).join('');

/* ---------- fogli (finestre modali) ---------- */

function sheet(title, body, opts = {}) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet"><div class="shead2"><button class="lnk" data-s="cancel">Annulla</button><b>${esc(title)}</b>
    <button class="lnk strong" data-s="save">${opts.saveLabel || 'Salva'}</button></div><div class="sbody">${body}</div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', ev => {
    if (ev.target === ov) { close(); return; }
    const b = ev.target.closest('[data-s]');
    if (!b) return;
    if (b.dataset.s === 'cancel') close();
    else if (b.dataset.s === 'save') {
      if (opts.onSave && opts.onSave(ov) === false) return;
      save(); close(); render();
    }
  });
  if (opts.onMount) opts.onMount(ov, close);
  return ov;
}
const val = (ov, name) => ov.querySelector(`[name=${name}]`).value;

/* ---------- schermata Spese ---------- */

const views = {};

views.spese = () => {
  const mk = ui.mSpese, es = monthEntries(mk);
  const vars = es.filter(e => !e.isFixed);
  const fix = es.filter(e => e.isFixed).sort((a, b) => (a.date < b.date ? -1 : 1));
  const total = sum(es), income = incomeTotal(mk), budget = S.settings.budget || 0, rem = budget - total;
  const sc = statusColor(budget > 0 ? (total / budget) * 100 : 0);

  let h = header('Spese') + monthSwitch('mSpese');
  h += `<div class="card">
    <div class="spread"><div><div class="small muted">Speso nel mese</div><div class="big">${eur(total)}</div></div>
    ${budget > 0 ? `<div class="right"><div class="small muted">${rem >= 0 ? 'Ti restano' : 'Sforato di'}</div><div class="mid ${rem >= 0 ? 'good' : 'bad'}">${eur(Math.abs(rem))}</div></div>` : ''}</div>
    ${budget > 0 ? `<div class="bar"><i style="width:${Math.min((total / budget) * 100, 100)}%;background:${sc}"></i></div>` : ''}
    <div class="spread small muted"><span>🔁 Fisse ${eur(sum(fix))}</span><span>🛒 Variabili ${eur(sum(vars))}</span></div>
    <div class="row" data-a="income" style="margin-top:8px;border-top:1px solid var(--line);border-bottom:0">
      <div class="rmain">⬇️ Entrate</div><div class="rr">${eur(income)}<span class="chev">›</span></div></div>
    ${income > 0 ? `<div class="spread small"><span class="muted">${income - total >= 0 ? 'Risparmio del mese' : 'Sei sotto di'}</span>
      <b class="${income - total >= 0 ? 'good' : 'bad'}">${eur(Math.abs(income - total))}</b></div>` : ''}
  </div>`;

  if (!vars.length) h += `<div class="empty">Nessuna spesa registrata in questo mese.<br>Tocca + per aggiungerne una.</div>`;
  const byDay = {};
  vars.slice().reverse().forEach(e => { (byDay[e.date] = byDay[e.date] || []).push(e); });
  Object.keys(byDay).sort().reverse().forEach(d => {
    const items = byDay[d];
    h += `<div class="shead"><span>${dTitle(d)}</span><span>${eur(sum(items))}</span></div><div class="card list">`;
    h += items.map(e => {
      const c = cat(e.categoryId);
      return row({ a: 'editExpense', id: e.ref, icon: c ? c.icon : '❔', color: c ? c.color : '', title: e.title,
        sub: [e.note ? (c ? c.name : '') : '', PAYMENTS[e.payment].title].filter(Boolean).join(' · '), right: eur(e.amount) });
    }).join('') + '</div>';
  });
  if (fix.length) {
    h += `<div class="shead"><span>Spese fisse del mese</span><span>${eur(sum(fix))}</span></div><div class="card list">`;
    h += fix.map(e => {
      const c = cat(e.categoryId);
      return row({ icon: c ? c.icon : '❔', color: c ? c.color : '', title: e.title,
        sub: `Il ${+e.date.slice(8)} del mese · ${PAYMENTS[e.payment].title}`, right: eur(e.amount) });
    }).join('') + '</div>';
  }
  return h + `<button class="fab" data-a="addExpense" aria-label="Aggiungi spesa">+</button>`;
};

function expenseSheet(id) {
  const ex = id ? S.expenses.find(e => e.id === id) : null;
  const defDate = ui.mSpese === thisMonth() ? todayKey() : ui.mSpese + '-01';
  let grp = ex ? ((cat(ex.categoryId) || {}).group || 'survival') : 'survival';
  let sel = ex ? ex.categoryId : null;
  const body = `
    <div class="amountbox"><span>€</span><input name="amount" inputmode="decimal" placeholder="0,00" autocomplete="off" value="${ex ? amountStr(ex.amount) : ''}"></div>
    <div class="lbl">Categoria</div><div class="chips" id="gchips"></div><div class="catgrid" id="cgrid"></div>
    <div class="form">
      <label>Data<input type="date" name="date" value="${ex ? ex.date : defDate}"></label>
      <label>Pagamento<select name="payment">${paymentOptions(ex ? ex.payment : S.settings.lastPayment)}</select></label>
      <label>Nota<input name="note" placeholder="Facoltativa" value="${esc(ex ? ex.note : '')}"></label>
    </div>${ex ? '<button class="danger" data-x="del">Elimina spesa</button>' : ''}`;
  sheet(ex ? 'Modifica spesa' : 'Nuova spesa', body, {
    onMount(ov, close) {
      const draw = () => {
        $('#gchips', ov).innerHTML = GROUP_PICK_ORDER.map(g =>
          `<button class="chip${g === grp ? ' on' : ''}" style="${g === grp ? 'background:' + GROUPS[g].color : ''}" data-g="${g}">${GROUPS[g].title}</button>`).join('');
        $('#cgrid', ov).innerHTML = catsOfGroup(grp).map(c =>
          `<button class="cat${c.id === sel ? ' on' : ''}" style="--cc:${c.color}" data-c="${c.id}"><b>${esc(c.icon)}</b>${esc(c.name)}</button>`).join('');
      };
      draw();
      ov.addEventListener('click', ev => {
        const g = ev.target.closest('[data-g]'); if (g) { grp = g.dataset.g; draw(); }
        const c = ev.target.closest('[data-c]'); if (c) { sel = c.dataset.c; draw(); }
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare questa spesa?')) {
          S.expenses = S.expenses.filter(e => e.id !== id); save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const amt = parseAmount(val(ov, 'amount'));
      if (!(amt > 0)) { toast('Inserisci un importo'); return false; }
      const category = sel || (catsOfGroup(grp)[0] || {}).id || null;
      const data = { amount: amt, date: val(ov, 'date') || todayKey(), note: val(ov, 'note').trim(), categoryId: category, payment: val(ov, 'payment') };
      if (ex) Object.assign(ex, data); else S.expenses.push(Object.assign({ id: uid() }, data));
      S.settings.lastPayment = data.payment;
    }
  });
}

function incomeSheet(mk) {
  const body = `<div class="lbl">Entrate di ${mTitle(mk)}</div><div class="form">${S.incomeSources.map(s => {
    const cur = S.incomes.find(i => i.month === mk && i.sourceId === s.id);
    return `<label>${esc(s.name)}<input name="src_${s.id}" inputmode="decimal" placeholder="0" value="${cur ? amountStr(cur.amount) : ''}"></label>`;
  }).join('')}</div>
  <div class="note">Lascia vuoto ciò che non c'è questo mese.</div>
  <button class="secondary" data-x="copy">Copia dal mese precedente</button>`;
  sheet('Entrate', body, {
    onMount(ov) {
      ov.addEventListener('click', ev => {
        if (!ev.target.closest('[data-x=copy]')) return;
        const prev = mAdd(mk, -1);
        S.incomeSources.forEach(s => {
          const p = S.incomes.find(i => i.month === prev && i.sourceId === s.id);
          if (p) ov.querySelector(`[name=src_${s.id}]`).value = amountStr(p.amount);
        });
      });
    },
    onSave(ov) {
      S.incomeSources.forEach(s => {
        const v = parseAmount(val(ov, 'src_' + s.id)) || 0;
        const cur = S.incomes.find(i => i.month === mk && i.sourceId === s.id);
        if (v > 0) { if (cur) cur.amount = v; else S.incomes.push({ id: uid(), sourceId: s.id, month: mk, amount: v }); }
        else if (cur) S.incomes = S.incomes.filter(i => i !== cur);
      });
    }
  });
}

/* ---------- schermata Fisse ---------- */

views.fisse = () => {
  const m = thisMonth();
  const act = S.recurrings.filter(r => recurringActive(r, m)).sort((a, b) => a.day - b.day);
  const ina = S.recurrings.filter(r => !recurringActive(r, m)).sort((a, b) => (a.start < b.start ? 1 : -1));
  const rowOf = r => {
    const c = cat(r.categoryId);
    return row({ a: 'editFixed', id: r.id, icon: c ? c.icon : '❔', color: c ? c.color : '', title: r.name,
      sub: `Il ${r.day} del mese · da ${mTitle(r.start)}${r.end ? ' a ' + mTitle(r.end) : ''} · ${PAYMENTS[r.payment].title}`, right: eur(r.amount) });
  };
  let h = header('Spese fisse', '<button class="addbtn" data-a="addFixed">+ Aggiungi</button>');
  h += `<div class="card"><div class="spread"><span>Totale fisso mensile</span><span class="mid">${eur(act.reduce((s, r) => s + r.amount, 0))}</span></div></div>
    <div class="note" style="margin-top:-6px">Le spese fisse si applicano da sole a ogni mese. Se cambi un importo scegli da quale mese vale: i mesi passati restano invariati.</div>`;
  h += `<div class="shead"><span>Attive</span></div>`;
  h += act.length ? `<div class="card list">${act.map(rowOf).join('')}</div>` : `<div class="empty">Nessuna spesa fissa.<br>Aggiungi affitto, abbonamenti, bollette…</div>`;
  if (ina.length) h += `<div class="shead"><span>Terminate o future</span></div><div class="card list">${ina.map(rowOf).join('')}</div>`;
  return h;
};

function fixedSheet(id) {
  const r = id ? S.recurrings.find(x => x.id === id) : null;
  const cats = S.categories.filter(c => c.group === 'fixed' || (r && c.id === r.categoryId)).sort((a, b) => a.sort - b.sort);
  const eff = r ? (thisMonth() > r.start ? thisMonth() : r.start) : '';
  const body = `<div class="form">
      <label>Nome<input name="name" placeholder="es. Affitto" value="${esc(r ? r.name : '')}"></label>
      <label>Importo (€)<input name="amount" inputmode="decimal" placeholder="0,00" value="${r ? amountStr(r.amount) : ''}"></label>
      <label>Giorno del mese<input type="number" name="day" min="1" max="31" value="${r ? r.day : 1}"></label>
      <label>Categoria<select name="cat">${cats.map(c => `<option value="${c.id}"${r && c.id === r.categoryId ? ' selected' : ''}>${esc(c.icon + ' ' + c.name)}</option>`).join('')}</select></label>
      <label>Pagamento<select name="payment">${paymentOptions(r ? r.payment : S.settings.lastPayment)}</select></label>
    </div>
    <div class="form">
      ${r ? `<label>Modifica valida dal mese<input type="month" name="eff" value="${eff}"></label>`
          : `<label>Parte dal mese<input type="month" name="start" value="${thisMonth()}"></label>`}
      <label>Ha una data di fine<input type="checkbox" name="hasEnd"${r && r.end ? ' checked' : ''}></label>
      <label id="endrow">Ultimo mese<input type="month" name="end" value="${r && r.end ? r.end : mAdd(thisMonth(), 11)}"></label>
    </div>
    <div class="note">${r ? 'I mesi precedenti alla data scelta restano com\'erano; da quel mese in poi valgono i nuovi valori.' : 'Vale per tutti i mesi dal mese scelto in poi. Se il primo mese è passato, comparirà anche nello storico.'}</div>
    ${r ? '<button class="secondary" data-x="end">Termina da questo mese</button><button class="danger" data-x="del">Elimina (anche dallo storico)</button>' : ''}`;
  sheet(r ? 'Modifica spesa fissa' : 'Nuova spesa fissa', body, {
    onMount(ov, close) {
      const toggle = () => { $('#endrow', ov).style.display = ov.querySelector('[name=hasEnd]').checked ? '' : 'none'; };
      toggle();
      ov.querySelector('[name=hasEnd]').addEventListener('change', toggle);
      ov.addEventListener('click', ev => {
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare questa spesa fissa e il suo storico?')) {
          S.recurrings = S.recurrings.filter(x => x.id !== id); save(); close(); render();
        }
        if (ev.target.closest('[data-x=end]')) {
          const last = mAdd(thisMonth(), -1);
          if (last < r.start) S.recurrings = S.recurrings.filter(x => x.id !== id); else r.end = last;
          save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const name = val(ov, 'name').trim(), amt = parseAmount(val(ov, 'amount'));
      if (!name) { toast('Inserisci un nome'); return false; }
      if (!(amt > 0)) { toast('Inserisci un importo'); return false; }
      const day = Math.min(Math.max(parseInt(val(ov, 'day'), 10) || 1, 1), 31);
      const end = ov.querySelector('[name=hasEnd]').checked ? (val(ov, 'end') || null) : null;
      const base = { name, amount: amt, day, categoryId: val(ov, 'cat') || null, payment: val(ov, 'payment') };
      S.settings.lastPayment = base.payment;
      if (!r) {
        S.recurrings.push(Object.assign({ id: uid(), start: val(ov, 'start') || thisMonth(), end }, base));
      } else {
        const e = val(ov, 'eff') || thisMonth();
        if (e <= r.start) Object.assign(r, base, { end });
        else {
          r.end = mAdd(e, -1);
          S.recurrings.push(Object.assign({ id: uid(), start: e, end }, base));
        }
      }
    }
  });
}

/* ---------- schermata Budget ---------- */

function budgetRows(mk, mode) {
  const es = monthEntries(mk);
  if (mode === 'groups') {
    return GROUP_ORDER.map(g => ({ id: g, name: GROUPS[g].title, icon: '', color: GROUPS[g].color,
      budget: groupBudget(g), spent: sum(es.filter(e => entryGroup(e) === g)) }));
  }
  return S.categories.slice().sort((a, b) => a.sort - b.sort).map(c => ({ id: c.id, name: c.name, icon: c.icon, color: c.color,
    budget: c.monthlyBudget || 0, spent: sum(es.filter(e => e.categoryId === c.id)) }));
}

views.budget = () => {
  const mk = ui.mBudget, gr = budgetRows(mk, 'groups');
  const tb = gr.reduce((s, r) => s + r.budget, 0), ts = sum(monthEntries(mk));
  const tp = tb > 0 ? (ts / tb) * 100 : 0;
  let h = header('Budget', '<button class="addbtn" data-a="editBudget">Modifica</button>') + monthSwitch('mBudget');
  h += `<div class="card"><div class="spread"><div><div class="small muted">Speso su budget totale</div>
    <div class="mid">${eur(ts, false)} / ${eur(tb, false)}</div></div>${tb > 0 ? `<div class="big" style="color:${statusColor(tp)}">${Math.round(tp)}%</div>` : ''}</div>
    ${tb > 0 ? `<div class="bar"><i style="width:${Math.min(tp, 100)}%;background:${statusColor(tp)}"></i></div>` : '<div class="note">Imposta i budget con il pulsante Modifica in alto.</div>'}</div>`;

  const rows = budgetRows(mk, ui.budgetMode).filter(r => r.budget > 0);
  h += `<div class="shead"><span>Avanzamento</span></div><div class="card">${seg('budgetMode', [['groups', 'Macrocategorie'], ['cats', 'Categorie']])}
    ${rows.length ? budgetColumnsHTML(rows) : '<div class="empty">Nessun budget impostato.<br>Tocca Modifica per inserirli.</div>'}</div>`;

  const es = monthEntries(mk);
  GROUP_ORDER.forEach(g => {
    const gb = groupBudget(g), gs = sum(es.filter(e => entryGroup(e) === g));
    if (!(gb > 0 || gs > 0)) return;
    const cs = catsOfGroup(g).map(c => ({ c, spent: sum(es.filter(e => e.categoryId === c.id)) })).filter(x => x.c.monthlyBudget > 0 || x.spent > 0);
    h += `<div class="card pgroup" style="--gc:${GROUPS[g].color}">${progress(GROUPS[g].title, '', GROUPS[g].color, gb, gs)}
      ${cs.map(x => progress(x.c.name, x.c.icon, x.c.color, x.c.monthlyBudget || 0, x.spent)).join('')}</div>`;
  });
  return h;
};

function budgetSheet() {
  const body = GROUP_ORDER.map(g => `<div class="lbl" style="color:${GROUPS[g].color}">${GROUPS[g].title}</div><div class="form">
    <label><b>Budget macrocategoria</b><input name="g_${g}" inputmode="decimal" data-sum="${g}" placeholder="" value="${S.groupBudgets[g] > 0 ? amountStr(S.groupBudgets[g]) : ''}"></label>
    ${catsOfGroup(g).map(c => `<label>${esc(c.icon + ' ' + c.name)}<input name="c_${c.id}" data-grp="${g}" inputmode="decimal" placeholder="0" value="${c.monthlyBudget > 0 ? amountStr(c.monthlyBudget) : ''}"></label>`).join('')}
    </div><div class="note">Se lasci vuoto il budget della macrocategoria vale la somma delle categorie: <span data-total="${g}"></span></div>`).join('');
  sheet('Budget mensili', body, {
    onMount(ov) {
      const upd = () => GROUP_ORDER.forEach(g => {
        const t = $$(`[data-grp=${g}]`, ov).reduce((s, i) => s + (parseAmount(i.value) || 0), 0);
        $(`[data-total=${g}]`, ov).textContent = eur(t);
        $(`[data-sum=${g}]`, ov).placeholder = 'Somma: ' + amountStr(t);
      });
      upd(); ov.addEventListener('input', upd);
    },
    onSave(ov) {
      S.categories.forEach(c => { c.monthlyBudget = Math.max(parseAmount(val(ov, 'c_' + c.id)) || 0, 0); });
      GROUP_ORDER.forEach(g => {
        const v = Math.max(parseAmount(val(ov, 'g_' + g)) || 0, 0);
        if (v > 0) S.groupBudgets[g] = v; else delete S.groupBudgets[g];
      });
    }
  });
}

/* ---------- schermata Grafici ---------- */

function compSlices() {
  let es = monthEntries(ui.mChart);
  if (ui.compKind === 'var') es = es.filter(e => !e.isFixed);
  if (ui.compKind === 'fix') es = es.filter(e => e.isFixed);
  const map = new Map();
  es.forEach(e => {
    const c = cat(e.categoryId);
    let key, color;
    if (ui.compGroup === 'cat') { key = c ? c.name : 'Senza categoria'; color = c ? c.color : '#8e8e93'; }
    else if (ui.compGroup === 'grp') { key = c ? GROUPS[c.group].title : 'Senza categoria'; color = c ? GROUPS[c.group].color : '#8e8e93'; }
    else { key = PAYMENTS[e.payment].title; color = PAYMENTS[e.payment].color; }
    if (!map.has(key)) map.set(key, { name: key, value: 0, color });
    map.get(key).value += e.amount;
  });
  return Array.from(map.values()).sort((a, b) => b.value - a.value);
}

function trendData() {
  const now = thisMonth(), list = [];
  for (let i = ui.trendN - 1; i >= 0; i--) {
    const k = mAdd(now, -i);
    const es = monthEntries(k).filter(e => !ui.trendCat || e.categoryId === ui.trendCat);
    const fixed = sum(es.filter(e => e.isFixed)), variable = sum(es.filter(e => !e.isFixed));
    list.push({ key: k, fixed, variable, total: fixed + variable, income: ui.trendCat ? 0 : incomeTotal(k) });
  }
  const first = list.findIndex(m => m.total > 0);
  return first < 0 ? [] : list.slice(first);
}

views.grafici = () => {
  let h = header('Grafici') + seg('chartMode', [['comp', 'Composizione'], ['trend', 'Trend']]);
  if (ui.chartMode === 'comp') {
    const data = compSlices(), total = data.reduce((s, x) => s + x.value, 0);
    h += monthSwitch('mChart') + `<div class="card">${seg('compKind', [['all', 'Tutte'], ['var', 'Variabili'], ['fix', 'Fisse']])}
      ${seg('compGroup', [['cat', 'Categorie'], ['grp', 'Gruppi'], ['pay', 'Pagamento']])}</div>`;
    h += `<div class="card">${data.length ? donutSVG(data, 'Totale', eur(total, false)) +
      `<div class="legend">${data.map(s => `<div class="row"><span class="dot" style="background:${s.color}"></span>
        <div class="rmain">${esc(s.name)}</div><div class="rr"><span class="muted" style="font-weight:400">${total > 0 ? Math.round((s.value / total) * 100) : 0}%</span> &nbsp; ${eur(s.value)}</div></div>`).join('')}</div>`
      : '<div class="empty">Nessuna spesa in questo mese</div>'}</div>`;
  } else {
    const months = trendData(), avg = months.length ? months.reduce((s, m) => s + m.total, 0) / months.length : 0;
    const showInc = !ui.trendCat && S.incomes.some(i => i.amount > 0);
    h += `<div class="card">${seg('trendN', [[6, '6 mesi'], [12, '12 mesi'], [24, '24 mesi']])}
      <div class="field"><span class="muted">Categoria</span><select data-change="trendCat">
        <option value="">Tutte le categorie</option>${S.categories.slice().sort((a, b) => a.sort - b.sort).map(c => `<option value="${c.id}"${c.id === ui.trendCat ? ' selected' : ''}>${esc(c.icon + ' ' + c.name)}</option>`).join('')}</select></div></div>`;
    if (!months.length) h += '<div class="card"><div class="empty">Non ci sono ancora dati da mostrare</div></div>';
    else {
      const mx = months.reduce((a, b) => (b.total > a.total ? b : a)), mn = months.reduce((a, b) => (b.total < a.total ? b : a));
      h += `<div class="card"><b>Spesa totale per mese</b>${trendSVG(months, avg, showInc)}
        <div class="key"><span><i style="background:var(--c-fixed)"></i>Fisse</span><span><i style="background:var(--c-var)"></i>Variabili</span>
        <span><i style="background:var(--ink)"></i>Totale spese</span>${showInc ? '<span><i style="background:#30D158"></i>Entrate</span>' : ''}</div></div>
        <div class="card"><div class="spread"><span class="muted">Media mensile</span><b>${eur(avg)}</b></div>
        <div class="spread" style="margin-top:8px"><span class="muted">Mese più alto</span><b>${mTitle(mx.key)} · ${eur(mx.total)}</b></div>
        <div class="spread" style="margin-top:8px"><span class="muted">Mese più basso</span><b>${mTitle(mn.key)} · ${eur(mn.total)}</b></div></div>`;
    }
  }
  return h;
};

/* ---------- Altro: impostazioni, categorie, entrate, conti ---------- */

const navRow = (a, icon, title, right = '', id = '') => `<div class="navrow" data-a="${a}" data-id="${id}"><span style="font-size:22px">${icon}</span><span class="t">${title}</span><span class="muted">${right}</span><span class="chev">›</span></div>`;
const backBtn = (label = '‹ Indietro') => `<button class="back" data-a="back">${label}</button>`;

views.altro = () => {
  const tot = S.accounts.reduce((s, a) => { const b = latestBalance(a); return s + (b ? b.amount : 0); }, 0);
  const lb = S.settings.lastBackup;
  const old = !lb || (Date.now() - new Date(lb).getTime()) > 30 * 864e5;
  let h = header('Altro');
  h += `<div class="card"><div class="field"><span>Budget mensile totale</span><span><input class="amt" inputmode="decimal" placeholder="0" data-change="budget" value="${S.settings.budget > 0 ? amountStr(S.settings.budget) : ''}"> €</span></div>
    <div class="note" style="margin:0">Serve a mostrare quanto ti resta da spendere nella schermata Spese. Lascia vuoto per non usarlo.</div></div>`;
  h += `<div class="card list">${navRow('page', '🏦', 'Conti correnti e risparmi', S.accounts.length ? eur(tot, false) : '', 'conti')}
    ${navRow('page', '🗂️', 'Categorie di spesa', '', 'categorie')}${navRow('page', '⬇️', 'Voci di entrata', '', 'fonti')}</div>`;
  h += `<div class="shead"><span>Dati</span></div><div class="card list">
    ${navRow('exportCsv', '📄', 'Esporta in CSV (Excel)')}${navRow('backup', '💾', 'Crea backup')}${navRow('restore', '♻️', 'Ripristina da backup')}</div>
    <div class="note">${old ? '⚠️ ' : ''}I dati restano solo su questo dispositivo. ${lb ? 'Ultimo backup: ' + dShort(lb.slice(0, 10)) + '.' : 'Non hai ancora fatto un backup.'} ${old ? 'Fanne uno ogni tanto: se cancelli i dati di Safari o disinstalli l\'app, senza backup li perdi.' : ''}</div>
    <div class="card list">${navRow('wipe', '🗑️', 'Cancella tutti i dati')}</div>
    <div class="note" style="text-align:center">Kakebo · versione web</div>`;
  return h;
};

const pages = {};

pages.conti = () => {
  const tot = k => S.accounts.filter(a => !k || a.kind === k).reduce((s, a) => { const b = latestBalance(a); return s + (b ? b.amount : 0); }, 0);
  let h = backBtn('‹ Altro') + header('Conti', '<button class="addbtn" data-a="addAccount">+ Aggiungi</button>');
  if (!S.accounts.length) return h + '<div class="empty">Nessun conto.<br>Aggiungi un conto corrente o di risparmio, con il saldo a una data.</div>';
  h += `<div class="card"><div class="spread"><b>Totale</b><span class="mid">${eur(tot())}</span></div>
    <div class="spread" style="margin-top:8px"><span>${ACCOUNT_KINDS.checking.icon} Conti correnti</span><span>${eur(tot('checking'))}</span></div>
    <div class="spread" style="margin-top:4px"><span>${ACCOUNT_KINDS.savings.icon} Risparmi</span><span>${eur(tot('savings'))}</span></div></div>
    <div class="note" style="margin-top:-6px">Ogni totale usa l'ultimo saldo registrato di ciascun conto.</div>`;
  Object.keys(ACCOUNT_KINDS).forEach(k => {
    const list = S.accounts.filter(a => a.kind === k).sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) return;
    h += `<div class="shead"><span>${k === 'checking' ? 'Conti correnti' : 'Conti di risparmio'}</span></div><div class="card list">` + list.map(a => {
      const b = latestBalance(a);
      return row({ a: 'openAccount', id: a.id, icon: ACCOUNT_KINDS[k].icon, color: ACCOUNT_KINDS[k].color, title: a.name, sub: a.bank,
        right: b ? `<span class="${b.amount < 0 ? 'bad' : ''}">${eur(b.amount)}</span><div class="rs">al ${dShort(b.date)}</div>` : '<span class="rs">Nessun saldo</span>' });
    }).join('') + '</div>';
  });
  return h;
};

pages.conto = () => {
  const a = S.accounts.find(x => x.id === ui.accId);
  if (!a) { ui.page = 'conti'; return pages.conti(); }
  const bs = a.balances.slice().sort((x, y) => (x.date < y.date ? 1 : -1));
  let h = backBtn('‹ Conti') + header(a.name, '<button class="addbtn" data-a="editAccount">Modifica</button>');
  h += `<div class="card">${[['Banca', a.bank], ['Tipo', ACCOUNT_KINDS[a.kind].title], ['IBAN', a.iban], ['Note', a.notes]].filter(x => x[1]).map(x =>
    `<div class="spread" style="padding:4px 0"><span class="muted">${x[0]}</span><span style="overflow-wrap:anywhere;text-align:right">${esc(x[1])}</span></div>`).join('') || '<div class="muted">Nessun dato anagrafico</div>'}</div>`;
  h += `<div class="shead"><span>Saldi</span><button class="addbtn small" data-a="addBalance">+ Saldo a una data</button></div>`;
  h += bs.length ? `<div class="card list">${bs.map(b => row({ a: 'editBalance', id: b.id, icon: '🗓️', title: 'Al ' + dShort(b.date),
    right: `<span class="${b.amount < 0 ? 'bad' : ''}">${eur(b.amount)}</span>` })).join('')}</div>` : '<div class="empty">Nessun saldo registrato</div>';
  return h + '<div class="note">Il saldo più recente è quello mostrato nell\'elenco e nei totali.</div>';
};

pages.categorie = () => {
  let h = backBtn('‹ Altro') + header('Categorie', '<button class="addbtn" data-a="addCat">+ Nuova</button>');
  GROUP_ORDER.forEach(g => {
    const list = catsOfGroup(g);
    if (!list.length) return;
    h += `<div class="shead" style="color:${GROUPS[g].color}"><span>${GROUPS[g].title}</span></div><div class="card list">${list.map(c =>
      row({ a: 'editCat', id: c.id, icon: c.icon, color: c.color, title: c.name })).join('')}</div>`;
  });
  return h;
};

pages.fonti = () => backBtn('‹ Altro') + header('Voci di entrata', '<button class="addbtn" data-a="addSource">+ Nuova</button>') +
  `<div class="card list">${S.incomeSources.map(s => row({ a: 'editSource', id: s.id, icon: '⬇️', title: s.name })).join('') || '<div class="empty">Nessuna voce</div>'}</div>
   <div class="note">Gli importi si inseriscono mese per mese dalla schermata Spese, toccando "Entrate".</div>`;

function categorySheet(id) {
  const c = id ? cat(id) : null;
  const body = `<div class="form">
    <label>Nome<input name="name" value="${esc(c ? c.name : '')}"></label>
    <label>Icona (emoji)<input name="icon" maxlength="4" value="${esc(c ? c.icon : '🏷️')}"></label>
    <label>Gruppo<select name="group">${GROUP_PICK_ORDER.map(g => `<option value="${g}"${c && c.group === g ? ' selected' : ''}>${GROUPS[g].title}</option>`).join('')}</select></label>
    <label>Colore<input type="color" name="color" value="${c ? c.color : '#0a84ff'}"></label></div>
    ${c ? '<button class="danger" data-x="del">Elimina categoria</button>' : ''}`;
  sheet(c ? 'Modifica categoria' : 'Nuova categoria', body, {
    onMount(ov, close) {
      ov.addEventListener('click', ev => {
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare la categoria? Le spese già inserite restano, ma senza categoria.')) {
          S.categories = S.categories.filter(x => x.id !== id); save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const name = val(ov, 'name').trim();
      if (!name) { toast('Inserisci un nome'); return false; }
      const d = { name, icon: val(ov, 'icon').trim() || '🏷️', group: val(ov, 'group'), color: val(ov, 'color') };
      if (c) Object.assign(c, d);
      else S.categories.push(Object.assign({ id: uid(), monthlyBudget: 0, sort: Math.max(0, ...S.categories.map(x => x.sort)) + 1 }, d));
    }
  });
}

function sourceSheet(id) {
  const s = id ? S.incomeSources.find(x => x.id === id) : null;
  sheet(s ? 'Modifica voce' : 'Nuova voce di entrata', `<div class="form"><label>Nome<input name="name" value="${esc(s ? s.name : '')}"></label></div>
    ${s ? '<button class="danger" data-x="del">Elimina voce</button>' : ''}`, {
    onMount(ov, close) {
      ov.addEventListener('click', ev => {
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare la voce e tutti i suoi importi?')) {
          S.incomeSources = S.incomeSources.filter(x => x.id !== id); S.incomes = S.incomes.filter(i => i.sourceId !== id);
          save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const name = val(ov, 'name').trim();
      if (!name) { toast('Inserisci un nome'); return false; }
      if (s) s.name = name; else S.incomeSources.push({ id: uid(), name });
    }
  });
}

function accountSheet(id) {
  const a = id ? S.accounts.find(x => x.id === id) : null;
  const body = `<div class="lbl">Anagrafica</div><div class="form">
    <label>Nome<input name="name" placeholder="es. Conto principale" value="${esc(a ? a.name : '')}"></label>
    <label>Banca<input name="bank" value="${esc(a ? a.bank : '')}"></label>
    <label>Tipo<select name="kind">${Object.entries(ACCOUNT_KINDS).map(([k, v]) => `<option value="${k}"${a && a.kind === k ? ' selected' : ''}>${v.title}</option>`).join('')}</select></label>
    <label>IBAN<input name="iban" autocapitalize="characters" autocomplete="off" placeholder="Facoltativo" value="${esc(a ? a.iban : '')}"></label>
    <label>Note<input name="notes" placeholder="Facoltative" value="${esc(a ? a.notes : '')}"></label></div>
    ${a ? '<button class="danger" data-x="del">Elimina conto</button>' : `<div class="lbl">Saldo iniziale</div><div class="form">
    <label>Saldo (€)<input name="bal" inputmode="text" placeholder="0,00"></label>
    <label>Alla data<input type="date" name="bdate" value="${todayKey()}"></label></div>
    <div class="note">Potrai aggiungere altri saldi in seguito, ognuno con la sua data.</div>`}`;
  sheet(a ? 'Modifica conto' : 'Nuovo conto', body, {
    onMount(ov, close) {
      ov.addEventListener('click', ev => {
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare il conto e tutti i suoi saldi?')) {
          S.accounts = S.accounts.filter(x => x.id !== id); ui.page = 'conti'; save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const name = val(ov, 'name').trim();
      if (!name) { toast('Inserisci un nome'); return false; }
      const d = { name, bank: val(ov, 'bank').trim(), kind: val(ov, 'kind'), iban: val(ov, 'iban').trim(), notes: val(ov, 'notes').trim() };
      if (a) Object.assign(a, d);
      else {
        const acc = Object.assign({ id: uid(), balances: [] }, d);
        const v = parseAmount(val(ov, 'bal'));
        if (v != null) acc.balances.push({ id: uid(), date: val(ov, 'bdate') || todayKey(), amount: v });
        S.accounts.push(acc);
      }
    }
  });
}

function balanceSheet(accId, balId) {
  const a = S.accounts.find(x => x.id === accId);
  const b = balId ? a.balances.find(x => x.id === balId) : null;
  sheet(b ? 'Modifica saldo' : 'Nuovo saldo', `<div class="form">
    <label>Saldo (€)<input name="amount" inputmode="text" placeholder="0,00" value="${b ? amountStr(b.amount) : ''}"></label>
    <label>Alla data<input type="date" name="date" value="${b ? b.date : todayKey()}"></label></div>
    <div class="note">Se esiste già un saldo per quella data, viene aggiornato.</div>
    ${b ? '<button class="danger" data-x="del">Elimina saldo</button>' : ''}`, {
    onMount(ov, close) {
      ov.addEventListener('click', ev => {
        if (ev.target.closest('[data-x=del]') && confirm('Eliminare questo saldo?')) {
          a.balances = a.balances.filter(x => x.id !== balId); save(); close(); render();
        }
      });
    },
    onSave(ov) {
      const v = parseAmount(val(ov, 'amount'));
      if (v == null) { toast('Inserisci il saldo'); return false; }
      const date = val(ov, 'date') || todayKey();
      if (b) { b.amount = v; b.date = date; return; }
      const same = a.balances.find(x => x.date === date);
      if (same) same.amount = v; else a.balances.push({ id: uid(), date, amount: v });
    }
  });
}

/* ---------- file: esporta / importa ---------- */

async function shareOrDownload(name, text, mime) {
  const file = new File([text], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return true;
}

/* ---------- azioni ---------- */

const act = {
  mprev: el => { ui[el.dataset.k] = mAdd(ui[el.dataset.k], -1); render(); },
  mnext: el => { ui[el.dataset.k] = mAdd(ui[el.dataset.k], 1); render(); },
  seg: el => { const v = el.dataset.v; ui[el.dataset.k] = /^\d+$/.test(v) ? Number(v) : v; render(); },
  tab: el => { ui.tab = el.dataset.t; ui.page = null; render(); window.scrollTo(0, 0); },
  page: el => { ui.page = el.dataset.id; render(); window.scrollTo(0, 0); },
  back: () => { ui.page = ui.page === 'conto' ? 'conti' : null; render(); window.scrollTo(0, 0); },
  addExpense: () => expenseSheet(null),
  editExpense: el => expenseSheet(el.dataset.id),
  income: () => incomeSheet(ui.mSpese),
  addFixed: () => fixedSheet(null),
  editFixed: el => fixedSheet(el.dataset.id),
  editBudget: () => budgetSheet(),
  addCat: () => categorySheet(null),
  editCat: el => categorySheet(el.dataset.id),
  addSource: () => sourceSheet(null),
  editSource: el => sourceSheet(el.dataset.id),
  addAccount: () => accountSheet(null),
  editAccount: () => accountSheet(ui.accId),
  openAccount: el => { ui.accId = el.dataset.id; ui.page = 'conto'; render(); window.scrollTo(0, 0); },
  addBalance: () => balanceSheet(ui.accId, null),
  editBalance: el => balanceSheet(ui.accId, el.dataset.id),
  exportCsv: () => shareOrDownload('Kakebo.csv', '\ufeff' + csvText(), 'text/csv'),
  backup: async () => {
    const stamp = todayKey();
    const ok = await shareOrDownload('Kakebo-backup-' + stamp + '.json', JSON.stringify(S, null, 1), 'application/json');
    if (ok) { S.settings.lastBackup = new Date().toISOString(); save(); render(); toast('Backup creato'); }
  },
  restore: () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const d = JSON.parse(rd.result);
          if (!d || !Array.isArray(d.categories) || !Array.isArray(d.expenses)) throw new Error('formato');
          if (!confirm('Sostituire tutti i dati attuali con quelli del backup?')) return;
          localStorage.setItem(STORE_KEY, JSON.stringify(d)); load(); render(); toast('Backup ripristinato');
        } catch (e) { toast('File di backup non valido'); }
      };
      rd.readAsText(f);
    };
    inp.click();
  },
  wipe: () => {
    if (!confirm('Cancellare TUTTI i dati? L\'operazione non si può annullare.')) return;
    if (!confirm('Sei sicuro? Se non hai un backup, i dati andranno persi.')) return;
    localStorage.removeItem(STORE_KEY); load(); ui.page = null; render(); toast('Dati cancellati');
  }
};

const chg = {
  budget: el => { S.settings.budget = Math.max(parseAmount(el.value) || 0, 0); save(); },
  trendCat: el => { ui.trendCat = el.value; render(); }
};

/* ---------- disegno ---------- */

function renderTabbar() {
  $('#tabbar').innerHTML = TABS.map(([k, label, ic]) =>
    `<button class="${ui.tab === k ? 'on' : ''}" data-a="tab" data-t="${k}"><span>${ic}</span>${label}</button>`).join('');
}

function render() {
  const y = window.scrollY;
  const view = ui.page ? pages[ui.page]() : views[ui.tab]();
  $('#view').innerHTML = view;
  renderTabbar();
  window.scrollTo(0, y);
  if (!ui.page && ui.tab === 'budget') animateColumns();
}

document.addEventListener('click', ev => {
  if (ev.target.closest('.overlay')) return;
  const el = ev.target.closest('[data-a]');
  if (el && act[el.dataset.a]) act[el.dataset.a](el, ev);
});
document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-change]');
  if (el && !ev.target.closest('.overlay') && chg[el.dataset.change]) chg[el.dataset.change](el);
});

load();
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
