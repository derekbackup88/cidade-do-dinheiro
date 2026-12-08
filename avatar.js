// Visual do avatar: itens comprados na loja (camisa, calça, tênis, boné, óculos).
import * as THREE from 'three';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); m.userData.acc = 1; return m; };
const SLOTS = { shirt: '👕 Camisas', pants: '👖 Calças', shoes: '👟 Tênis', hat: '🧢 Bonés', glasses: '🕶️ Óculos' };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export const ITEMS = [
  { id: 'cam_verm', slot: 'shirt', name: 'Camiseta vermelha', price: 25, col: 0xef4444 },
  { id: 'cam_azul', slot: 'shirt', name: 'Camiseta azul', price: 25, col: 0x3b82f6 },
  { id: 'cam_time', slot: 'shirt', name: 'Camisa do time', price: 45, col: 0x16a34a, stripe: 0xfacc15 },
  { id: 'cal_jeans', slot: 'pants', name: 'Calça jeans', price: 30, col: 0x1e40af },
  { id: 'cal_berm', slot: 'pants', name: 'Bermuda laranja', price: 25, col: 0xf59e0b, short: 1 },
  { id: 'cal_preta', slot: 'pants', name: 'Calça preta', price: 35, col: 0x1f2937 },
  { id: 'te_verm', slot: 'shoes', name: 'Tênis vermelho', price: 40, col: 0xdc2626 },
  { id: 'te_neon', slot: 'shoes', name: 'Tênis neon', price: 55, col: 0x22d3ee },
  { id: 'bo_azul', slot: 'hat', name: 'Boné azul', price: 20, col: 0x2563eb },
  { id: 'bo_verm', slot: 'hat', name: 'Boné vermelho', price: 20, col: 0xdc2626 },
  { id: 'coroa', slot: 'hat', name: 'Coroa dourada', price: 90, col: 0xfacc15 },
  { id: 'ol_escuro', slot: 'glasses', name: 'Óculos escuros', price: 15, col: 0x111827 },
  { id: 'ol_redondo', slot: 'glasses', name: 'Óculos redondos', price: 20, col: 0xf59e0b, lens: 0xbae6fd },
];
const byId = (id) => ITEMS.find((i) => i.id === id);
function strip(o) { for (const c of o.children.slice()) if (c.userData.acc) { o.remove(c); c.geometry.dispose(); c.material.dispose(); } }
export function apply(player) {
  if (!player || !C) return;
  const g = (n) => player.inner.getObjectByName(n);
  const torso = g('torso'), head = g('head'), la = g('arm-left'), ra = g('arm-right'), ll = g('leg-left'), rl = g('leg-right');
  [torso, head, la, ra, ll, rl].forEach((o) => o && strip(o));
  const eq = S().equip || {};
  const sh = byId(eq.shirt), pa = byId(eq.pants), so = byId(eq.shoes), ha = byId(eq.hat), gl = byId(eq.glasses);
  if (sh) {
    torso.add(box(0.86, 0.92, 0.66, sh.col, 0, 0.75, 0));
    if (sh.stripe) torso.add(box(0.88, 0.16, 0.68, sh.stripe, 0, 0.75, 0));
    la.add(box(0.46, 0.5, 0.46, sh.col, 0.2, -0.12, 0)); ra.add(box(0.46, 0.5, 0.46, sh.col, -0.2, -0.12, 0));
  }
  if (pa) { const h = pa.short ? 0.46 : 0.74; for (const l of [ll, rl]) l.add(box(0.45, h, 0.45, pa.col, 0, -h / 2, 0)); torso.add(box(0.84, 0.14, 0.64, pa.col, 0, 0.36, 0)); }
  if (so) for (const l of [ll, rl]) { l.add(box(0.46, 0.2, 0.58, so.col, 0, -0.9, 0.06)); l.add(box(0.47, 0.06, 0.59, 0xffffff, 0, -0.98, 0.06)); }
  if (ha) {
    if (ha.id === 'coroa') { head.add(box(8.6, 1.4, 8.6, ha.col, 0, 8.7, 0)); for (const [x, z] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4], [0, 0]]) head.add(box(1.2, 1.6, 1.2, ha.col, x, 9.9, z)); }
    else { head.add(box(8.6, 1.9, 8.6, ha.col, 0, 8.3, 0)); head.add(box(8.6, 0.7, 4, ha.col, 0, 7.5, 6)); }
  }
  if (gl) {
    const lens = gl.lens || gl.col;
    head.add(box(3, 2.2, 0.7, lens, -2, 4.9, 4.2)); head.add(box(3, 2.2, 0.7, lens, 2, 4.9, 4.2));
    if (gl.lens) { head.add(box(3.6, 2.8, 0.5, gl.col, -2, 4.9, 4.0)); head.add(box(3.6, 2.8, 0.5, gl.col, 2, 4.9, 4.0)); }
    head.add(box(1.4, 0.5, 0.7, gl.col, 0, 5.3, 4.2));
    head.add(box(0.6, 0.6, 8.4, gl.col, -3.7, 5.3, 0)); head.add(box(0.6, 0.6, 8.4, gl.col, 3.7, 5.3, 0));
  }
}
let open = false;
export const isOpen = () => open;
let tab = 'shirt';
export function openCloset() {
  const s = S(); const owned = s.owned || (s.owned = []); const eq = s.equip || (s.equip = {});
  open = true;
  const p = $('pbody'); const panel = $('panel'); panel.classList.add('sheet'); p.dataset.closet = 1;
  const sc = p.scrollTop;
  p.innerHTML = `<div class="top-line"><h3 style="margin:0">👕 Visual de ${s.name || 'você'}</h3><button class="sm" id="x">Pronto</button></div>
  <div class="kv"><span>🪙 Moedas</span><b>${s.coins}</b></div>
  <div class="seg tabs">${Object.keys(SLOTS).map((k) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${SLOTS[k].split(' ')[0]}</button>`).join('')}</div>
  <p class="tiny">${SLOTS[tab]} (imposto de 10% já incluso no preço)</p>
  ${ITEMS.filter((i) => i.slot === tab).map((i) => { const has = owned.includes(i.id), on = eq[tab] === i.id; return `<div class="row"><div><span class="sw" style="background:${hex(i.col)}"></span> <b>${i.name}</b></div><div class="st">${has ? `<button class="sm" data-e="${i.id}">${on ? 'Tirar' : 'Vestir'}</button>` : `<button class="sm" data-b="${i.id}" ${s.coins < i.price ? 'disabled' : ''}>Comprar 🪙 ${i.price}</button>`}</div></div>`; }).join('')}`;
  panel.classList.remove('hidden');
  $('x').onclick = () => { open = false; delete p.dataset.closet; panel.classList.remove('sheet'); C.closePanel(); C.save(); };
  p.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { tab = b.dataset.t; openCloset(); }));
  p.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => { const i = byId(b.dataset.e); eq[i.slot] = eq[i.slot] === i.id ? null : i.id; apply(C.player()); C.save(); openCloset(); }));
  p.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { const i = byId(b.dataset.b); if (s.coins < i.price) return; s.coins -= i.price; owned.push(i.id); eq[i.slot] = i.id; C.taxOn(i.price); apply(C.player()); C.hud(); C.save(); C.toast(`Você comprou ${i.name}! 🎉`); openCloset(); }));
  p.scrollTop = sc;
}
export function init(ctx) { C = ctx; const s = S(); if (!s.owned) s.owned = []; if (!s.equip) s.equip = {}; }
