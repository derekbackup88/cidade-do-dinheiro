// Economia Viva (fatia 1): imposto com retorno, imprevistos + reserva, oferta e procura.
import * as THREE from 'three';
let C = null; // contexto vindo do game.js
const $ = (id) => document.getElementById(id);
const TAX = 0.1;
const TIERS = [
  { need: 15, id: 'tela', name: 'Telão da Praça', emoji: '📺' },
  { need: 45, id: 'parque', name: 'Parque', emoji: '🌳' },
  { need: 100, id: 'skate', name: 'Pista de Skate', emoji: '🛹' },
];
const RATE = { a: 0, b: 0.05, c: 0.1 }; // juros da dívida por minuto (composto)
const ITEMS = [
  { id: 'tenis', name: 'Tênis', emoji: '👟', base: 40 },
  { id: 'bone', name: 'Boné', emoji: '🧢', base: 15 },
  { id: 'skin', name: 'Skin do avatar', emoji: '🎨', base: 30 },
  { id: 'sorvete', name: 'Sorvete', emoji: '🍦', base: 8 },
];
const demand = { tenis: 0, bone: 0, skin: 0, sorvete: 0 };
const EVENTS = [
  { emoji: '🚲', t: 'O pneu da sua bicicleta furou!', cost: { a: 10, b: 20, c: 35 } },
  { emoji: '🐶', t: 'Seu bichinho de estimação ficou doente e precisa do veterinário!', cost: { a: 12, b: 25, c: 45 } },
  { emoji: '🌧️', t: 'Choveu no dia da feira! Você precisa de uma capa de chuva e de uma barraca coberta.', cost: { a: 8, b: 18, c: 30 } },
  { emoji: '📱', t: 'A tela do seu celular quebrou!', cost: { a: 10, b: 22, c: 40 } },
];
const brl = (n) => '🪙 ' + Math.round(n);
const price = (it) => Math.max(1, Math.round(it.base * Math.min(2, Math.max(0.6, 1 + 0.12 * demand[it.id])) * mult()));
const tag = (it) => (demand[it.id] >= 2 ? '📈 Em alta' : demand[it.id] <= -1.5 ? '🏷️ Liquidação' : '');
const tierNow = () => TIERS.filter((t) => S().city >= t.need).length;
const S = () => C.S();
const BASE_SELIC = 10.5;
const sel = () => (S().macro && S().macro.selic) || BASE_SELIC;
export const selicNow = () => sel();
export const rateOf = (band) => RATE[band] * sel() / BASE_SELIC;
const evNow = () => { const m = S().macro; return m && m.ev && Date.now() < m.until ? m.ev : null; };
const mult = () => (evNow() === 'inflacao' ? 1.5 : evNow() === 'black' ? 0.6 : 1);
export function macroState() { const m = S().macro || {}; const ev = evNow(); return { ev, left: ev ? Math.max(0, Math.round((m.until - Date.now()) / 1000)) : 0, selic: sel() }; }
export function setEvent(ev, secs) { const s = S(); s.macro = s.macro || {}; s.macro.ev = ev; s.macro.until = ev ? Date.now() + secs * 1000 : 0;
  if (ev === 'black') for (const k in demand) demand[k] = Math.min(6, demand[k] + 2.5);
  if (ev === 'inflacao') for (const k in demand) demand[k] = Math.min(6, demand[k] + 1);
  C.save(); C.hud(); }
export function setSelic(v) { const s = S(); s.macro = s.macro || {}; s.macro.selic = v; C.save(); C.hud(); }

export function toast(msg, ms = 3200) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.add('hidden'), ms);
}

// ---------- imposto ----------
export function gain(n) {
  const s = S(); const tax = Math.floor(n * TAX);
  s.coins += n - tax; s.taxPaid = (s.taxPaid || 0) + tax;
  addCity(tax, true);
  if (tax > 0) toast(`+${n - tax} 🪙 · imposto ${tax} 🪙 foi para a cidade 🏛️`);
  C.hud(); C.save();
}
function addCity(tax, withTurma) {
  const s = S(); const before = tierNow();
  s.city += tax + (withTurma ? tax * 3 : 0); // a "turma" (simulada) contribui junto
  const now = tierNow();
  C.save();
  if (now > before) { for (let i = before; i < now; i++) buildImprovement(i); setTimeout(() => celebrate(TIERS[now - 1]), 1800); }
}
function celebrate(t) {
  if (C.modalOpen() || C.panelOpen()) return setTimeout(() => celebrate(t), 4000);
  const m = $('mbody'); m.className = 'card wide band-' + S().band;
  m.innerHTML = `<h2>${t.emoji} A cidade ganhou: ${t.name}!</h2><p class="lesson">Os impostos que você e a turma pagaram construíram isso. É assim que o imposto volta para todo mundo: praças, parques e escolas.</p><button class="big alt" id="ok">Ver na cidade</button>`;
  $('modal').classList.remove('hidden'); $('ok').onclick = () => $('modal').classList.add('hidden');
  C.speak(`A cidade ganhou ${t.name}! Os impostos viram melhorias para todos.`);
  focusOn(t.id);
}
const POS = { tela: [-16, -9], parque: [16, 9], skate: [-17, 11] };
function focusOn(id) { const p = POS[id]; if (p) C.lookAt(p[0], p[1]); }

// ---------- melhorias 3D ----------
const built = {};
const mat = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
function label(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffffee'; g.beginPath(); g.roundRect(6, 6, 500, 116, 36); g.fill();
  g.fillStyle = '#0f172a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px system-ui,sans-serif'; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(8, 2, 1); s.position.set(x, y, z); s.renderOrder = 10; C.scene.add(s);
}
async function buildImprovement(i) {
  const t = TIERS[i]; if (built[t.id]) return; built[t.id] = true;
  const [x, z] = POS[t.id]; const g = new THREE.Group(); g.position.set(x, 0, z);
  if (t.id === 'tela') {
    for (const dx of [-3, 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5, 0.5), mat(0x475569)); p.position.set(dx, 2.5, 0); g.add(p); }
    const fr = new THREE.Mesh(new THREE.BoxGeometry(8, 4.4, 0.6), mat(0x0f172a)); fr.position.set(0, 5.4, 0); g.add(fr);
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const k = c.getContext('2d');
    const gr = k.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, '#0ea5e9'); gr.addColorStop(1, '#22c55e'); k.fillStyle = gr; k.fillRect(0, 0, 512, 256);
    k.fillStyle = '#fff'; k.textAlign = 'center'; k.font = '800 54px system-ui,sans-serif'; k.fillText('FINANCITY', 256, 105); k.font = '700 36px system-ui,sans-serif'; k.fillText('Obrigado pelos impostos!', 256, 170);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.7), new THREE.MeshBasicMaterial({ map: tx })); sc.position.set(0, 5.4, 0.32); g.add(sc);
    C.colliders.push({ x, z, hw: 4, hd: 0.8 });
  } else if (t.id === 'parque') {
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(7, 36), mat(0x4ade80)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.05; g.add(lawn);
    const path = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.2, 36), mat(0xfde68a)); path.rotation.x = -Math.PI / 2; path.position.y = 0.07; g.add(path);
    const fo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 0.8, 16), mat(0x94a3b8)); fo.position.y = 0.4; g.add(fo);
    const wa = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.6, 16), mat(0x38bdf8, 0x0369a1)); wa.position.y = 0.55; g.add(wa);
    for (const a of [0.8, 2.4, 4.0, 5.5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.7), mat(0x92400e)); b.position.set(Math.cos(a) * 4.6, 0.4, Math.sin(a) * 4.6); b.rotation.y = -a + Math.PI / 2; g.add(b); }
    try { for (const [dx, dz] of [[-5, -4], [5, -4.5], [-5.2, 4], [5, 4.6]]) { const tr = await C.inst('models/sub/tree-large.glb', 14); tr.position.set(dx, 0, dz); g.add(tr); } } catch (e) {}
    C.colliders.push({ x, z, hw: 1.4, hd: 1.4 });
  } else if (t.id === 'skate') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 10), mat(0x94a3b8)); base.position.y = 0.1; g.add(base);
    for (const [dx, dz, ry] of [[-4, -2, 0], [4, 2, Math.PI]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 3.4), mat(0xf97316)); r.position.set(dx, 0.8, dz); r.rotation.set(0, ry, 0.38); g.add(r);
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1.6), mat(0x3b82f6)); box.position.set(0, 0.7, 0); g.add(box);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 0.2), mat(0xe2e8f0)); rail.position.set(0, 1.4, 3.4); g.add(rail);
  }
  C.scene.add(g); label(`${t.emoji} ${t.name}`, x, 9, z);
}
export async function buildAll() { for (let i = 0; i < tierNow(); i++) await buildImprovement(i); }

// ---------- imprevistos ----------
let lastEv = performance.now() - 15000;
export function triggerEvent(i) {
  const s = S(); const band = s.band;
  const ev = EVENTS[i == null ? Math.floor(Math.random() * EVENTS.length) : i]; const cost = Math.round(ev.cost[band] * (evNow() === 'inflacao' ? 1.5 : 1));
  lastEv = performance.now();
  const m = $('mbody'); m.className = 'card wide band-' + band;
  const hasRes = s.reserve >= cost;
  const loanTxt = band === 'a' ? 'Pedir emprestado (sem juros)' : 'Pedir emprestado ao banco';
  m.innerHTML = `<h2>${ev.emoji} Imprevisto!</h2><p class="lesson">${ev.t}<br><b>Custa ${brl(cost)}</b></p>
  <div class="kv"><span>🛟 Sua reserva</span><b>${brl(s.reserve)}</b></div><div class="kv"><span>🪙 Suas moedas</span><b>${brl(s.coins)}</b></div>
  <button class="sm" id="sp">🔊 Ouvir</button>
  ${hasRes ? '<button class="big alt" id="r">🛟 Pagar com a Reserva de Emergência</button>' : ''}
  ${s.coins >= cost ? '<button class="big" id="c">Pagar com minhas moedas</button>' : ''}
  ${!hasRes ? `<button class="big" id="l" style="background:#ef4444;box-shadow:0 4px 0 #991b1b">🏦 ${loanTxt}</button>` : ''}<div id="fb"></div>`;
  $('modal').classList.remove('hidden');
  const close = () => { $('modal').classList.add('hidden'); C.hud(); C.save(); };
  const fin = (html) => { m.querySelectorAll('.big').forEach((b) => b.remove()); $('fb').innerHTML = `<div class="exp">${html}</div><button class="big alt" id="ok">Continuar ▶</button>`; $('ok').onclick = close; C.hud(); C.save(); };
  $('sp').onclick = () => C.speak(ev.t + ` Custa ${cost} moedas.`);
  if ($('r')) $('r').onclick = () => { s.reserve -= cost; fin('✅ Você estava preparado! A <b>Reserva de Emergência</b> resolveu na hora, sem dívida e sem susto.'); };
  if ($('c')) $('c').onclick = () => { s.coins -= cost; fin('Você pagou com suas moedas, mas ficou com menos para os sonhos. Uma <b>reserva</b> guardada antes teria protegido você. Guarde um pouco na 💼 Carteira!'); };
  if ($('l')) $('l').onclick = () => { s.debt += cost; const r = rateOf(band);
    fin(band === 'a' ? 'Você pediu emprestado e precisa devolver. Dá para pagar com moedas na 💼 Carteira. Quem se prepara antes não precisa pedir emprestado!'
      : `🏦 Você pegou ${brl(cost)} emprestado. Os <b>juros compostos</b> (${(r * 100).toFixed(1).replace('.', ',')}% por minuto) fazem a dívida crescer sozinha, juros sobre juros. Pague logo na 💼 Carteira!`); };
}
function maybeEvent() {
  if ($('hud').classList.contains('hidden') || C.modalOpen() || C.panelOpen()) return;
  if (performance.now() - lastEv < 75000) return;
  if (Math.random() < 0.5) triggerEvent();
}

// ---------- tick da turma (oferta e procura) e dívida ----------
function tick() {
  const s = S(); const r = rateOf(s.band);
  if (s.debt > 0) s.debt *= Math.pow(1 + r, 15 / 60);
  if (s.reserve > 0) s.reserve *= 1 + 0.005 * (sel() / BASE_SELIC) * (15 / 60);
  if (evNow() === 'black') for (let i = 0; i < 3; i++) { const it = ITEMS[Math.floor(Math.random() * 4)]; demand[it.id] = Math.min(6, demand[it.id] + 0.8); }
  for (const k in demand) demand[k] = Math.max(-3, demand[k] - 0.4);
  const picks = [ITEMS[Math.floor(Math.random() * 4)], ITEMS[Math.floor(Math.random() * 4)]];
  for (const it of picks) { const before = tag(it); demand[it.id] = Math.min(6, demand[it.id] + 1.2);
    if (demand[it.id] >= 2 && before !== '📈 Em alta' && !C.modalOpen() && !C.panelOpen()) toast(`📈 ${it.emoji} ${it.name} ficou mais caro: a turma está comprando muito!`); }
  C.hud(); C.save();
  if (!$('panel').classList.contains('hidden') && $('pbody').dataset.w) openWallet(true);
}

// ---------- carteira ----------
export const hooks = {};
export const itemsList = () => ITEMS;
export const priceOf = (it) => price(it);
export function openWallet(keep) {
  const s = S(); const band = s.band; const t = tierNow(); const next = TIERS[t];
  const sc = $('pbody').scrollTop;
  const pct = next ? Math.min(100, Math.round(((s.city - (t ? TIERS[t - 1].need : 0)) / (next.need - (t ? TIERS[t - 1].need : 0))) * 100)) : 100;
  const bag = s.bag || (s.bag = {});
  const p = $('pbody'); p.dataset.w = 1;
  p.innerHTML = `<div class="top-line"><h2>💼 Carteira</h2><button class="sm" id="x">Fechar</button></div>
  <div class="kv"><span>🪙 Moedas</span><b>${brl(s.coins)}</b></div>
  <h3>🛟 Reserva de Emergência</h3>
  <p class="sub">${band === 'a' ? 'Um cofrinho para quando acontecer uma surpresa.' : 'Dinheiro guardado só para imprevistos. Ninguém sabe quando vão acontecer!'}</p>
  <div class="kv"><span>Guardado</span><b>${brl(s.reserve)}</b></div>${band === 'a' ? '' : `<p class="tiny">Rende ${(0.5 * sel() / BASE_SELIC).toFixed(2).replace('.', ',')}% por minuto (Selic ${sel().toString().replace('.', ',')}% ao ano)</p>`}
  <div class="seg"><button id="g10" ${s.coins < 10 ? 'disabled' : ''}>Guardar 10</button><button id="g50" ${s.coins < 50 ? 'disabled' : ''}>Guardar 50</button><button id="t10" ${s.reserve < 10 ? 'disabled' : ''}>Tirar 10</button></div>
  ${s.debt > 0.5 ? `<h3>🏦 Dívida</h3><div class="kv"><span>Você deve</span><b style="color:#dc2626">${brl(Math.ceil(s.debt))}</b></div>
    ${band === 'a' ? '' : `<p class="exp">Juros compostos de ${(rateOf(band) * 100).toFixed(1).replace('.', ',')}% por minuto (depende da Selic, hoje ${sel().toString().replace('.', ',')}% ao ano): em 5 minutos sem pagar, você deve ${brl(Math.ceil(s.debt * Math.pow(1 + rateOf(band), 5)))}.</p>`}
    <div class="seg"><button id="p10" ${s.coins < 1 ? 'disabled' : ''}>Pagar 10</button><button id="pall" ${s.coins < 1 ? 'disabled' : ''}>Pagar tudo (se der)</button></div>` : ''}
  <h3>🏛️ Barra da Cidade</h3>
  <p class="sub">${band === 'a' ? 'Um pedacinho das moedas vai para a cidade. Assim ela fica mais bonita!' : `Imposto de ${TAX * 100}% nas moedas ganhas e nas compras. Você pagou ${brl(s.taxPaid || 0)} até agora. A turma (simulada) paga junto.`}</p>
  <div class="bar" style="width:100%;height:18px"><i style="width:${pct}%;background:#22c55e"></i></div>
  <p class="tiny">${next ? `Próxima melhoria: ${next.emoji} ${next.name} (${pct}%)` : '🏆 Todas as melhorias construídas!'}</p>
  ${TIERS.map((x, i) => `<div class="kv"><span>${x.emoji} ${x.name}</span><b>${i < t ? '✅ construído' : '🔒 ' + x.need + ' 🏛️'}</b></div>`).join('')}
  ${hooks.walletExtra ? hooks.walletExtra() : ''}
  <h3>🛍️ Vitrine do Mercadinho</h3>
  <p class="sub">${band === 'a' ? 'Coisas para comprar. Quando muita gente quer, fica mais caro!' : 'Oferta e procura: quando muita gente compra o mesmo item, o preço sobe. Se ninguém compra, entra em liquidação.'}</p>
  ${ITEMS.map((it) => `<div class="row"><div>${it.emoji} <b>${it.name}</b> ${bag[it.id] ? `<small>(você tem ${bag[it.id]})</small>` : ''}<br><small>${tag(it) || 'preço normal'}</small></div><div class="st"><b>${brl(price(it))}</b><br><button class="sm" data-b="${it.id}" ${s.coins < price(it) ? 'disabled' : ''}>Comprar</button>${bag[it.id] ? `<button class="sm" data-s="${it.id}">Vender</button>` : ''}</div></div>`).join('')}
  <p class="tiny">Imposto de ${TAX * 100}% já incluso nos preços de compra e venda.</p>`;
  $('panel').classList.remove('hidden'); $('x').onclick = () => { delete p.dataset.w; C.closePanel(); };
  const re = () => openWallet(true);
  const mv = (id, d) => { if ($(id)) $(id).onclick = () => d(); };
  mv('g10', () => { s.coins -= 10; s.reserve += 10; C.hud(); C.save(); re(); });
  mv('g50', () => { s.coins -= 50; s.reserve += 50; C.hud(); C.save(); re(); });
  mv('t10', () => { s.reserve -= 10; s.coins += 10; C.hud(); C.save(); re(); });
  mv('p10', () => { const n = Math.min(10, s.coins, Math.ceil(s.debt)); s.coins -= n; s.debt = Math.max(0, s.debt - n); C.hud(); C.save(); re(); });
  mv('pall', () => { const n = Math.min(s.coins, Math.ceil(s.debt)); s.coins -= n; s.debt = Math.max(0, s.debt - n); C.hud(); C.save(); re(); });
  const doBuy = (it, pr) => { if (s.coins < pr) return; s.coins -= pr; bag[it.id] = (bag[it.id] || 0) + 1; demand[it.id] = Math.min(6, demand[it.id] + 1);
    addCity(Math.floor(pr * TAX), true); C.hud(); C.save(); toast(`Você comprou ${it.emoji} ${it.name} por ${pr} 🪙 (imposto ${Math.floor(pr * TAX)} foi para a cidade)`); re(); };
  p.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { const it = ITEMS.find((i) => i.id === b.dataset.b); const pr = price(it);
    if (s.coins < pr) return; if (hooks.impulse && hooks.impulse(it, pr, () => doBuy(it, pr), re)) return; doBuy(it, pr); }));
  if (hooks.walletBind) hooks.walletBind(p, re, doBuy);
  p.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { const it = ITEMS.find((i) => i.id === b.dataset.s); const pr = price(it);
    if (!bag[it.id]) return; const tx = Math.floor(pr * TAX); bag[it.id]--; s.coins += pr - tx; demand[it.id] = Math.max(-3, demand[it.id] - 1);
    addCity(tx, true); C.hud(); C.save(); toast(`Você vendeu ${it.emoji} ${it.name} e recebeu ${pr - tx} 🪙 (imposto ${tx})`); re(); }));
  if (keep) p.scrollTop = sc;
}

export function init(ctx) {
  C = ctx; const s = S();
  for (const [k, v] of [['macro', {}], ['reserve', 0], ['debt', 0], ['city', 0], ['taxPaid', 0], ['bag', {}]]) if (s[k] == null) s[k] = v;
  buildAll();
  setInterval(maybeEvent, 5000);
  setInterval(tick, 15000);
}
export const _dbg = { triggerEvent, demand, price, ITEMS };

export function taxOn(price) { const t = Math.floor(price * TAX); const s = S(); s.taxPaid = (s.taxPaid || 0) + t; addCity(t, true); }
