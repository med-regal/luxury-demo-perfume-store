import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { filters, products } from './data.js';
import * as R from './rewards.js';

const $ = (s) => document.querySelector(s);
const usd = (n) => n.toLocaleString('fr-FR').replace(/\u202f/g, ' ') + ' MAD';
const KEY = 'noirambre.cart';
let cart = JSON.parse(localStorage.getItem(KEY) || '[]'); // [{id,si,q}]
let filter = 'All', query = '', sort = 'featured';

const sz = (p, i) => p.sizeLabel?.[i] || p.size[i] + ' ml';
const stars = (p) => `<span class="rate" aria-label="${p.rating} out of 5">★ ${p.rating.toFixed(1)} <small>(${p.reviews})</small></span>`;
let gift = false, redeem = false;
// No illustrations: until real product photography is supplied, cards show a typographic tile (colour = scent family).
const bottle = (c, uid = '') => { const p = products.find((x) => x.id === uid); return `<div class="tile" style="--c:${c}" aria-hidden="true"><i></i><b>${p ? p.brand : ''}</b><small>${p ? p.sizeLabel[0] : ''}</small></div>`; };

// ---------- Reveal ----------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
const observe = () => document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));

// ---------- Shop ----------
$('#filters').innerHTML = filters.map((f, i) => `<button type="button" class="chip" data-f="${f}" aria-pressed="${i === 0}">${f}</button>`).join('');
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); render(); });
function render() {
  let list = products.filter((p) => (filter === 'All' || p.tags.includes(filter)) && (!query || (p.name + p.brand + p.top + p.heart + p.base).toLowerCase().includes(query)));
  if (sort === 'low') list = [...list].sort((a, b) => a.price[0] - b.price[0]); if (sort === 'high') list = [...list].sort((a, b) => b.price[0] - a.price[0]); if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
  $('#shopCount').textContent = list.length + ' fragrance' + (list.length === 1 ? '' : 's');
  $('#grid').innerHTML = (list.length ? list : []).map((p) => `<article class="card reveal" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.name}, view details"><div class="pic">${bottle(p.liquid, p.id, p.shape)}</div>
    <div class="body"><div class="brandline">${p.brand} · ${p.tags.join(' / ')}</div><h3>${p.name}</h3><p class="notes">${p.top.split(',')[0]} · ${p.heart.split(',')[0]} · ${p.base.split(',')[0]}</p>
    <div class="row"><b>from ${usd(p.price[0])}</b><button class="add" type="button" data-add="${p.id}" aria-label="Add ${p.name} to bag">+</button></div></div></article>`).join('');
  if (!list.length) $('#grid').innerHTML = '<p class="muted">No fragrance matches — try another note.</p>';
  observe();
}
render();
$('#grid').addEventListener('click', (e) => {
  const a = e.target.closest('[data-add]'); if (a) { add(a.dataset.add, 0); return; }
  const c = e.target.closest('.card'); if (c) openPdp(products.find((p) => p.id === c.dataset.id));
});
$('#grid').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('card')) e.target.click(); });

// ---------- Product detail ----------
const pdp = $('#pdp');
function openPdp(p) {
  let si = 0;
  const draw = () => { $('#pdpBody').innerHTML = `<div class="pdp"><button type="button" class="x" id="pClose" aria-label="Close" style="position:absolute;right:.8rem;top:.4rem">×</button><div class="pic">${bottle(p.liquid, 'd', p.shape)}</div>
    <div class="info2"><div class="brandline">${p.brand}</div><h3>${p.name}</h3><p class="muted">${p.tags.join(' · ')} · indicative price (seen ${usd(p.price[0])}${p.priceMax > p.price[0] ? ' – ' + usd(p.priceMax) : ''} in Moroccan shops)</p>
    <dl class="pyr"><div><dt>Top</dt><dd>${p.top}</dd></div><div><dt>Heart</dt><dd>${p.heart}</dd></div><div><dt>Base</dt><dd>${p.base}</dd></div></dl>
    <div class="sizes" role="group" aria-label="Size">${p.size.map((s, i) => `<button type="button" data-s="${i}" aria-pressed="${i === si}">${sz(p, i)}</button>`).join('')}</div>
    <button class="btn full" type="button" id="pAdd">Add to bag · ${usd(p.price[si])}</button></div></div>`; };
  draw(); pdp.showModal();
  pdp.onclick = (e) => {
    if (e.target.id === 'pClose' || e.target === pdp) return pdp.close();
    const s = e.target.closest('[data-s]'); if (s) { si = +s.dataset.s; draw(); }
    if (e.target.id === 'pAdd') { add(p.id, si); pdp.close(); }
  };
}

// ---------- Cart ----------
const persist = () => { localStorage.setItem(KEY, JSON.stringify(cart)); $('#cartN').textContent = cart.reduce((s, l) => s + l.q, 0); };
function add(id, si) { const l = cart.find((x) => x.id === id && x.si === si); l ? l.q++ : cart.push({ id, si, q: 1 }); persist(); openDrawer(); }
const subtotal = () => cart.reduce((s, l) => s + products.find((p) => p.id === l.id).price[l.si] * l.q, 0);
const total = () => Math.max(0, subtotal() + (gift && cart.length ? 30 : 0) - (redeem && R.canRedeem() ? 100 : 0));
const FREE = 500;
const drawer = $('#drawer'), scrim = $('#scrim'), dBody = $('#dBody');
function openDrawer(view = 'cart') { drawer.hidden = scrim.hidden = false; drawView(view); }
const closeDrawer = () => { drawer.hidden = scrim.hidden = true; };
function drawView(view) {
  if (view === 'cart') {
    dBody.innerHTML = cart.length ? cart.map((l, i) => { const p = products.find((x) => x.id === l.id); return `<div class="line">${bottle(p.liquid, 'c' + i, p.shape)}<div><b>${p.name}</b><br><small>${sz(p, l.si)} · ${usd(p.price[l.si])}</small><div class="qty"><button data-q="${i}" data-d="-1" aria-label="Less">−</button>${l.q}<button data-q="${i}" data-d="1" aria-label="More">+</button></div></div><b>${usd(p.price[l.si] * l.q)}</b></div>`; }).join('')
      + `<div class="ship"><div class="bar"><i style="width:${Math.min(100, subtotal() / FREE * 100)}%"></i></div><small>${subtotal() >= FREE ? 'You have free shipping' : usd(FREE - subtotal()) + ' away from free shipping'}</small></div><label class="check"><input type="checkbox" id="gift" ${gift ? 'checked' : ''}> Signature gift wrap + note (+30 MAD)</label><div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" data-go="checkout" type="button">Checkout</button><p class="muted small">Free delivery over 500 MAD · cash on delivery available.</p>`
      : '<p class="muted">Your bag is empty.</p>';
  } else if (view === 'checkout') {
    dBody.innerHTML = `<form id="co" class="form"><label>Full name<input required autocomplete="name"></label><label>Email<input type="email" required autocomplete="email"></label><label>Address<input required autocomplete="street-address"></label>
      <label>Card (demo)<input inputmode="numeric" placeholder="4242 4242 4242 4242" required pattern="[0-9 ]{12,23}"></label>${R.getMember() ? `<label class="check"><input type="checkbox" id="redeem" ${redeem ? 'checked' : ''} ${R.canRedeem() ? '' : 'disabled'}> Use 250 pts for 100 MAD off ${R.canRedeem() ? '' : '(need ' + (250 - R.getMember().points) + ' more)'}</label><p class="muted small">You will earn <b>${R.pointsFor(total())}</b> points on this order.</p>` : '<p class="muted small">Join Rewards to earn points on this order.</p><button class="btn ghost full" type="button" id="joinHere">Join in 15 seconds</button>'}<div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" type="submit">Place order</button><p class="muted small">Mock checkout — no payment is processed.</p></form>`;
  } else {
    dBody.innerHTML = `<div class="done"><p class="eyebrow">Order placed</p><div class="ref">NA-${Math.floor(10000 + Math.random() * 89999)}</div><p class="lede" style="margin:1rem auto">Merci. Your fragrance will be wrapped in our signature box and shipped within 48 hours.</p><button class="btn" type="button" id="dDone">Continue</button></div>`;
  }
}
dBody.addEventListener('click', (e) => {
  const q = e.target.closest('[data-q]'); if (q) { const l = cart[+q.dataset.q]; l.q += +q.dataset.d; if (l.q < 1) cart.splice(+q.dataset.q, 1); persist(); drawView('cart'); }
  if (e.target.dataset.go) drawView(e.target.dataset.go);
  if (e.target.id === 'joinHere') $('#join').showModal();
  if (e.target.id === 'dDone') closeDrawer();
});
dBody.addEventListener('change', (e) => { if (e.target.id === 'gift') { gift = e.target.checked; drawView('cart'); } if (e.target.id === 'redeem') { redeem = e.target.checked; drawView('checkout'); } });
dBody.addEventListener('submit', (e) => { e.preventDefault(); const paid = total(); R.earn(paid, redeem && R.canRedeem()); R.notify('Order confirmed', `Thank you — ${usd(paid)} paid. Shipping within 48 hours.`); cart = []; redeem = false; persist(); drawView('done'); });
$('#cartBtn').addEventListener('click', () => openDrawer()); $('#dClose').addEventListener('click', closeDrawer); scrim.addEventListener('click', closeDrawer);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });
$('#cForm').addEventListener('submit', (e) => { e.preventDefault(); $('#cOk').hidden = false; e.target.reset(); });
persist(); observe();

$('#q').addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); render(); });
$('#sort').addEventListener('change', (e) => { sort = e.target.value; render(); });
