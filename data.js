'use strict';
/* Kakebo - dati, utilità e logica di calcolo */

const MONTHS = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const MONTHS_SHORT = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
const DAYS = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];

const GROUPS = {
  fixed:    { title: 'Spese fisse',   color: '#7F7F7F' },
  survival: { title: 'Sopravvivenza', color: '#0070C0' },
  wants:    { title: 'Optional',      color: '#00B050' },
  culture:  { title: 'Cultura',       color: '#C00000' },
  extra:    { title: 'Extra',         color: '#FFC000' }
};
const GROUP_ORDER = ['fixed', 'survival', 'wants', 'culture', 'extra'];
const GROUP_PICK_ORDER = ['survival', 'wants', 'culture', 'extra', 'fixed'];

const PAYMENTS = {
  bank:     { title: 'C/C',       icon: '🏦', color: '#0A84FF' },
  cash:     { title: 'Contanti',  icon: '💶', color: '#30D158' },
  satispay: { title: 'Satispay',  icon: '🔴', color: '#FF453A' },
  prepaid:  { title: 'Prepagata', icon: '💳', color: '#FF9F0A' }
};

const ACCOUNT_KINDS = {
  checking: { title: 'Conto corrente',     icon: '🏦', color: '#0A84FF' },
  savings:  { title: 'Conto di risparmio', icon: '🐖', color: '#30D158' }
};

/* ---------- utilità ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const eurFmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const eurFmt0 = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur = (v, decimals = true) => (decimals ? eurFmt : eurFmt0).format(v || 0);

function parseAmount(s) {
  if (s == null) return null;
  s = String(s).trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}
const amountStr = v => String(Math.round(v * 100) / 100).replace('.', ',');

const pad2 = n => String(n).padStart(2, '0');
const mkey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1);
const dkey = d => mkey(d) + '-' + pad2(d.getDate());
const todayKey = () => dkey(new Date());
const thisMonth = () => mkey(new Date());

function mAdd(k, n) {
  const [y, m] = k.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return Math.floor(t / 12) + '-' + pad2((t % 12) + 1);
}
function daysIn(k) { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function mTitle(k) { const [y, m] = k.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; }
function dTitle(dk) {
  const [y, m, d] = dk.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()] + ' ' + d + ' ' + MONTHS[m - 1].toLowerCase();
}
function dShort(dk) { const [y, m, d] = dk.split('-').map(Number); return d + ' ' + MONTHS_SHORT[m - 1] + ' ' + y; }

/* ---------- archivio dati ---------- */

const STORE_KEY = 'kakebo.v1';
let S = null;

function seed() {
  const defs = [
    ['Abbonamento Sky', '📺', '1E66F5', 'fixed'], ['Abbonamento Netflix', '🎬', 'E50914', 'fixed'],
    ['Abbonamento Spotify', '🎵', '1DB954', 'fixed'], ['Acqua', '💧', '00B4D8', 'fixed'],
    ['Mutuo', '🏠', '7A5C3E', 'fixed'], ['Gas', '🔥', 'FF7A00', 'fixed'], ['Luce', '💡', 'FFC300', 'fixed'],
    ['Palestra', '🏋️', '6A4C93', 'fixed'], ['Condominio', '🏢', '8D6E63', 'fixed'],
    ['Rata prestito', '🏦', '546E7A', 'fixed'], ['Rata cessione del quinto', '📉', '37474F', 'fixed'],
    ['Spese carta di credito due mesi precedenti', '💳', '9C27B0', 'fixed'],
    ['Spese carta di credito mese precedente', '💳', 'CE93D8', 'fixed'],
    ['Telefono cellulare', '📱', '26A69A', 'fixed'], ['Telefono fisso/Internet', '🌐', '00897B', 'fixed'],
    ['Accantonamenti', '🐖', 'F9A825', 'fixed'],
    ['Alimentazione', '🛒', '2E7D32', 'survival'], ['Animali domestici', '🐾', '8D6E63', 'survival'],
    ['Farmacia', '💊', 'D32F2F', 'survival'], ['Figli', '🧒', 'F06292', 'survival'],
    ['Carburante auto', '⛽', 'FB8C00', 'survival'], ['Spese ordinarie auto', '🚗', '1565C0', 'survival'],
    ['Trasporti', '🚆', '00ACC1', 'survival'],
    ['Bar', '☕', 'A1887F', 'wants'], ['Cosmetica', '💄', 'EC407A', 'wants'], ['Discoteca', '🪩', '7E57C2', 'wants'],
    ['Ristoranti', '🍽️', 'E53935', 'wants'], ['Shopping', '🛍️', '29B6F6', 'wants'],
    ['Tabacco', '🚬', '757575', 'wants'], ['Take away', '🥡', 'FF7043', 'wants'],
    ['Cinema', '🎞️', 'C62828', 'culture'], ['Libri', '📚', '5D4037', 'culture'],
    ['Musica', '🎶', '3949AB', 'culture'], ['Spettacoli', '🎭', 'AD1457', 'culture'],
    ['Regali', '🎁', 'F9A825', 'extra'], ['Riparazioni', '🔧', '78909C', 'extra'],
    ['Spese per la casa', '🛋️', '4DB6AC', 'extra'], ['Viaggi', '✈️', '0288D1', 'extra']
  ];
  return {
    version: 1,
    categories: defs.map((d, i) => ({ id: uid(), name: d[0], icon: d[1], color: '#' + d[2], group: d[3], monthlyBudget: 0, sort: i })),
    expenses: [], recurrings: [],
    incomeSources: ['Stipendio', 'Saldo c/c al mese precedente', 'Risparmio Satispay al mese precedente', 'Regali'].map(n => ({ id: uid(), name: n })),
    incomes: [], groupBudgets: {}, accounts: [],
    settings: { budget: 0, lastPayment: 'bank', lastBackup: null }
  };
}

function load() {
  try { S = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.categories)) S = seed();
  S.expenses = S.expenses || []; S.recurrings = S.recurrings || [];
  S.incomeSources = S.incomeSources || []; S.incomes = S.incomes || [];
  S.groupBudgets = S.groupBudgets || {}; S.accounts = S.accounts || [];
  S.settings = Object.assign({ budget: 0, lastPayment: 'bank', lastBackup: null }, S.settings || {});
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { if (typeof toast === 'function') toast('Impossibile salvare: spazio esaurito'); }
}

/* ---------- logica ---------- */

const cat = id => S.categories.find(c => c.id === id) || null;
const sum = arr => arr.reduce((s, x) => s + x.amount, 0);
const catsOfGroup = g => S.categories.filter(c => c.group === g).sort((a, b) => a.sort - b.sort);

function recurringActive(r, mk) { return r.start <= mk && (!r.end || r.end >= mk); }

/** Tutte le uscite di un mese: spese giornaliere + spese fisse attive. */
function monthEntries(mk) {
  const out = [];
  for (const e of S.expenses) {
    if (e.date.slice(0, 7) !== mk) continue;
    const c = cat(e.categoryId);
    out.push({ date: e.date, amount: e.amount, title: e.note || (c ? c.name : 'Spesa'), note: e.note, categoryId: e.categoryId, isFixed: false, payment: e.payment || 'bank', ref: e.id });
  }
  const dim = daysIn(mk);
  for (const r of S.recurrings) {
    if (!recurringActive(r, mk)) continue;
    const d = Math.min(Math.max(r.day, 1), dim);
    out.push({ date: mk + '-' + pad2(d), amount: r.amount, title: r.name, note: '', categoryId: r.categoryId, isFixed: true, payment: r.payment || 'bank', ref: r.id });
  }
  return out;
}

const incomeTotal = mk => S.incomes.filter(i => i.month === mk).reduce((s, i) => s + i.amount, 0);
const entryGroup = e => { const c = cat(e.categoryId); return c ? c.group : null; };

function groupBudget(g) {
  const v = S.groupBudgets[g];
  if (v > 0) return v;
  return catsOfGroup(g).reduce((s, c) => s + (c.monthlyBudget || 0), 0);
}

function latestBalance(a) {
  if (!a.balances || !a.balances.length) return null;
  return a.balances.reduce((m, b) => (b.date > m.date ? b : m));
}

function statusColor(pct) { return pct > 100 ? '#FF453A' : pct >= 80 ? '#FF9F0A' : '#30D158'; }

/* ---------- esportazioni ---------- */

function csvText() {
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const num = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  let first = thisMonth();
  for (const e of S.expenses) if (e.date.slice(0, 7) < first) first = e.date.slice(0, 7);
  for (const r of S.recurrings) if (r.start < first) first = r.start;
  for (const i of S.incomes) if (i.month < first) first = i.month;
  const rows = [];
  for (let m = first; m <= thisMonth(); m = mAdd(m, 1)) rows.push(...monthEntries(m));
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let out = 'Data;Tipo;Categoria;Descrizione;Pagamento;Importo\n';
  for (const e of rows) {
    const c = cat(e.categoryId);
    out += [e.date, e.isFixed ? 'Fissa' : 'Variabile', q(c ? c.name : ''), q(e.title), PAYMENTS[e.payment].title, num(e.amount)].join(';') + '\n';
  }
  for (const i of S.incomes.slice().sort((a, b) => (a.month < b.month ? -1 : 1))) {
    const src = S.incomeSources.find(s => s.id === i.sourceId);
    out += [i.month + '-01', 'Entrata', q(src ? src.name : ''), q(''), '', num(i.amount)].join(';') + '\n';
  }
  return out;
}
