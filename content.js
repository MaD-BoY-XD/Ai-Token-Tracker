// If a site changes its page layout, update its selectors here
const SITES = {
  'claude.ai': { name: 'Claude', chat: '/chat/', user: '[data-testid="user-message"]', reply: '[data-is-streaming]', turn: '[data-index]' },
  'chatgpt.com': { name: 'ChatGPT', chat: '/c/', user: '[data-user-message-bubble]', reply: '[data-response-body]', turn: '[data-turn-key], [data-content-search-turn-key]' },
};
const site = SITES[location.hostname];
const HOURS5 = 5 * 60 * 60 * 1000;
const fmt = n => n.toLocaleString();
// Rough rule: 4 English characters per token; other scripts about 1.5
const estimate = t => {
  const ascii = (t.match(/[\x00-\x7F]/g) || []).length;
  return Math.ceil(ascii / 4 + (t.length - ascii) / 1.5);
};
const load = async () => {
  const got = await chrome.storage.local.get(null);
  const old = site.name === 'Claude' ? got : {}; // keep totals from the earlier version
  return { budget: old.budget || 100000, start: old.start || 0, used: old.used || 0, seen: old.seenAt || {}, days: {}, ...got[site.name] };
};
const save = s => chrome.storage.local.set({ [site.name]: s });
const day = (ago = 0) => { const d = new Date(); d.setDate(d.getDate() - ago); return d.toLocaleDateString('en-CA'); };

const box = document.createElement('div');
box.style.cssText = 'position:fixed;right:14px;bottom:90px;z-index:2147483647;pointer-events:auto';
const root = box.attachShadow({ mode: 'open' });
root.innerHTML = `<style>
.card{--bg:#fff;--head:#f1efe9;--fg:#222;--line:#ddd;width:250px;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 24px #0004;font:13px/1.5 system-ui,sans-serif;overflow:hidden}
.card.dark{--bg:#1f1e1d;--head:#2b2a27;--fg:#f5f4ef;--line:#44423d}
header{background:var(--head);padding:9px 12px;font-weight:600;cursor:move;display:flex;justify-content:space-between;user-select:none}
nav{display:flex}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
nav button{flex:1;padding:6px;border-bottom:2px solid var(--line)}nav button.on{border-color:#e08a5f;font-weight:600}
#body{padding:6px 12px 10px;max-height:60vh;overflow:auto}
.row{display:flex;justify-content:space-between}.small{font-size:11px;opacity:.7}.title{margin-top:8px;font-size:11px;opacity:.6}
.bar{height:6px;background:var(--line);border-radius:3px;margin:2px 0 5px}.bar i{display:block;height:100%;border-radius:3px}
</style><div class="card"><header><span><img src="${chrome.runtime.getURL('logo.png')}" alt="" width="24" height="24" style="border-radius:6px;vertical-align:middle;margin-right:7px">${site.name} Meter v6</span><button id="min">−</button></header>
<div id="main"><nav><button data-tab="now" class="on">Now</button><button data-tab="history">History</button></nav><div id="body"></div></div></div>`;
document.body.appendChild(box);
const $ = q => root.querySelector(q);
let tab = 'now';

// drag by the header; the position is remembered
const place = (x, y) => Object.assign(box.style, {
  left: Math.max(0, Math.min(x, innerWidth - 250)) + 'px',
  top: Math.max(0, Math.min(y, innerHeight - 40)) + 'px', right: 'auto', bottom: 'auto' });
chrome.storage.local.get('pos').then(({ pos }) => pos && place(...pos));
$('header').onpointerdown = e => {
  if (e.target.id === 'min') return;
  const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
  const move = m => place(m.clientX - dx, m.clientY - dy);
  addEventListener('pointermove', move);
  addEventListener('pointerup', () => {
    removeEventListener('pointermove', move);
    const q = box.getBoundingClientRect();
    chrome.storage.local.set({ pos: [q.left, q.top] });
  }, { once: true });
};

root.addEventListener("click", async e => {
  const { id, dataset } = e.target;
  if (id === 'min') {
    const hide = !$('#main').hidden;
    $('#main').hidden = hide;
    e.target.textContent = hide ? '+' : '−';
  } else if (dataset.tab) {
    tab = dataset.tab;
    root.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === e.target));
    update();
  } else if (id === 'budget') {
    const v = parseInt(prompt(`Your 5-hour ${site.name} token budget (your own guess):`, '100000'), 10);
    if (v > 0) { const s = await load(); s.budget = v; await save(s); }
  } else if (id === 'reset') {
    const s = await load(); s.start = 0; s.used = 0; await save(s);
    chrome.runtime.sendMessage({ site: site.name });
  }
});

const bar = (share, color) => `<div class="bar"><i style="width:${Math.min(share * 100, 100)}%;background:${color}"></i></div>`;
const row = (label, n, max, color) => `<div class="row"><span>${label}</span><b>${fmt(n)}</b></div>${bar(n / (max || 1), color)}`;
const section = (title, i, o) => `<div class="title">${title}</div>` +
  row('Input', i, Math.max(i, o), '#6ea8fe') + row('Output', o, Math.max(i, o), '#e08a5f');

const chats = {}; // per chat: message position -> tokens, kept after the page unloads it
const orders = {}; // per chat: turn keys in reading order, for pages without turn numbers

function positions(path, nodes) {
  const keys = nodes.map(n => {
    const d = n.closest(site.turn)?.dataset;
    return d?.turnKey || d?.contentSearchTurnKey || null;
  });
  if (nodes.every(n => n.closest(site.turn)?.dataset.index !== undefined))
    return nodes.map(n => Number(n.closest(site.turn).dataset.index));
  if (keys.some(k => !k)) return nodes.map((n, i) => i);
  const order = orders[path] ||= [];
  keys.forEach((k, i) => {
    if (order.includes(k)) return;
    const next = keys.slice(i + 1).find(x => order.includes(x));
    const at = i ? order.indexOf(keys[i - 1]) + 1 : next ? order.indexOf(next) : order.length;
    order.splice(at, 0, k);
  });
  return keys.map(k => order.indexOf(k));
}

let lastSig = '', stableSince = 0;

async function update() {
  const path = location.pathname;
  const cache = chats[path] ||= new Map();
  const nodes = [...document.querySelectorAll(`${site.user}, ${site.reply}`)]
    .filter(n => !n.parentElement.closest(`${site.user}, ${site.reply}`));
  const pos = positions(path, nodes);
  const now = new Map();
  nodes.forEach((n, i) => {
    const user = n.matches(site.user);
    const id = n.closest(site.turn)?.dataset.turnKey || String(pos[i]);
    const key = (user ? 'u:' : 'r:') + id;
    now.set(key, { user, id, pos: pos[i], t: (now.get(key)?.t || 0) + estimate(n.innerText || '') });
  });
  now.forEach((v, k) => cache.set(k, v));
  // positions can shift when older turns load, so refresh them
  const order = orders[path];
  if (order) cache.forEach(m => { const i = order.indexOf(m.id); if (i >= 0) m.pos = i; });

  let history = 0, pending = 0, input = 0, output = 0, lastIn = 0, lastOut = 0, replies = 0, lastPos = 0, lastId = '';
  for (const m of [...cache.values()].sort((a, b) => a.pos - b.pos || b.user - a.user)) {
    if (m.user) { pending += m.t; continue; }
    lastIn = history + pending; // the whole chat is read again on every turn
    lastOut = m.t; input += lastIn; output += m.t;
    history = lastIn + m.t; pending = 0; replies++; lastPos = m.pos; lastId = m.id;
  }

  // Count a turn once the reply has stopped changing
  const sig = path + lastId + ':' + lastOut;
  if (sig !== lastSig) { lastSig = sig; stableSince = Date.now(); }
  const s = await load();
  if (s.start && Date.now() - s.start > HOURS5) { s.start = 0; s.used = 0; }
  const streaming = document.querySelector('[data-is-streaming="true"]');
  if (path.includes(site.chat) && replies && !streaming && Date.now() - stableSince > 5000) {
    const before = s.seen[path];
    const ids = Array.isArray(before) ? before : [];
    // An older chat opened for the first time is only remembered, not counted
    const fresh = before === undefined ? replies === 1 && lastPos <= 2
      : typeof before === 'number' ? lastPos > before : !ids.includes(lastId);
    if (fresh) {
      if (!s.start) { s.start = Date.now(); chrome.runtime.sendMessage({ site: site.name, at: s.start + HOURS5 }); }
      s.used += lastIn + lastOut;
      s.days[day()] = (s.days[day()] || 0) + lastIn + lastOut;
    }
    s.seen[path] = ids.includes(lastId) ? ids : [...ids, lastId].slice(-50);
    await save(s);
  }

  const rgb = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
  const dark = rgb && rgb[3] !== '0' ? +rgb[0] + +rgb[1] + +rgb[2] < 380 : matchMedia('(prefers-color-scheme: dark)').matches;
  $('.card').classList.toggle('dark', !!dark);

  let html;
  if (tab === 'history') {
    const week = [6, 5, 4, 3, 2, 1, 0].map(a => [day(a).slice(5), s.days[day(a)] || 0]);
    const max = Math.max(...week.map(d => d[1]));
    html = '<div class="title">TOKENS PER DAY (MONTH-DAY)</div>' + week.map(([d, n]) => row(d, n, max, '#6ea8fe')).join('');
  } else {
    const left = Math.max(s.budget - s.used, 0), share = left / s.budget;
    const color = share > 0.5 ? '#3fae64' : share > 0.2 ? '#d99a1e' : '#e05252';
    const mins = s.start ? Math.max(Math.ceil((s.start + HOURS5 - Date.now()) / 60000), 0) : 0;
    const draft = estimate((document.querySelector('#prompt-textarea, [contenteditable="true"]')?.innerText || '').trim());
    const total = Object.values(s.days).reduce((a, b) => a + b, 0);
    html = `<div class="title">TOKENS USED</div>
      <div class="row"><span>Last 5 hours</span><b>${fmt(s.used)}</b></div>
      <div class="row"><span>Today</span><b>${fmt(s.days[day()] || 0)}</b></div>
      <div class="row"><span>All time</span><b>${fmt(total)}</b></div>` +
      (path.includes(site.chat) && !replies ? '<div class="small" style="color:#e05252">No replies detected on this page yet.</div>' : '') +
      `<div class="title">TOKENS LEFT (5 HOURS)</div><b style="font-size:22px;color:${color}">${fmt(left)}</b>${bar(share, color)}
      <div class="small">${s.start ? `Resets in about ${Math.floor(mins / 60)}h ${mins % 60}m` : 'Timer starts with your next message'}</div>` +
      (share <= 0.2 ? '<div style="color:#e05252">⚠ Low budget. Start a short, new chat.</div>' : '') +
      (draft ? `<div class="title">BEFORE YOU SEND</div><div class="row"><span>Input cost</span><b>${fmt(history + pending + draft)}</b></div>` : '') +
      section('LAST MESSAGE', lastIn, lastOut) + section('THIS CHAT', input, output) +
      (history > 20000 ? '<div class="small">This chat is getting long. A new chat will cost less.</div>' : '') +
      '<div class="row small" style="margin-top:6px"><button id="budget">Change budget</button><button id="reset">Reset total</button></div>';
  }
  if ($('#body').innerHTML !== html) $('#body').innerHTML = html;
}

let busy = false;
const timer = setInterval(async () => {
  if (!chrome.runtime?.id) { clearInterval(timer); box.remove(); return; } // extension was reloaded
  if (busy) return;
  busy = true;
  try { await update(); } finally { busy = false; }
}, 1500);
