// Fatia 9: Jardim das Metas. Cada meta de poupança vira uma planta que cresce conforme o aluno guarda moedas. Só o nível da planta pode ser compartilhado com a turma.
import * as THREE from 'three';
import * as ECO from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const G = () => { const s = S(); s.jardim = s.jardim || { metas: [], done: 0 }; return s.jardim; };
export const nivel = (m) => Math.min(4, Math.floor((m.saved / m.alvo) * 4 + (m.saved >= m.alvo ? 0 : 0)));
const FASES = ['🌰', '🌱', '🌿', '🪴', '🌻'];
const NOMES = ['Tênis novo', 'Bicicleta', 'Passeio com a turma', 'Presente de aniversário', 'Fone de ouvido', 'Livro'];
const modal = () => { const m = $('mbody'); m.className = 'card wide band-' + S().band; return m; };
const frame = (title, inner, back) => { const m = modal(); m.innerHTML = `<div class="top-line"><h2>${title}</h2><button class="sm" id="cl">${back ? '← Voltar' : 'Sair'}</button></div>${inner}`; $('cl').onclick = back || close; $('modal').classList.remove('hidden'); return m; };
const close = () => { $('modal').classList.add('hidden'); C.hud(); C.save(); updatePlants(); };
const hooks = { onChange: null }; export const onChange = (f) => (hooks.onChange = f);
const ping = () => { C.save(); updatePlants(); if (hooks.onChange) hooks.onChange(G().metas.map((m) => ({ id: m.id, lvl: nivel(m) }))); };

function openJardim() {
  const g = G(); const s = S();
  const el = frame('🌻 Jardim das Metas', `<p class="lesson">Uma <b>meta</b> é algo que você quer comprar no futuro. Plante uma semente, e cada moeda que você <b>guarda</b> faz a planta crescer. Quando a meta fica completa, a planta floresce! Poupar é isso: juntar um pouco de cada vez.</p>
  ${g.metas.length ? g.metas.map((m, i) => { const n = nivel(m), pct = Math.min(100, Math.round((m.saved / m.alvo) * 100)); return `<div class="exp"><div class="kv"><span>${FASES[m.saved >= m.alvo ? 4 : n]} ${esc(m.nome)}</span><b>${m.saved} / ${m.alvo} 🪙</b></div><div style="background:#e5e7eb;border-radius:8px;height:10px;overflow:hidden"><div style="width:${pct}%;background:#22c55e;height:10px"></div></div>${m.saved >= m.alvo ? `<button class="big" data-r="${i}">🎉 Realizar a meta</button>` : `<button class="sm" data-w="${i}" data-n="5">Guardar 5 🪙</button> <button class="sm" data-w="${i}" data-n="10">Guardar 10 🪙</button>`}</div>`; }).join('') : '<div class="exp">Seu jardim está vazio.</div>'}
  <button class="big alt" id="nv" ${g.metas.length >= 3 ? 'disabled' : ''}>🌰 Plantar uma nova meta${g.metas.length >= 3 ? ' (máx. 3)' : ''}</button><p class="tiny">Moedas guardadas ficam na planta até você realizar a meta. Saldo: ${s.coins} 🪙</p>`);
  el.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { const m = g.metas[+b.dataset.w], n = Math.min(+b.dataset.n, m.alvo - m.saved); if (s.coins < n || n <= 0) { ECO.toast('Moedas insuficientes.'); return; } s.coins -= n; m.saved += n; C.hud(); ping(); if (m.saved >= m.alvo) ECO.toast('🌻 A planta floresceu! Meta completa!', 4000); openJardim(); }));
  el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { const i = +b.dataset.r, m = g.metas[i]; s.coins += m.alvo; g.metas.splice(i, 1); g.done++; ping(); C.hud(); ECO.toast(`🎉 Meta realizada! Você juntou ${m.alvo} 🪙 e pode gastar com calma.`, 4500); openJardim(); }));
  if ($('nv') && g.metas.length < 3) $('nv').onclick = nova;
}
function nova() {
  const g = G();
  const el = frame('🌰 Nova meta', `<p class="lesson">Escolha o que você quer juntar e quanto custa.</p>${NOMES.map((n, i) => `<button class="big alt" data-n="${i}">${esc(n)}</button>`).join('')}<div id="v"></div>`, openJardim);
  el.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { const nome = NOMES[+b.dataset.n]; $('v').innerHTML = `<h3>${esc(nome)}: quanto custa?</h3>${[20, 40, 60].map((a) => `<button class="big" data-a="${a}">${a} 🪙</button>`).join('')}`; el.querySelectorAll('[data-a]').forEach((c) => (c.onclick = () => { g.metas.push({ id: Date.now().toString(36), nome, alvo: +c.dataset.a, saved: 0 }); ping(); ECO.toast('🌰 Semente plantada!'); openJardim(); })); }));
}
let plants = [], grp = null;
function updatePlants() {
  if (!grp) return; plants.forEach((p) => (p.visible = false)); const ms = G().metas;
  plants.forEach((p, i) => { const m = ms[i]; if (!m) return; const n = m.saved >= m.alvo ? 4 : nivel(m); p.visible = true; p.userData.set(n); });
}
function makePlant(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.3, 12), new THREE.MeshLambertMaterial({ color: 0x78350f })); soil.position.y = 0.15; g.add(soil);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1, 6), new THREE.MeshLambertMaterial({ color: 0x16a34a })); g.add(stem);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshLambertMaterial({ color: 0x22c55e })); g.add(head);
  g.userData.set = (n) => { const h = 0.3 + n * 0.7; stem.scale.y = h; stem.position.y = 0.3 + h / 2; head.position.y = 0.3 + h + 0.2; head.scale.setScalar(0.4 + n * 0.25); head.material.color.set(n === 4 ? 0xfacc15 : 0x22c55e); };
  g.userData.set(0); g.visible = false; return g;
}
function lab(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#dcfce7ee'; g.beginPath(); g.roundRect(6, 6, 500, 116, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = '#15803d'; g.stroke();
  g.fillStyle = '#14532d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 44px system-ui,sans-serif'; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(8, 2, 1); sp.position.set(x, y, z); sp.renderOrder = 10; C.scene.add(sp); return sp;
}
export async function init(ctx) {
  C = ctx; G();
  const [x, z] = [-64, 38];
  // jardim aberto: canteiro com 3 vasos e uma placa (sem prédio)
  grp = new THREE.Group(); grp.position.set(x, 0, z);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 4), new THREE.MeshLambertMaterial({ color: 0xa16207 })); bed.position.y = 0.15; grp.add(bed);
  plants = [-4, 0, 4].map((dx) => { const p = makePlant(dx, 0); grp.add(p); return p; });
  C.scene.add(grp); C.colliders.push({ x, z, hw: 6.3, hd: 2.3 });
  lab('🌻 Jardim das Metas', x, 5, z);
  C.doors.jardim = new THREE.Vector3(x, 0, z + 5);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.5 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors.jardim.x, 0.06, C.doors.jardim.z); C.scene.add(rug);
  C.SPOTS.jardim = { emoji: '🌻', name: 'Jardim das Metas', open: openJardim };
  updatePlants();
}
export const _dbg = { openJardim, G };
