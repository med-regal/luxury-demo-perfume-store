import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { filters, products } from './data.js';
import * as R from './rewards.js';

const $ = (s) => document.querySelector(s);
const usd = (n) => '$' + n.toLocaleString('en-US');
const KEY = 'noirambre.cart';
let cart = JSON.parse(localStorage.getItem(KEY) || '[]'); // [{id,si,q}]
let filter = 'All', query = '', sort = 'featured', hero = products[0], api = null, loading = null;

const sz = (p, i) => p.sizeLabel?.[i] || p.size[i] + ' ml';
const stars = (p) => `<span class="rate" aria-label="${p.rating} out of 5">★ ${p.rating.toFixed(1)} <small>(${p.reviews})</small></span>`;
let gift = false, redeem = false;
const bottle = (c, uid = '', shape = 'round') => { const id = 'l' + uid + c.slice(1);
  const gr = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".7"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".6"/></linearGradient></defs>`;
  const lab = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f1e6d3" opacity=".92"/><path d="M${x + 8} ${y + h * .35}h${w - 16}M${x + 8} ${y + h * .62}h${w * .5}" stroke="#120d0a" stroke-width="2"/>`;
  const shine = (x, y, h) => `<rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="#fff" opacity=".25"/>`;
  const S = {
    round: `<rect x="38" y="6" width="44" height="40" rx="22" fill="#c9a45a"/><rect x="50" y="46" width="20" height="12" fill="#a8873f"/><rect x="16" y="58" width="88" height="132" rx="44" fill="#f4efe8" fill-opacity=".14" stroke="#f4efe8" stroke-opacity=".5"/><rect x="24" y="78" width="72" height="104" rx="36" fill="url(#${id})"/>${lab(38, 112, 44, 38)}${shine(30, 70, 100)}`,
    tall: `<rect x="44" y="2" width="32" height="46" rx="3" fill="#1a1a1d" stroke="#c9a45a"/><rect x="52" y="48" width="16" height="10" fill="#a8873f"/><rect x="30" y="58" width="60" height="134" rx="8" fill="#f4efe8" fill-opacity=".14" stroke="#f4efe8" stroke-opacity=".5"/><rect x="35" y="74" width="50" height="112" rx="5" fill="url(#${id})"/>${lab(40, 106, 40, 44)}${shine(38, 66, 112)}`,
    square: `<rect x="34" y="10" width="52" height="38" fill="#c9a45a"/><rect x="50" y="48" width="20" height="10" fill="#a8873f"/><rect x="12" y="58" width="96" height="132" rx="6" fill="#f4efe8" fill-opacity=".14" stroke="#f4efe8" stroke-opacity=".5"/><rect x="18" y="72" width="84" height="112" rx="3" fill="url(#${id})"/>${lab(34, 108, 52, 40)}${shine(24, 66, 112)}`,
    flask: `<circle cx="60" cy="22" r="17" fill="#c9a45a"/><rect x="52" y="38" width="16" height="22" fill="#a8873f"/><path d="M28 192c-14 0-18-14-14-36l18-60c3-10 9-36 28-36s25 26 28 36l18 60c4 22 0 36-14 36z" fill="#f4efe8" fill-opacity=".14" stroke="#f4efe8" stroke-opacity=".5"/><path d="M32 186c-8 0-10-10-8-26l14-50c3-10 8-26 22-26s19 16 22 26l14 50c2 16 0 26-8 26z" fill="url(#${id})"/>${lab(40, 122, 40, 36)}`,
    set: `<g transform="translate(0 40)"><rect x="6" y="30" width="108" height="120" fill="#2a1b10" stroke="#c9a45a"/><g>${[0, 1, 2, 3, 4].map((i) => `<rect x="${14 + i * 20}" y="${50 + (i % 2) * 8}" width="14" height="60" rx="3" fill="${['#b4651f', '#5a2a12', '#d08a2c', '#c4637a', '#6fb6c9'][i]}"/><rect x="${16 + i * 20}" y="${44 + (i % 2) * 8}" width="10" height="8" fill="#c9a45a"/>`).join('')}</g><path d="M30 130h60" stroke="#c9a45a"/><text x="60" y="144" fill="#c9a45a" font-size="8" text-anchor="middle" letter-spacing="2">DISCOVERY</text></g>`,
  };
  return `<svg viewBox="0 0 120 200" aria-hidden="true">${gr}${S[shape] || S.round}</svg>`; };

// ---------- Hero ----------
const stage = $('#stage'), poster = $('#poster'), canvas = $('#gl');
poster.innerHTML = bottle(hero.liquid, 'h', hero.shape); $('#stageName').textContent = hero.name;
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
function setHero(p) { hero = p; poster.innerHTML = bottle(p.liquid, 'h', p.shape); $('#stageName').textContent = p.name; api?.setLiquid(p.liquid); }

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
  $('#grid').innerHTML = (list.length ? list : []).map((p) => `<article class="card reveal" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.name}, view details"><div class="pic">${p.badge ? `<span class="tagb">${p.badge}</span>` : ''}${bottle(p.liquid, p.id, p.shape)}</div>
    <div class="body"><div class="brandline">${p.brand} · ${p.tags.join(' / ')}</div><h3>${p.name}</h3>${stars(p)}<p class="notes">${p.top.split(',')[0]} · ${p.heart.split(',')[0]} · ${p.base.split(',')[0]}</p>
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
  let si = 0; setHero(p);
  const draw = () => { $('#pdpBody').innerHTML = `<div class="pdp"><button type="button" class="x" id="pClose" aria-label="Close" style="position:absolute;right:.8rem;top:.4rem">×</button><div class="pic">${bottle(p.liquid, 'd', p.shape)}</div>
    <div class="info2"><div class="brandline">${p.brand}</div><h3>${p.name}</h3>${stars(p)}<p class="muted">${p.tags.slice(0, 3).join(' · ')} · Extrait de parfum</p>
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
const total = () => Math.max(0, subtotal() + (gift && cart.length ? 8 : 0) - (redeem && R.canRedeem() ? 25 : 0));
const FREE = 150;
const drawer = $('#drawer'), scrim = $('#scrim'), dBody = $('#dBody');
function openDrawer(view = 'cart') { drawer.hidden = scrim.hidden = false; drawView(view); }
const closeDrawer = () => { drawer.hidden = scrim.hidden = true; };
function drawView(view) {
  if (view === 'cart') {
    dBody.innerHTML = cart.length ? cart.map((l, i) => { const p = products.find((x) => x.id === l.id); return `<div class="line">${bottle(p.liquid, 'c' + i, p.shape)}<div><b>${p.name}</b><br><small>${sz(p, l.si)} · ${usd(p.price[l.si])}</small><div class="qty"><button data-q="${i}" data-d="-1" aria-label="Less">−</button>${l.q}<button data-q="${i}" data-d="1" aria-label="More">+</button></div></div><b>${usd(p.price[l.si] * l.q)}</b></div>`; }).join('')
      + `<div class="ship"><div class="bar"><i style="width:${Math.min(100, subtotal() / FREE * 100)}%"></i></div><small>${subtotal() >= FREE ? 'You have free shipping' : usd(FREE - subtotal()) + ' away from free shipping'}</small></div><label class="check"><input type="checkbox" id="gift" ${gift ? 'checked' : ''}> Signature gift wrap + note (+$8)</label><div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" data-go="checkout" type="button">Checkout</button><p class="muted small">Complimentary sample with every order.</p>`
      : '<p class="muted">Your bag is empty.</p>';
  } else if (view === 'checkout') {
    dBody.innerHTML = `<form id="co" class="form"><label>Full name<input required autocomplete="name"></label><label>Email<input type="email" required autocomplete="email"></label><label>Address<input required autocomplete="street-address"></label>
      <label>Card (demo)<input inputmode="numeric" placeholder="4242 4242 4242 4242" required pattern="[0-9 ]{12,23}"></label>${R.getMember() ? `<label class="check"><input type="checkbox" id="redeem" ${redeem ? 'checked' : ''} ${R.canRedeem() ? '' : 'disabled'}> Use 500 pts for $25 off ${R.canRedeem() ? '' : '(need ' + (500 - R.getMember().points) + ' more)'}</label><p class="muted small">You will earn <b>${R.pointsFor(total())}</b> points on this order.</p>` : '<p class="muted small">Join Rewards to earn points on this order.</p><button class="btn ghost full" type="button" id="joinHere">Join in 15 seconds</button>'}<div class="tot"><span>Total</span><span>${usd(total())}</span></div><button class="btn full" type="submit">Place order</button><p class="muted small">Mock checkout — no payment is processed.</p></form>`;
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

// ---------- Scent finder ----------
const Q = [
  ['Who is it for?', [['Him', 'Men'], ['Her', 'Women'], ['Anyone', 'Unisex']]],
  ['Pick a mood', [['Warm & deep', 'Oud'], ['Light & clean', 'Fresh'], ['Surprise me', null]]],
  ['Your budget', [['Under $150', 150], ['Up to $250', 250], ['No limit', 9999]]],
];
let qi = 0, ans = [];
function quiz() {
  const box = $('#quiz');
  if (qi < Q.length) {
    box.innerHTML = `<p class="muted small">Question ${qi + 1} of ${Q.length}</p><h3>${Q[qi][0]}</h3><div class="opts">${Q[qi][1].map(([l, v], i) => `<button type="button" class="chip" data-a="${i}">${l}</button>`).join('')}</div>`;
  } else {
    const [who, mood, max] = ans;
    let list = products.filter((p) => p.id !== 'p9' && p.tags.includes(who) && p.price[0] <= max);
    const strict = list.filter((p) => !mood || p.tags.includes(mood));
    list = strict.length ? strict : list;
    const p = list.sort((a, b) => b.rating - a.rating)[0] || products[0];
    box.innerHTML = `<p class="eyebrow">Your match</p><div class="match">${bottle(p.liquid, 'q', p.shape)}<div><h3>${p.name}</h3>${stars(p)}<p class="muted">${p.top} · ${p.heart} · ${p.base}</p><div class="cta"><button class="btn" type="button" data-view="${p.id}">View details</button><button class="btn ghost" type="button" data-again>Start over</button></div></div></div>`;
  }
}
$('#quiz').addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]');
  if (a) { ans.push(Q[qi][1][+a.dataset.a][1]); qi++; quiz(); }
  const v = e.target.closest('[data-view]'); if (v) openPdp(products.find((p) => p.id === v.dataset.view));
  if (e.target.dataset.again !== undefined) { qi = 0; ans = []; quiz(); }
});
quiz();
$('#news').addEventListener('submit', (e) => { e.preventDefault(); $('#nlOk').hidden = false; e.target.reset(); });
observe();

// ---------- Rewards UI ----------
const joinDlg = $('#join');
function drawRewards() {
  const mem = R.getMember();
  $('#ptsN').textContent = mem ? mem.points + ' pts' : 'Join';
  const un = R.unread(); $('#bellN').hidden = !un; $('#bellN').textContent = un;
  $('#tiers').innerHTML = R.TIERS.map((t) => `<li class="${mem && mem.points >= t.pts ? 'got' : ''}"><span>${t.icon}</span><div><b>${t.pts} pts</b> ${t.label}</div></li>`).join('');
  const nt = R.nextTier(), pts = mem?.points || 0, top = R.TIERS[R.TIERS.length - 1].pts;
  $('#cardWrap').innerHTML = mem ? `<div class="loyalty"><div class="lt"><span>NOIR &amp; AMBRE</span><span>ATELIER</span></div><div class="ln">${mem.name}</div><div class="lp"><b>${pts}</b> points</div>
    <div class="bar"><i style="width:${Math.min(100, pts / top * 100)}%"></i></div><small>${nt ? (nt.pts - pts) + ' pts to ' + nt.label : 'Top tier reached — enjoy your free bottle'}</small>
    <div class="stamps">${Array.from({ length: 10 }, (_, i) => `<i class="${i < mem.orders % 10 ? 'on' : ''}"></i>`).join('')}</div><small>${mem.orders % 10}/10 orders · every 10th order ships with a gift</small></div>`
    : `<div class="loyalty empty"><h3>Your card is waiting</h3><p class="muted">First name + phone. 50 bonus points on joining.</p><button class="btn" type="button" id="joinBtn">Join Atelier Rewards</button></div>`;
  const list = R.getNotifs();
  $('#nList').innerHTML = list.map((n) => `<div class="nitem ${n.read ? '' : 'new'}"><b>${n.title}</b><span>${n.body}</span><small>${R.ago(n.t)}</small></div>`).join('');
}
R.onChange(drawRewards); drawRewards();
document.addEventListener('click', (e) => { if (e.target.id === 'joinBtn' || e.target.closest('#rewBtn') && !R.getMember()) joinDlg.showModal(); });
$('#rewBtn').addEventListener('click', () => { if (R.getMember()) $('#rewards').scrollIntoView({ behavior: 'smooth' }); });
$('#jClose').addEventListener('click', () => joinDlg.close());
$('#joinForm').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.elements; R.join(f.n.value.trim(), f.p.value.trim()); joinDlg.close(); e.target.reset(); if (!drawer.hidden) drawView('checkout'); });
const nPanel = $('#notifs');
$('#bellBtn').addEventListener('click', () => { nPanel.hidden = !nPanel.hidden; $('#bellBtn').setAttribute('aria-expanded', !nPanel.hidden); if (!nPanel.hidden) setTimeout(R.markRead, 1200); });
$('#nClose').addEventListener('click', () => { nPanel.hidden = true; });
$('#pushBtn').addEventListener('click', async (e) => { const r = await R.enablePush(); e.target.textContent = r === 'granted' ? 'Browser alerts on' : r === 'unsupported' ? 'Not supported here' : 'Alerts blocked'; });
setTimeout(() => { if (!R.getMember() && !sessionStorage.getItem('na.promo')) { sessionStorage.setItem('na.promo', 1); R.toast('Join Atelier Rewards', 'Get 50 bonus points — tap the ★ in the header.'); } }, 6000);

$('#q').addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); render(); });
$('#sort').addEventListener('change', (e) => { sort = e.target.value; render(); });
