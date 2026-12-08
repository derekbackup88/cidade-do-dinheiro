// Fatia 6: Psicologia do Consumo. Loja "Mega Promo" (armadilhas de marketing) + Teste da Espera (lista de desejos).
import * as THREE from 'three';
import * as ECO from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DAY = 86400000, AULA = 180000;
const waitMs = () => (S().aula ? AULA : DAY);
const pts = () => (S().consumo && S().consumo.pts) || 0;
const addPts = (n) => { const s = S(); s.consumo = s.consumo || { pts: 0, ok: 0, trap: 0 }; s.consumo.pts += n; C.save(); };
const fmtLeft = (ms) => { const m = Math.ceil(ms / 60000); return m >= 120 ? `${Math.floor(m / 60)} h` : m >= 60 ? `1 h ${m - 60} min` : `${Math.max(1, m)} min`; };

// ---------- armadilhas ----------
const ITEM = [['👕', 'camiseta'], ['🎒', 'mochila'], ['🧢', 'boné'], ['🎧', 'fone de ouvido'], ['⚽', 'bola']];
const TRAPS = {
  metade(b) { const [e, n] = pick(ITEM), p = pick([20, 30, 40]); return { sign: `<div class="sale red"><b>METADE DO DOBRO!</b><br>${e} ${n}: ${p} 🪙</div>`, q: `A ${n} custava ${p} moedas. A placa diz "metade do dobro". Qual é o desconto de verdade?`, opts: [['Nenhum: o dobro de ' + p + ' é ' + p * 2 + ', e a metade disso é ' + p + ' de novo', 1], ['50% de desconto', 0], ['Economizei ' + p / 2 + ' moedas', 0]], why: `Dobro de ${p} = ${p * 2}. Metade de ${p * 2} = ${p}. O preço é o mesmo! A frase parece desconto, mas não é. Faça a conta antes de acreditar na placa.` }; },
  timer(b) { return { sign: '<div class="sale red"><b>⏰ OFERTA ACABA EM <span class="cd">0:10</span></b><br>Corra! Só hoje!</div>', q: 'Você percebe que o cronômetro volta para 0:10 toda hora. O que fazer?', opts: [['Ignorar a pressa, comparar preços e decidir com calma', 1], ['Comprar já, antes de acabar', 0], ['Pedir moedas emprestadas para não perder', 0]], why: 'Cronômetro que reinicia é urgência falsa: a loja quer que você decida com medo, não com a cabeça. Oferta de verdade tem data e hora claras.' }; },
  leve3(b) { const [e, n] = pick(ITEM), p = pick([8, 10, 12]), pack = p * 3 + pick([3, 4, 6]); return { sign: `<div class="sale yel"><b>LEVE 3 E ECONOMIZE!</b><br>${e} ${n}: 1 por ${p} 🪙 · 3 por <b>${pack}</b> 🪙</div>`, q: `Você precisa de 1 ${n}. Qual escolha sai mais barata por unidade?`, opts: [[`Levar só 1 (${p} 🪙 cada)`, 1], [`Levar 3 (${(pack / 3).toFixed(2).replace('.', ',')} 🪙 cada)`, 0], ['Tanto faz', 0]], why: `Levar 3 custa ${pack}, ou ${(pack / 3).toFixed(2).replace('.', ',')} por unidade, mais que os ${p} da unidade avulsa. "Leve mais" nem sempre economiza. Compare o preço por unidade.` }; },
  falso(b) { const p = pick([60, 80, 100]), now = Math.round(p * 0.7), ontem = Math.round(p * 0.62); return { sign: `<div class="sale yel"><b>DE ${p} POR ${now}! 30% OFF</b><br>🏷️ Preço antigo riscado: <s>${p}</s></div>`, q: `Você lembra que ontem esse produto custava ${ontem} moedas. A promoção é boa?`, opts: [[`Não, hoje está mais caro (${now}) do que ontem (${ontem})`, 1], ['Sim, 30% de desconto é sempre bom', 0], ['Sim, o preço antigo era mais alto', 0]], why: `O "preço antigo" foi inflado antes da promoção. Guarde o preço que você viu antes: o desconto de verdade é comparado com o preço real de ontem.` }; },
  ultimas(b) { return { sign: '<div class="sale red"><b>🔥 ÚLTIMAS 2 UNIDADES!</b><br>Todo mundo quer!</div>', q: 'Esta placa está igual há várias semanas, sempre com "2 unidades". Isso provavelmente é...', opts: [['Pressão para você comprar sem pensar', 1], ['Um aviso honesto de que vai acabar', 0], ['Sinal de que o produto é raro e valioso', 0]], why: 'Escassez falsa ("últimas unidades") é um truque para criar medo de perder. Se acabar, outro produto parecido aparece. Compre pelo que você precisa, não pelo medo.' }; },
  frete(b) { const it = pick([20, 24]), fr = 10; return { sign: `<div class="sale yel"><b>FRETE GRÁTIS acima de 50 🪙!</b><br>🎁 Seu item: ${it} 🪙 · frete: ${fr} 🪙</div>`, q: `Você só precisa de um item de ${it}. Para ganhar frete grátis, teria que comprar mais 2 itens que você não precisa (total 50). O que é mais esperto?`, opts: [[`Pagar o frete e comprar só o que preciso (${it + fr} 🪙)`, 1], ['Comprar os 2 extras e levar tudo por 50 🪙', 0], ['Comprar 5 itens para garantir o frete grátis', 0]], why: `Pagando o frete você gasta ${it + fr}. "Frete grátis" te faz gastar 50. O frete grátis custou mais que o frete!` }; },
};
const POOL = { a: ['timer', 'ultimas', 'leve3'], b: ['metade', 'timer', 'leve3', 'ultimas', 'frete'], c: ['metade', 'timer', 'leve3', 'falso', 'ultimas', 'frete'] };

let timerH = null;
function openPromo() {
  const s = S(); const b = s.band; const rounds = shuffle(POOL[b]).slice(0, b === 'a' ? 3 : 4).map((k) => ({ k, ...TRAPS[k](b) }));
  let i = 0, hit = 0; const m = $('mbody');
  const shell = (inner) => { m.className = 'card wide band-' + b; m.innerHTML = `<div class="top-line"><h2>🏷️ Loja Mega Promo</h2><button class="sm" id="cl">Sair</button></div><p class="sub">🧠 Consumo Consciente: <b>${pts()}</b> pontos</p>${inner}`; $('modal').classList.remove('hidden'); $('cl').onclick = close; };
  const close = () => { clearInterval(timerH); $('modal').classList.add('hidden'); C.hud(); C.save(); };
  const intro = () => { shell(`<p class="lesson">Cuidado! A Mega Promo é cheia de pegadinhas de marketing. Leia cada placa com atenção, faça as contas e escolha a atitude mais esperta. Quem não cai na armadilha ganha pontos de <b>Consumo Consciente</b>.</p><button class="big" id="go">Entrar na loja ▶</button>`); $('go').onclick = round; };
  const round = () => {
    const r = rounds[i]; clearInterval(timerH);
    shell(`<div class="exp">Placa ${i + 1} de ${rounds.length}</div>${r.sign}<p class="lesson">${esc(r.q)}</p>${shuffle(r.opts).map((o, j) => `<button class="big alt" data-o="${r.opts.indexOf(o)}">${esc(o[0])}</button>`).join('')}<div id="fb"></div>`);
    const cd = m.querySelector('.cd'); if (cd) { let t = 10; timerH = setInterval(() => { t = t <= 1 ? 10 : t - 1; cd.textContent = '0:' + String(t).padStart(2, '0'); }, 1000); }
    m.querySelectorAll('[data-o]').forEach((bt) => (bt.onclick = () => {
      clearInterval(timerH); const ok = r.opts[+bt.dataset.o][1];
      m.querySelectorAll('[data-o]').forEach((x) => x.remove());
      if (ok) { hit++; addPts(10); s.consumo.ok++; ECO.gain(4); } else { addPts(0); s.consumo.trap = (s.consumo.trap || 0) + 1; }
      $('fb').innerHTML = `<div class="exp">${ok ? '✅ <b>Boa!</b> Você não caiu na armadilha. +10 pontos' : '😬 <b>Caiu na pegadinha.</b> Quase todo mundo cai na primeira vez.'}<br><br>${r.why}</div><button class="big alt" id="nx">${i + 1 < rounds.length ? 'Próxima placa ▶' : 'Ver resultado ▶'}</button>`;
      $('nx').onclick = () => { i++; i < rounds.length ? round() : end(); };
    }));
  };
  const end = () => { shell(`<h2>${hit === rounds.length ? '🏆' : hit >= rounds.length / 2 ? '👏' : '📚'} ${hit} de ${rounds.length} armadilhas evitadas</h2><p class="lesson">${hit === rounds.length ? 'Consumidor consciente de verdade! Nada engana você.' : 'Antes de comprar: faça a conta, compare preços, ignore a pressa e pergunte "eu preciso disso?".'}</p><button class="big alt" id="again">Jogar de novo</button><button class="big" id="ok">Sair</button>`); $('again').onclick = openPromo; $('ok').onclick = close; };
  intro();
}

// ---------- Teste da Espera ----------
const wish = () => (S().wish = S().wish || []);
function impulse(it, pr, buy, re) {
  const s = S(); if (!(pr >= 25 && pr >= s.coins * 0.4)) return false;
  const m = $('mbody'); m.className = 'card wide band-' + s.band;
  const w = wish().find((x) => x.id === it.id);
  m.innerHTML = `<h2>💭 Teste da Espera</h2><p class="lesson">${it.emoji} <b>${esc(it.name)}</b> custa <b>${pr} 🪙</b>, ${pr >= s.coins * 0.7 ? 'quase todo o seu dinheiro' : 'uma boa parte das suas moedas'}. Compra grande merece pensar: você <b>precisa</b> ou só <b>quer</b>? Dormir sobre o assunto ajuda a decidir.</p>
  <button class="big alt" id="sl">🌙 Dormir sobre o assunto (${s.aula ? '3 min' : '1 dia'})</button><button class="big" id="by" style="background:#ef4444;box-shadow:0 4px 0 #991b1b">Comprar agora mesmo</button>`;
  $('modal').classList.remove('hidden');
  $('sl').onclick = () => { if (!w) wish().push({ id: it.id, at: Date.now(), ready: Date.now() + waitMs() }); C.save(); $('modal').classList.add('hidden'); ECO.toast(`🌙 ${it.emoji} ${it.name} foi para a lista de desejos. Volte em ${s.aula ? '3 minutos' : '1 dia'} para decidir.`, 4500); re(); };
  $('by').onclick = () => { $('modal').classList.add('hidden'); buy(); };
  return true;
}
function walletExtra() {
  const l = wish(); const s = S(); const its = ECO.itemsList();
  if (!l.length) return `<h3>🌙 Lista de desejos</h3><p class="tiny">Em compras grandes, o jogo te oferece "Dormir sobre o assunto". ${s.aula ? '🎓 Modo aula ligado: espera de 3 minutos.' : 'Espera de 1 dia real.'}</p><div class="kv"><span>🧠 Consumo Consciente</span><b>${pts()} pts</b></div>`;
  return `<h3>🌙 Lista de desejos</h3><div class="kv"><span>🧠 Consumo Consciente</span><b>${pts()} pts</b></div>${l.map((w, i) => { const it = its.find((x) => x.id === w.id); const left = w.ready - Date.now(); return `<div class="row"><div>${it.emoji} <b>${esc(it.name)}</b><br><small>${left > 0 ? '⏳ faltam ' + fmtLeft(left) + ' para decidir' : '✅ Já dormiu sobre o assunto. E agora?'}</small></div><div class="st">${left > 0 ? '' : `<button class="sm" data-wk="${i}">Ainda quero</button><br><button class="sm" data-wd="${i}">Desisti</button>`}</div></div>`; }).join('')}`;
}
function walletBind(p, re, doBuy) {
  const its = ECO.itemsList();
  p.querySelectorAll('[data-wk]').forEach((b) => (b.onclick = () => { const w = wish()[+b.dataset.wk]; const it = its.find((x) => x.id === w.id); const pr = ECO.priceOf(it); if (S().coins < pr) { ECO.toast('Moedas insuficientes agora. Continue juntando!'); return; } wish().splice(+b.dataset.wk, 1); addPts(5); doBuy(it, pr); ECO.toast('🧠 +5 pontos: você esperou e comprou com a cabeça fria.'); }));
  p.querySelectorAll('[data-wd]').forEach((b) => (b.onclick = () => { wish().splice(+b.dataset.wd, 1); addPts(15); ECO.toast('🧠 +15 pontos! Percebeu que nem queria tanto e economizou moedas.', 4500); re(); }));
}

// ---------- loja no mapa ----------
function lab(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fef08aee'; g.beginPath(); g.roundRect(6, 6, 500, 116, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = '#dc2626'; g.stroke();
  g.fillStyle = '#7f1d1d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px system-ui,sans-serif'; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(8, 2, 1); sp.position.set(x, y, z); sp.renderOrder = 10; C.scene.add(sp); return sp;
}
export async function init(ctx) {
  C = ctx; const s = S();
  if (new URLSearchParams(location.search).get('aula') === '1') s.aula = true;
  ECO.hooks.impulse = impulse; ECO.hooks.walletExtra = walletExtra; ECO.hooks.walletBind = walletBind;
  const [x, z, rot] = [-12, 38, Math.PI];
  const b = await C.inst('models/sub/building-type-e.glb', 11); b.position.set(x, 0, z); b.rotation.y = rot; C.scene.add(b);
  const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
  C.colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
  C.doors.promo = new THREE.Vector3(x + Math.sin(rot) * (size.z / 2 + 3), 0, z + Math.cos(rot) * (size.z / 2 + 3));
  lab('🏷️ Mega Promo', x, size.y + 2.5, z);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.5 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors.promo.x, 0.06, C.doors.promo.z); C.scene.add(rug);
  C.SPOTS.promo = { emoji: '🏷️', name: 'Loja Mega Promo', open: openPromo };
}
export const _dbg = { openPromo, impulse };
