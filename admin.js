(() => {
  'use strict';
  const API = 'api';
  const $ = (id) => document.getElementById(id);

  async function post(url, body) {
    const res = await fetch(`${API}/${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function say(id, text, ok) {
    const el = $(id);
    el.textContent = text;
    el.className = 'msg ' + (ok ? 'ok' : 'err');
  }

  async function loadItems() {
    const res = await fetch(`${API}/prices.php`, { cache: 'no-store' });
    const data = await res.json();
    $('itemSelect').innerHTML = (data.items || [])
      .map((i) => `<option value="${i.id}">${i.name} (current ₹${i.price.toFixed(2)}/${i.unit})</option>`)
      .join('');
  }

  async function showState() {
    let admin = false;
    try { admin = (await (await fetch(`${API}/session.php`, { cache: 'no-store' })).json()).admin; } catch (e) {}
    $('loginPanel').hidden = admin;
    $('adminArea').hidden = !admin;
    $('logoutBtn').hidden = !admin;
    if (admin) loadItems();
  }

  $('loginBtn').addEventListener('click', async () => {
    try {
      await post('login.php', { username: $('user').value, password: $('pass').value });
      $('pass').value = '';
      showState();
    } catch (e) { say('loginMsg', e.message, false); }
  });

  $('logoutBtn').addEventListener('click', async () => { await post('logout.php'); showState(); });

  $('updateBtn').addEventListener('click', async () => {
    try {
      await post('update_price.php', { item_id: Number($('itemSelect').value), price: Number($('newPrice').value) });
      say('updMsg', 'Price updated ✔', true);
      $('newPrice').value = '';
      loadItems();
    } catch (e) { say('updMsg', e.message, false); }
  });

  $('addBtn').addEventListener('click', async () => {
    try {
      await post('add_item.php', {
        name: $('aName').value, category: $('aCat').value,
        unit: $('aUnit').value, price: Number($('aPrice').value),
      });
      say('addMsg', 'Item added ✔', true);
      ['aName', 'aCat', 'aPrice'].forEach((id) => ($(id).value = ''));
      loadItems();
    } catch (e) { say('addMsg', e.message, false); }
  });

  showState();
})();
