import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { filters, products } from './data.js';

const $ = (s) => document.querySelector(s);
const usd = (n) => '$' + n.toLocaleString('en-US');
const KEY = 'noirambre.cart';
let cart = JSON.parse(localStorage.getItem(KEY) || '[]'); // [{id,si,q}]
let filter = 'All', hero = products[0], api = null, loading = null;

const bottle = (c, uid = '') => `<svg viewBox="0 0 120 200" aria-hidden="true"><defs><linearGradient id="l${uid}${c.slice(1)}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".7"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".6"/></linearGradient></defs>
<rect x="38" y="6" width="44" height="40" rx="4" fill="#c9a45a"/><rect x="50" y="46" width="20" height="12" fill="#a8873f"/>
<rect x="16" y="58" width="88" height="132" rx="14" fill="#f4efe8" fill-opacity=".14" stroke="#f4efe8" stroke-opacity=".5"/><rect x="22" y="76" width="76" height="108" rx="10" fill="url(#l${uid}${c.slice(1)})"/>
<rect x="36" y="104" width="48" height="42" fill="#f1e6d3" opacity=".92"/><path d="M44 118h32M44 128h22" stroke="#120d0a" stroke-width="2"/><rect x="26" y="64" width="6" height="116" rx="3" fill="#fff" opacity=".25"/></svg>`;

// ---------- Hero ----------
const stage = $('#stage'), poster = $('#poster'), canvas = $('#gl');
poster.innerHTML = bottle(hero.liquid, 'h'); $('#stageName').textContent = hero.name;
const lowPower = () => matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData || (navigator.hardwareConcurrency || 4) < 3;
function load3d() {
  return loading ||= import('./bottle3d.js').then(({ createBottle }) => {
    api = createBottle(canvas, hero.liquid); canvas.hidden = false; poster.classList.add('off'); api.start();
  }).catch(() => { loading = null; });
}
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { if (!api && !lowPower()) (window.requestIdleCallback || setTimeout)(load3d); api?.start(); } else api?.stop();
}, { threshold: 0.2 }).observe(stage);
stage.addEventListener('click', load3d, { once: true });
function setHero(p) { hero = p; poster.innerHTML = bottle(p.liquid, 'h'); $('#stageName').textContent = p.name; api?.setLiquid(p.liquid); }

// ---------- Reveal ----------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
const observe = () => document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));

// ---------- Shop ----------
$('#filters').innerHTML = filters.map((f, i) => `<button type="button" class="chip" data-f="${f}" aria-pressed="${i === 0}">${f}</button>`).join('');
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); render(); });
function render() {
  const list = products.filter((p) => filter === 'All' || p.tags.includes(filter));
  $('#grid').innerHTML = list.map((p) => `<article class="card reveal" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.name}, view details"><div class="pic">${bottle(p.liquid, p.id)}</div>
    <div class="body"><div class="brandline">${p.brand} · ${p.tags.join(' / ')}</div><h3>${p.name}</h3><p class="notes">${p.top.split(',')[0]} · ${p.heart.split(',')[0]} · ${p.base.split(',')[0]}</p>
    <div class="row"><b>from ${usd(p.price[0])}</b><button class="add" type="button" data-add="${p.id}" aria-label="Add ${p.name} to bag">+</button></div></div></article>`).join('');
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
  let si = 0; setHero(p);
  const draw = () => { $('#pdpBody').innerHTML = `<div class="pdp"><button type="button" class="x" id="pClose" aria-label="Close" style="position:absolute;right:.8rem;top:.4rem">×</button><div class="pic">${bottle(p.liquid, 'd')}</div>
    <div class="info2"><div class="brandline">${p.brand}</div><h3>${p.name}</h3><p class="muted">${p.tags.join(' · ')} · Extrait de parfum</p>
    <dl class="pyr"><div><dt>Top</dt><dd>${p.top}</dd></div><div><dt>Heart</dt><dd>${p.heart}</dd></div><div><dt>Base</dt><dd>${p.base}</dd></div></dl>
    <div class="sizes" role="group" aria-label="Size">${p.size.map((s, i) => `<button type="button" data-s="${i}" aria-pressed="${i === si}">${s} ml</button>`).join('')}</div>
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
const total = () => cart.reduce((s, l) => s + products.find((p) => p.id === l.id).price[l.si] * l.q, 0);
const drawer = $('#drawer'), scrim = $('#scrim'), dBody = $('#dBody');
function openDrawer(view = 'cart') { drawer.hidden = scrim.hidden = false; drawView(view); }
const closeDrawer = () => { drawer.hidden = scrim.hidden = true; };
function drawView(view) {
  if (view === 'cart') {
    dBody.innerHTML = cart.length ? cart.map((l, i) => { const p = products.find((x) => x.id === l.id); return `<div class="line">${bottle(p.liquid, 'c' + i)}<div><b>${p.name}</b><br><small>${p.size[l.si]} ml · ${usd(p.price[l.si])}</small><div class="qty"><button data-q="${i}" data-d="-1" aria-label="Less">−</button>${l.q}<button data-q="${i}" data-d="1" aria-label="More">+</button></div></div><b>${usd(p.price[l.si] * l.q)}</b></div>`; }).join('')
      + `<div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" data-go="checkout" type="button">Checkout</button><p class="muted small">Complimentary sample with every order.</p>`
      : '<p class="muted">Your bag is empty.</p>';
  } else if (view === 'checkout') {
    dBody.innerHTML = `<form id="co" class="form"><label>Full name<input required autocomplete="name"></label><label>Email<input type="email" required autocomplete="email"></label><label>Address<input required autocomplete="street-address"></label>
      <label>Card (demo)<input inputmode="numeric" placeholder="4242 4242 4242 4242" required pattern="[0-9 ]{12,23}"></label><div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" type="submit">Place order</button><p class="muted small">Mock checkout — no payment is processed.</p></form>`;
  } else {
    dBody.innerHTML = `<div class="done"><p class="eyebrow">Order placed</p><div class="ref">NA-${Math.floor(10000 + Math.random() * 89999)}</div><p class="lede" style="margin:1rem auto">Merci. Your fragrance will be wrapped in our signature box and shipped within 48 hours.</p><button class="btn" type="button" id="dDone">Continue</button></div>`;
  }
}
dBody.addEventListener('click', (e) => {
  const q = e.target.closest('[data-q]'); if (q) { const l = cart[+q.dataset.q]; l.q += +q.dataset.d; if (l.q < 1) cart.splice(+q.dataset.q, 1); persist(); drawView('cart'); }
  if (e.target.dataset.go) drawView(e.target.dataset.go);
  if (e.target.id === 'dDone') closeDrawer();
});
dBody.addEventListener('submit', (e) => { e.preventDefault(); cart = []; persist(); drawView('done'); });
$('#cartBtn').addEventListener('click', () => openDrawer()); $('#dClose').addEventListener('click', closeDrawer); scrim.addEventListener('click', closeDrawer);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });
$('#cForm').addEventListener('submit', (e) => { e.preventDefault(); $('#cOk').hidden = false; e.target.reset(); });
persist(); observe();
