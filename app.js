(() => {
  'use strict';
  const API = 'api';
  const REFRESH_MS = 10000;

  let items = [];
  let prevPrices = {};
  let state = { q: '', cat: 'All', sortKey: 'name', sortDir: 1 };
  let watch = new Set(JSON.parse(localStorage.getItem('mandix_watch') || '[]'));

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toFixed(2);
  const sign = (n) => (n > 0 ? '+' : '') + fmt(n);

  async function load() {
    try {
      const res = await fetch(`${API}/prices.php`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      prevPrices = Object.fromEntries(items.map((i) => [i.id, i.price]));
      items = data.items;
      $('liveDot').classList.add('live');
      $('lastUpdated').textContent = 'Live · updated ' + new Date(data.updated * 1000).toLocaleTimeString();
      render();
    } catch (e) {
      $('liveDot').classList.remove('live');
      $('lastUpdated').textContent = 'Offline – is the PHP server running?';
      if (!items.length) $('rows').innerHTML = '<tr><td colspan="6" class="empty">Could not load prices.</td></tr>';
    }
  }

  function render() {
    renderStats();
    renderTicker();
    renderCats();
    renderTable();
  }

  function renderStats() {
    $('statCount').textContent = items.length;
    const sorted = [...items].sort((a, b) => b.change_pct - a.change_pct);
    const g = sorted[0], l = sorted[sorted.length - 1];
    $('statGain').textContent = g ? `${g.name} ${sign(g.change_pct)}%` : '–';
    $('statLoss').textContent = l ? `${l.name} ${sign(l.change_pct)}%` : '–';
    const ups = items.filter((i) => i.change > 0).length;
    const downs = items.filter((i) => i.change < 0).length;
    $('statMood').textContent = ups > downs ? `Bullish ▲ (${ups}↑ ${downs}↓)` : ups < downs ? `Bearish ▼ (${ups}↑ ${downs}↓)` : 'Neutral';
  }

  function renderTicker() {
    const html = items.map((i) => {
      const cls = i.change >= 0 ? 'up' : 'down';
      const arrow = i.change >= 0 ? '▲' : '▼';
      return `<span class="tick">${esc(i.name)} <b>₹${fmt(i.price)}</b> <span class="${cls}">${arrow} ${fmt(Math.abs(i.change_pct))}%</span></span>`;
    }).join('');
    $('ticker').innerHTML = html + html; // doubled for seamless loop
  }

  function renderCats() {
    const cats = ['All', '★ Watchlist', ...new Set(items.map((i) => i.category))];
    $('cats').innerHTML = cats.map((c) =>
      `<button class="chip ${c === state.cat ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  }

  function visibleItems() {
    let list = items.filter((i) => i.name.toLowerCase().includes(state.q.toLowerCase()));
    if (state.cat === '★ Watchlist') list = list.filter((i) => watch.has(i.id));
    else if (state.cat !== 'All') list = list.filter((i) => i.category === state.cat);
    const k = state.sortKey;
    list.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * state.sortDir);
    return list;
  }

  function renderTable() {
    const list = visibleItems();
    if (!list.length) {
      $('rows').innerHTML = '<tr><td colspan="6" class="empty">No items found.</td></tr>';
      return;
    }
    $('rows').innerHTML = list.map((i) => {
      const cls = i.change > 0 ? 'up' : i.change < 0 ? 'down' : '';
      const arrow = i.change > 0 ? '▲' : i.change < 0 ? '▼' : '•';
      const old = prevPrices[i.id];
      const flash = old !== undefined && old !== i.price ? (i.price > old ? 'flash-up' : 'flash-down') : '';
      return `<tr data-id="${i.id}" class="${flash}">
        <td><button class="star ${watch.has(i.id) ? 'on' : ''}" data-star="${i.id}" aria-label="Watchlist">★</button></td>
        <td>${esc(i.name)} <span class="unit">/ ${esc(i.unit)}</span></td>
        <td>${esc(i.category)}</td>
        <td class="num"><b>${fmt(i.price)}</b></td>
        <td class="num ${cls}">${arrow} ${sign(i.change)} (${sign(i.change_pct)}%)</td>
        <td>${spark(i.spark, i.change >= 0)}</td>
      </tr>`;
    }).join('');
  }

  function spark(vals, up) {
    if (!vals || vals.length < 2) return '';
    const w = 90, h = 28, min = Math.min(...vals), max = Math.max(...vals), r = max - min || 1;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 2 - ((v - min) / r) * (h - 4)).toFixed(1)}`).join(' ');
    return `<svg width="${w}" height="${h}"><polyline fill="none" stroke="${up ? '#2ecc71' : '#ff5d5d'}" stroke-width="1.6" points="${pts}"/></svg>`;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Chart modal ----------
  async function openChart(id) {
    const item = items.find((i) => i.id === id);
    $('mTitle').textContent = item ? `${item.name} – price history (₹/${item.unit})` : 'Price history';
    $('modal').hidden = false;
    try {
      const res = await fetch(`${API}/history.php?item_id=${id}`, { cache: 'no-store' });
      const data = await res.json();
      drawChart(data.points || []);
    } catch (e) { drawChart([]); }
  }

  function drawChart(points) {
    const c = $('chart'), ctx = c.getContext('2d'), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (points.length < 2) {
      ctx.fillStyle = '#8aa093'; ctx.font = '16px sans-serif'; ctx.fillText('Not enough data yet', 20, 40); return;
    }
    const pad = { l: 55, r: 15, t: 15, b: 30 };
    const vals = points.map((p) => p.price);
    let min = Math.min(...vals), max = Math.max(...vals);
    const m = (max - min) * 0.1 || 1; min -= m; max += m;
    const x = (i) => pad.l + (i / (points.length - 1)) * (W - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
    ctx.strokeStyle = '#243229'; ctx.fillStyle = '#8aa093'; ctx.font = '12px sans-serif'; ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const v = min + ((max - min) * g) / 4, yy = y(v);
      ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(W - pad.r, yy); ctx.stroke();
      ctx.fillText('₹' + v.toFixed(1), 6, yy + 4);
    }
    const up = vals[vals.length - 1] >= vals[0], col = up ? '#2ecc71' : '#ff5d5d';
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(x(i), y(p.price)) : ctx.moveTo(x(i), y(p.price))));
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.lineTo(x(points.length - 1), H - pad.b); ctx.lineTo(x(0), H - pad.b); ctx.closePath();
    ctx.fillStyle = up ? 'rgba(46,204,113,.12)' : 'rgba(255,93,93,.12)'; ctx.fill();
    ctx.fillStyle = '#8aa093';
    const t0 = new Date(points[0].created_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const t1 = new Date(points[points.length - 1].created_at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    ctx.fillText(t0, pad.l, H - 8); ctx.fillText(t1, W - pad.r - 40, H - 8);
  }

  // ---------- Events ----------
  $('search').addEventListener('input', (e) => { state.q = e.target.value; renderTable(); });
  $('cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    state.cat = b.dataset.cat; renderCats(); renderTable();
  });
  document.querySelector('thead').addEventListener('click', (e) => {
    const th = e.target.closest('[data-sort]'); if (!th) return;
    const k = th.dataset.sort;
    state.sortDir = state.sortKey === k ? -state.sortDir : 1; state.sortKey = k; renderTable();
  });
  $('rows').addEventListener('click', (e) => {
    const star = e.target.closest('[data-star]');
    if (star) {
      const id = Number(star.dataset.star);
      watch.has(id) ? watch.delete(id) : watch.add(id);
      localStorage.setItem('mandix_watch', JSON.stringify([...watch]));
      renderTable(); return;
    }
    const tr = e.target.closest('tr[data-id]');
    if (tr) openChart(Number(tr.dataset.id));
  });
  $('closeModal').addEventListener('click', () => ($('modal').hidden = true));
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('modal').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('modal').hidden = true; });

  load();
  setInterval(load, REFRESH_MS);
})();
