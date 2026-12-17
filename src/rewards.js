// Loyalty (Brewly-style): first name + phone, no app. Points per $ spent, tiered rewards, notification inbox + toasts.
const MK = 'noirambre.member', NK = 'noirambre.notifs';
export const TIERS = [
  { pts: 100, label: 'Free sample set', icon: '✦' },
  { pts: 250, label: '100 MAD off your order', icon: '◆', value: 100 },
  { pts: 500, label: 'Free 50 ml bottle (up to 300 MAD)', icon: '❖' },
];
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const seedNotifs = () => [
  { id: 1, t: Date.now() - 36e5 * 5, title: 'New arrival', body: 'Oud & Lumière returns this Friday. Members get first access.', read: false },
  { id: 2, t: Date.now() - 36e5 * 30, title: 'Double points weekend', body: 'Earn 2× points on every order until Sunday.', read: false },
];
let member = read(MK, null), notifs = read(NK, null) || seedNotifs();
const subs = new Set();
const save = () => { localStorage.setItem(MK, JSON.stringify(member)); localStorage.setItem(NK, JSON.stringify(notifs)); subs.forEach((f) => f()); };
export const onChange = (f) => subs.add(f);
export const getMember = () => member;
export const getNotifs = () => notifs;
export const unread = () => notifs.filter((n) => !n.read).length;
export const markRead = () => { notifs.forEach((n) => (n.read = true)); save(); };
export const nextTier = () => TIERS.find((t) => (member?.points || 0) < t.pts) || null;
export const canRedeem = () => member && member.points >= 250;
export const pointsFor = (amount) => Math.floor(amount / 10) * (new Date().getDay() % 6 === 0 ? 2 : 1); // double on weekends

export function notify(title, body) {
  notifs.unshift({ id: Date.now(), t: Date.now(), title, body, read: false }); save(); toast(title, body);
  if ('Notification' in window && Notification.permission === 'granted') try { new Notification(title, { body }); } catch {}
}
export function join(name, phone) {
  member = { name, phone, points: 20, orders: 0, joined: Date.now() };
  save(); notify('Welcome, ' + name, 'Your rewards card is ready — 20 bonus points added.');
}
export function earn(amount, usedRedeem) {
  if (!member) return 0;
  const before = member.points, pts = pointsFor(amount);
  if (usedRedeem) member.points -= 250;
  member.points += pts; member.orders++; save();
  notify(`+${pts} points earned`, `Balance: ${member.points} pts.`);
  TIERS.forEach((t) => { if (before < t.pts && member.points >= t.pts) notify('Reward unlocked 🎉', t.label + ' is now available.'); });
  return pts;
}
export async function enablePush() {
  if (!('Notification' in window)) return 'unsupported';
  const r = await Notification.requestPermission(); if (r === 'granted') notify('Notifications on', 'We will let you know about new drops and your rewards.'); return r;
}
export function toast(title, body) {
  let host = document.getElementById('toasts');
  if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.append(host); }
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<b></b><span></span>`; el.firstChild.textContent = title; el.lastChild.textContent = body;
  host.append(el); setTimeout(() => el.classList.add('out'), 4200); setTimeout(() => el.remove(), 4800);
}
export const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
