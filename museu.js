// Fatia 8: Museu do Dinheiro. Linha do tempo da história do dinheiro + quiz + coleção de peças.
import * as THREE from 'three';
import * as ECO from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const M = () => { const s = S(); s.museu = s.museu || { seen: {}, quiz: 0, ok: 0 }; return s.museu; };
const SALAS = [
  { id: 'troca', e: '🐄', t: 'Escambo', ano: 'Antes das moedas', txt: 'Antigamente, as pessoas trocavam coisa por coisa: uma galinha por um saco de milho. O problema era a "coincidência de desejos": o outro precisava querer exatamente o que você tinha. Por isso surgiram mercadorias aceitas por todos, como sal, gado e conchas.', fato: 'A palavra "salário" vem de "sal", usado como pagamento em Roma.' },
  { id: 'moeda', e: '🪙', t: 'As primeiras moedas', ano: 'cerca de 600 a.C.', txt: 'Os primeiros metais com valor carimbado apareceram na Lídia (hoje Turquia). Moedas de ouro e prata eram fáceis de carregar, contar e guardar, e todos confiavam no valor do metal.', fato: 'No Brasil colonial, a primeira casa de moeda abriu na Bahia, em 1694.' },
  { id: 'papel', e: '💵', t: 'Papel-moeda', ano: 'século 7 a 13', txt: 'Na China surgiram os primeiros papéis que valiam moedas. Carregar papel era mais leve do que carregar metal. A confiança passou a vir de quem emitia o papel, o governo ou o banco.', fato: 'Hoje quem imprime as cédulas do real é o Banco Central, junto com a Casa da Moeda.' },
  { id: 'inflacao', e: '📈', t: 'Hiperinflação no Brasil', ano: 'décadas de 1980 e 1990', txt: 'Os preços subiam todo dia. O dinheiro perdia valor tão rápido que as pessoas corriam ao mercado assim que recebiam. O Brasil trocou de moeda várias vezes: cruzeiro, cruzado, cruzado novo, cruzeiro real.', fato: 'Em alguns meses de 1993 e 1994, os preços subiram mais de 40% em um único mês.' },
  { id: 'real', e: '🇧🇷', t: 'O Plano Real', ano: '1994', txt: 'Em 1º de julho de 1994 nasceu o real. O plano controlou a inflação e devolveu a confiança na moeda. Quem poupava passou a conseguir planejar o futuro.', fato: 'O real é a moeda do Brasil desde 1994, e a sigla é R$.' },
  { id: 'cartao', e: '💳', t: 'Cartão e dinheiro digital', ano: 'séculos 20 e 21', txt: 'O cartão de crédito deixou comprar agora e pagar depois. Depois vieram o débito, o internet banking e as carteiras digitais. O dinheiro passou a viajar como número, não como papel.', fato: 'A maior parte do dinheiro hoje existe só em registros digitais.' },
  { id: 'pix', e: '📲', t: 'Pix', ano: '2020', txt: 'O Pix, lançado pelo Banco Central em novembro de 2020, permite transferências instantâneas, a qualquer hora, de graça para pessoas. Ficou muito popular, e também atraiu golpistas.', fato: 'Nunca passe a chave Pix ou códigos para estranhos, e desconfie de pressa e de "prêmios".' },
];
const QUIZ = [
  { q: 'Qual era o grande problema do escambo?', o: [['Precisar achar alguém que queira exatamente o que você tem', 1], ['As moedas eram pesadas demais', 0], ['Não existia sal', 0]], s: 'troca' },
  { q: 'Por que o papel-moeda foi uma vantagem sobre as moedas de metal?', o: [['Era mais leve de carregar', 1], ['Era feito de ouro', 0], ['Não precisava de confiança', 0]], s: 'papel' },
  { q: 'O que acontece na hiperinflação?', o: [['O dinheiro perde valor muito rápido e os preços sobem todo dia', 1], ['Os preços caem todo dia', 0], ['Todo mundo fica mais rico', 0]], s: 'inflacao' },
  { q: 'Em que ano nasceu o real?', o: [['1994', 1], ['1964', 0], ['2020', 0]], s: 'real' },
  { q: 'Qual a vantagem do Pix?', o: [['Transferência instantânea, a qualquer hora', 1], ['Só funciona de dia útil', 0], ['Nunca sofre golpes', 0]], s: 'pix' },
  { q: 'De onde vem a palavra "salário"?', o: [['Do sal, usado como pagamento antigamente', 1], ['De um rei chamado Salário', 0], ['Do verbo salvar', 0]], s: 'troca' },
];
const modal = () => { const m = $('mbody'); m.className = 'card wide band-' + S().band; return m; };
const frame = (title, inner, back) => { const m = modal(); m.innerHTML = `<div class="top-line"><h2>${title}</h2><button class="sm" id="cl">${back ? '← Voltar' : 'Sair'}</button></div>${inner}`; $('cl').onclick = back || close; $('modal').classList.remove('hidden'); return m; };
const close = () => { $('modal').classList.add('hidden'); C.hud(); C.save(); };

function openMuseu() {
  const m = M(); const n = Object.keys(m.seen).length;
  const el = frame('🏛️ Museu do Dinheiro', `<p class="sub">🖼️ Salas visitadas: ${n} de ${SALAS.length}</p><p class="lesson">Viaje pela história do dinheiro. Visite cada sala para ganhar uma peça da coleção.</p>
  ${SALAS.map((s) => `<button class="big alt" data-s="${s.id}">${m.seen[s.id] ? '✅' : s.e} ${esc(s.t)}</button>`).join('')}
  <button class="big" id="qz" ${n < 3 ? 'disabled' : ''}>🎓 Quiz do Museu${n < 3 ? ' (visite 3 salas)' : ''}</button>`);
  el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => sala(b.dataset.s)));
  if (n >= 3) $('qz').onclick = quiz;
}
function sala(id) {
  const s = SALAS.find((x) => x.id === id), m = M(); const first = !m.seen[id];
  if (first) { m.seen[id] = Date.now(); C.save(); ECO.gain(3); }
  frame(`${s.e} ${esc(s.t)}`, `<div class="exp"><b>${esc(s.ano)}</b></div><p class="lesson">${esc(s.txt)}</p><div class="exp">💡 ${esc(s.fato)}</div>${first ? '<p class="tiny">🖼️ Peça nova na sua coleção! +3 moedas</p>' : ''}<button class="big" id="ok">Voltar ao museu</button>`, openMuseu);
  $('ok').onclick = openMuseu;
}
function quiz() {
  const m = M(); const n = S().band === 'a' ? 3 : 4; const qs = shuffle(QUIZ.filter((q) => m.seen[q.s])).slice(0, n); let i = 0, hit = 0;
  const rnd = () => { const r = qs[i]; const el = frame(`🎓 Pergunta ${i + 1} de ${qs.length}`, `<p class="lesson">${esc(r.q)}</p>${shuffle(r.o).map((o) => `<button class="big alt" data-o="${r.o.indexOf(o)}">${esc(o[0])}</button>`).join('')}<div id="fb"></div>`, openMuseu);
    el.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { const ok = r.o[+b.dataset.o][1]; el.querySelectorAll('[data-o]').forEach((x) => x.remove()); if (ok) { hit++; m.ok++; ECO.gain(4); } m.quiz++; C.save(); $('fb').innerHTML = `<div class="exp">${ok ? '✅ <b>Isso mesmo!</b> +4 moedas' : '😬 <b>Quase.</b> Releia a sala do museu para fixar.'}</div><button class="big" id="nx">Continuar</button>`; $('nx').onclick = () => { i++; i < qs.length ? rnd() : end(); }; })); };
  const end = () => { frame(`${hit === qs.length ? '🏆' : '👏'} ${hit} de ${qs.length} certas`, '<p class="lesson">Entender de onde o dinheiro veio ajuda a entender para onde ele vai. Volte quando quiser!</p><button class="big" id="ok">Voltar ao museu</button>', openMuseu); $('ok').onclick = openMuseu; };
  rnd();
}
function lab(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fef3c7ee'; g.beginPath(); g.roundRect(6, 6, 500, 116, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = '#92400e'; g.stroke();
  g.fillStyle = '#78350f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 44px system-ui,sans-serif'; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(8, 2, 1); sp.position.set(x, y, z); sp.renderOrder = 10; C.scene.add(sp); return sp;
}
export async function init(ctx) {
  C = ctx; M();
  const [x, z, rot] = [-40, 38, Math.PI];
  const b = await C.inst('models/sub/building-type-e.glb', 11); b.position.set(x, 0, z); b.rotation.y = rot; C.scene.add(b);
  const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
  C.colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
  C.doors.museu = new THREE.Vector3(x + Math.sin(rot) * (size.z / 2 + 3), 0, z + Math.cos(rot) * (size.z / 2 + 3));
  lab('🏛️ Museu do Dinheiro', x, size.y + 2.5, z);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.5 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors.museu.x, 0.06, C.doors.museu.z); C.scene.add(rug);
  C.SPOTS.museu = { emoji: '🏛️', name: 'Museu do Dinheiro', open: openMuseu };
}
export const _dbg = { openMuseu };
