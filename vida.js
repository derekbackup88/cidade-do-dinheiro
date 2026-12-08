// Fatia 7: Vida Real Brasileira. Banco Cidadão: Score, Feirão Limpa Nome, débito x crédito (fatura), à vista x financiamento x consórcio, aluguel de barraca.
import * as THREE from 'three';
import * as ECO from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const CICLO = 300000; // "semana" do jogo = 5 minutos (decisão do Derek)
const V = () => { const s = S(); s.vida = s.vida || {}; const v = s.vida; if (v.score == null) v.score = 500; v.fatura = v.fatura || 0; v.pts = v.pts || 0; v.divida = v.divida || 0; v.venc = v.venc || 0; v.minPago = v.minPago || 0; v.mult = v.mult || 0; return v; };
const spend = (n) => { S().coins -= n; C.hud(); C.save(); };
const setScore = (d) => { const v = V(); v.score = Math.max(0, Math.min(1000, v.score + d)); C.save(); };
const addPts = (n) => { V().pts += n; C.save(); };
const faixa = (sc) => (sc < 300 ? ['Muito baixo', '#dc2626'] : sc < 500 ? ['Baixo', '#ea580c'] : sc < 700 ? ['Bom', '#ca8a04'] : sc < 900 ? ['Muito bom', '#16a34a'] : ['Excelente', '#0d9488']);
const left = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const JUROS = 0.12, MULTA = 0.02, MINIMO = 0.3;

// ---------- fatura (cartão de crédito) ----------
function tickFatura() {
  const v = V(); if (v.fatura <= 0 || !v.venc || Date.now() < v.venc) return;
  const s = S();
  if (v.minPago) { // pagou só o mínimo: o resto vira rotativo com juros
    const j = Math.ceil(v.fatura * JUROS); v.fatura += j; v.venc = Date.now() + CICLO; v.minPago = 0;
    setScore(-20); ECO.toast(`💳 Fatura virou rotativo: juros de ${j} 🪙 (${Math.round(JUROS * 100)}% por semana!)`, 5000);
  } else {
    const m = Math.ceil(v.fatura * MULTA), j = Math.ceil(v.fatura * JUROS); v.fatura += m + j; v.venc = Date.now() + CICLO; v.mult++;
    setScore(-60); ECO.toast(`⚠️ Fatura atrasada! Multa ${m} 🪙 + juros ${j} 🪙. Seu score caiu.`, 5500);
  }
  if (s.coins < 0) s.coins = 0; C.hud(); C.save();
}
function payFatura(total) {
  const v = V(), s = S(); if (v.fatura <= 0) return;
  if (total) {
    if (s.coins < v.fatura) { ECO.toast('Moedas insuficientes para pagar a fatura toda.'); return; }
    const noPrazo = Date.now() < v.venc; spend(v.fatura); v.fatura = 0; v.venc = 0; v.minPago = 0;
    if (noPrazo) { setScore(+25); addPts(10); ECO.toast('✅ Fatura paga em dia! Score +25, sem juros.', 4000); } else ECO.toast('Fatura quitada.');
  } else {
    const mn = Math.ceil(v.fatura * MINIMO); if (s.coins < mn) { ECO.toast('Moedas insuficientes nem para o mínimo.'); return; }
    spend(mn); v.fatura -= mn; v.minPago = 1; ECO.toast(`Você pagou o mínimo (${mn} 🪙). O resto vai render juros altos.`, 4500);
  }
  C.save();
}

// ---------- Banco: menu ----------
const modal = () => { const m = $('mbody'); m.className = 'card wide band-' + S().band; return m; };
const frame = (title, inner, back) => { const m = modal(); m.innerHTML = `<div class="top-line"><h2>${title}</h2><button class="sm" id="cl">${back ? '← Voltar' : 'Sair'}</button></div>${inner}`; $('cl').onclick = back || closeAll; $('modal').classList.remove('hidden'); return m; };
const closeAll = () => { $('modal').classList.add('hidden'); C.hud(); C.save(); };

function openBanco() {
  const v = V(); const [fx, cor] = faixa(v.score); const b = S().band;
  const m = frame('🏦 Banco Cidadão', `<p class="sub">🎓 Vida Real: ${v.pts} pts</p>
  <div class="exp"><div class="kv"><span>📊 Seu score</span><b style="color:${cor}">${v.score} · ${fx}</b></div>${v.fatura ? `<div class="kv"><span>💳 Fatura</span><b>${v.fatura} 🪙 · vence em ${left(v.venc - Date.now())}</b></div>` : ''}${v.divida ? `<div class="kv"><span>📛 Dívida (nome sujo)</span><b>${v.divida} 🪙</b></div>` : ''}</div>
  <button class="big alt" data-a="score">📊 O que é o Score?</button>
  <button class="big alt" data-a="feirao">📛 Feirão Limpa Nome</button>
  <button class="big alt" data-a="cartao">💳 Débito ou crédito? (Lojinha + fatura)</button>
  ${b === 'a' ? '' : '<button class="big alt" data-a="comprar">🚲 À vista, financiado ou consórcio?</button>'}
  <button class="big alt" data-a="barraca">🧺 Alugar uma barraca</button>`);
  m.querySelectorAll('[data-a]').forEach((x) => (x.onclick = () => ({ score: openScore, feirao: openFeirao, cartao: openCartao, comprar: openComprar, barraca: openBarraca })[x.dataset.a]()));
}

// ---------- Score ----------
const SCORE_Q = [
  { q: 'Você deixou uma conta atrasar por 2 meses. O que acontece com o seu score?', o: [['Cai, e fica mais difícil conseguir crédito', 1], ['Nada, o score só olha o salário', 0], ['Sobe, porque você movimentou mais dinheiro', 0]], w: 'O score mostra para quem empresta se você costuma pagar em dia. Atraso derruba a nota.' },
  { q: 'Qual hábito ajuda a construir um bom score?', o: [['Pagar as contas em dia, todo mês', 1], ['Pedir muitos cartões de uma vez', 0], ['Esconder as dívidas', 0]], w: 'Quem paga em dia por muito tempo vira um "bom pagador" e consegue juros menores.' },
  { q: 'Um amigo diz: "Pago o mínimo da fatura todo mês, assim meu score fica ótimo". Verdade?', o: [['Não: o rotativo cobra juros altíssimos e a dívida cresce', 1], ['Sim, pagar qualquer valor é igual', 0]], w: 'Pagar só o mínimo joga o resto no rotativo, um dos juros mais caros do Brasil.' },
  { q: 'Nome "sujo" (negativado) significa que...', o: [['Você tem uma dívida atrasada registrada em um cadastro de inadimplentes', 1], ['Você fez algo ilegal', 0], ['Seu nome foi trocado', 0]], w: 'Negativado é ter dívida atrasada registrada. Dá para negociar e limpar o nome.' },
];
function openScore() {
  const v = V(); const qs = shuffle(SCORE_Q).slice(0, S().band === 'a' ? 2 : 3); let i = 0, hit = 0;
  const intro = () => frame('📊 Score de crédito', `<p class="lesson">O <b>score</b> é uma nota de 0 a 1000 que mostra se você costuma pagar suas contas em dia. Bancos e lojas olham essa nota antes de emprestar. Quanto maior, melhores as condições.</p><div class="exp">Seu score agora: <b>${v.score}</b> (${faixa(v.score)[0]})</div><button class="big" id="go">Testar meu conhecimento</button>`, openBanco) && ($('go').onclick = rnd);
  const rnd = () => { const r = qs[i]; frame(`📊 Pergunta ${i + 1} de ${qs.length}`, `<p class="lesson">${esc(r.q)}</p>${shuffle(r.o).map((o) => `<button class="big alt" data-o="${r.o.indexOf(o)}">${esc(o[0])}</button>`).join('')}<div id="fb"></div>`, openBanco).querySelectorAll('[data-o]').forEach((bt) => (bt.onclick = () => { const ok = r.o[+bt.dataset.o][1]; C.hud(); if (ok) { hit++; addPts(10); ECO.gain(4); } document.querySelectorAll('#mbody [data-o]').forEach((x) => x.remove()); $('fb').innerHTML = `<div class="exp">${ok ? '✅ <b>Isso!</b> +10 pontos' : '😬 <b>Não foi dessa vez.</b>'}<br><br>${esc(r.w)}</div><button class="big" id="nx">Continuar</button>`; $('nx').onclick = () => { i++; i < qs.length ? rnd() : end(); }; })); };
  const end = () => frame(`${hit === qs.length ? '🏆' : '👏'} ${hit} de ${qs.length} certas`, '<p class="lesson">Score alto abre portas: juros menores e mais crédito. Ele sobe com o tempo, pagando em dia. Veja como no cartão e na fatura!</p><button class="big" id="ok">Voltar ao banco</button>') && ($('ok').onclick = openBanco);
  intro();
}

// ---------- Feirão Limpa Nome ----------
function openFeirao() {
  const v = V(), s = S();
  if (!v.divida) {
    const d = pick([30, 40, 50]);
    frame('📛 Feirão Limpa Nome', `<p class="lesson">No feirão, quem está com o nome sujo pode renegociar a dívida com desconto. Quer ver como funciona? Vamos simular: uma dívida antiga de <b>${d} 🪙</b> (cresceu com juros).</p><button class="big" id="go">Simular: pegar a dívida de ${d} 🪙</button><p class="tiny">É só simulação: você não perde moedas agora.</p>`, openBanco);
    $('go').onclick = () => { v.divida = d; v.dividaOrig = d; setScore(-100); C.save(); ECO.toast('📛 Simulação: seu nome ficou sujo (score -100).', 3500); openFeirao(); }; return;
  }
  const off = Math.ceil(v.divida * 0.5), cheio = v.divida;
  const m = frame('📛 Feirão Limpa Nome', `<p class="lesson">Você está <b>negativado</b> com uma dívida de <b>${cheio} 🪙</b>. No feirão, o banco oferece desconto para pagar agora. Com o nome sujo fica difícil conseguir crédito.</p>
  <div class="exp"><div class="kv"><span>Valor da dívida</span><b>${cheio} 🪙</b></div><div class="kv"><span>Oferta do feirão (50% off)</span><b>${off} 🪙</b></div><div class="kv"><span>Seu saldo</span><b>${s.coins} 🪙</b></div></div>
  <button class="big" id="pg" ${s.coins < off ? 'disabled' : ''}>✅ Negociar e pagar ${off} 🪙</button>
  <button class="big alt" id="nd">⏳ Deixar para depois</button>${s.coins < off ? '<p class="tiny">Junte moedas e volte: a oferta continua valendo.</p>' : ''}<div id="fb"></div>`, openBanco);
  $('nd').onclick = () => { $('fb').innerHTML = '<div class="exp">😬 Enquanto a dívida existe, o nome fica sujo e o score não sobe. Quanto mais esperar, mais ela cresce de verdade.</div>'; };
  $('pg').onclick = () => { if (s.coins < off) return; spend(off); v.divida = 0; setScore(+150); addPts(25); C.save(); frame('🎉 Nome limpo!', `<p class="lesson">Você pagou ${off} 🪙 em vez de ${cheio} 🪙 e saiu do cadastro de inadimplentes. Score +150 e +25 pontos.</p><p class="tiny">Dica: negociar cedo, e só dívidas que você realmente conhece. Desconfie de golpes que pedem pagamento por link.</p><button class="big" id="ok">Voltar ao banco</button>`) && ($('ok').onclick = openBanco); };
}

// ---------- Débito x crédito ----------
const LOJINHA = [['🎮', 'Jogo', 24], ['👟', 'Tênis legal', 40], ['🎒', 'Mochila', 30], ['🎧', 'Fone', 20]];
function openCartao(msg) {
  const v = V(), s = S(); const pode = s.band !== 'a';
  const m = frame('💳 Débito ou crédito?', `<p class="lesson"><b>Débito</b> tira o dinheiro da conta na hora. <b>Crédito</b> deixa você comprar agora e pagar na <b>fatura</b>, na próxima sexta do jogo (a cada 5 minutos). Se pagar tudo em dia, sem juros. Se não pagar, os juros são altíssimos.</p>
  ${msg ? `<div class="exp">${msg}</div>` : ''}
  ${v.fatura ? `<div class="exp"><div class="kv"><span>💳 Fatura atual</span><b>${v.fatura} 🪙</b></div><div class="kv"><span>Vence em</span><b>${left(v.venc - Date.now())}</b></div><button class="big" id="pt">Pagar tudo (${v.fatura} 🪙)</button>${pode ? `<button class="big alt" id="pm">Pagar só o mínimo (${Math.ceil(v.fatura * MINIMO)} 🪙)</button>` : ''}</div>` : ''}
  <h3>Lojinha do Banco</h3>${LOJINHA.map((x, i) => `<div class="row"><div>${x[0]} ${x[1]} · ${x[2]} 🪙</div><div><button class="sm" data-d="${i}">Débito</button> ${pode ? `<button class="sm" data-c="${i}">Crédito</button>` : ''}</div></div>`).join('')}
  <p class="tiny">Seu saldo: ${s.coins} 🪙 · Compras ficam registradas em Carteira.</p>`, openBanco);
  const back = (t) => openCartao(t);
  m.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { const it = LOJINHA[+b.dataset.d]; if (s.coins < it[2]) { back('Saldo insuficiente no débito. No débito só dá para gastar o que você tem.'); return; } spend(it[2]); back(`✅ Comprou ${it[0]} ${it[1]} no débito. Saiu da conta na hora: ${it[2]} 🪙.`); }));
  m.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const it = LOJINHA[+b.dataset.c]; v.fatura += it[2]; if (!v.venc) v.venc = Date.now() + CICLO; C.save(); back(`💳 Comprou ${it[0]} ${it[1]} no crédito. Sua conta não mudou, mas a fatura subiu para ${v.fatura} 🪙. Pague tudo antes de vencer!`); }));
  if ($('pt')) $('pt').onclick = () => { payFatura(true); openCartao(); };
  if ($('pm')) $('pm').onclick = () => { payFatura(false); openCartao(); };
}

// ---------- À vista x financiamento x consórcio (solo) ----------
function openComprar() {
  const c = Math.pow(1.03, 12), P = pick([120, 150, 200]);
  const fin = Math.round(P * 1.35), cons = Math.round(P * 1.1), avista = Math.round(P * 0.9);
  const opts = [[`À vista: ${avista} 🪙 de uma vez (10% de desconto)`, 'v', avista], [`Financiado em 10x: ${Math.round(fin / 10)} 🪙 por mês (total ${fin} 🪙)`, 'f', fin], [`Consórcio em 10x: ${Math.round(cons / 10)} 🪙 por mês (total ${cons} 🪙, mas só recebe quando for sorteado ou der lance)`, 'c', cons]];
  frame('🚲 Bicicleta de ' + P + ' 🪙', `<p class="lesson">Uma bicicleta custa <b>${P} 🪙</b>. Compare as três formas de comprar:</p>${opts.map((o, i) => `<button class="big alt" data-o="${i}">${esc(o[0])}</button>`).join('')}<div id="fb"></div>
  <p class="tiny">É uma simulação: nenhuma moeda sai da sua conta.</p>`, openBanco).querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
    const o = opts[+b.dataset.o]; const extra = o[2] - P;
    const txt = { v: `✅ <b>Menor custo.</b> Você paga ${o[2]} 🪙, ${P - o[2]} 🪙 a menos que o preço de etiqueta. Só vale se você já tem o dinheiro e não vai ficar sem reserva.`, f: `😬 <b>Mais caro.</b> Você leva a bicicleta hoje, mas paga ${extra} 🪙 a mais em juros (${Math.round((extra / P) * 100)}% a mais). Financiar vale quando o item é realmente necessário e a parcela cabe no seu orçamento.`, c: `🤝 <b>Sem juros, mas com taxa e espera.</b> Paga ${extra} 🪙 de taxa de administração e só recebe a bicicleta quando for sorteado ou der lance. Bom para quem consegue esperar e planejar.` }[o[1]];
    document.querySelectorAll('#mbody [data-o]').forEach((x) => (x.disabled = true));
    $('fb').innerHTML = `<div class="exp">${txt}</div><button class="big" id="ok">Entendi (+10 pontos)</button>`; $('ok').onclick = () => { addPts(10); ECO.gain(3); openBanco(); };
  }));
}

// ---------- Aluguel de barraca ----------
function openBarraca() {
  const v = V(), s = S(); const bt = v.barraca;
  if (bt && Date.now() < bt.fim) { frame('🧺 Sua barraca', `<p class="lesson">Sua barraca está vendendo! Volte em <b>${left(bt.fim - Date.now())}</b> para ver o resultado.</p>`, openBanco); return; }
  if (bt) { // resultado
    const base = { baixo: 38, medio: 34, alto: 20 }[bt.p], extra = Math.floor(Math.random() * 20), rec = base + extra, custo = 20, luc = rec - custo;
    v.barraca = null; C.save(); if (luc > 0) ECO.gain(luc); addPts(luc > 0 ? 15 : 5);
    frame('🧺 Resultado da barraca', `<div class="exp"><div class="kv"><span>Vendas</span><b>${rec} 🪙</b></div><div class="kv"><span>Aluguel (custo fixo)</span><b>-${custo} 🪙</b></div><div class="kv"><span>Lucro</span><b>${luc} 🪙</b></div></div><p class="lesson">${luc > 0 ? 'Lucro = o que sobra depois de pagar os custos.' : 'Prejuízo: as vendas não cobriram o aluguel.'} ${bt.p === 'alto' ? 'Preço muito alto: poucos clientes compraram.' : bt.p === 'baixo' ? 'Preço baixo vende mais, mas deixa menos margem.' : 'Preço equilibrado costuma render mais.'}</p><button class="big" id="ok">Voltar ao banco</button>`) && ($('ok').onclick = openBanco); return;
  }
  const cost = 20;
  frame('🧺 Alugar uma barraca', `<p class="lesson">Para vender, você paga um <b>aluguel</b> (custo fixo) de ${cost} 🪙 por semana do jogo (5 minutos). Escolha o preço dos seus produtos. Depois volte para ver o <b>lucro</b>: vendas menos custos.</p>
  <button class="big alt" data-p="baixo" ${s.coins < cost ? 'disabled' : ''}>🏷️ Preço baixo</button><button class="big alt" data-p="medio" ${s.coins < cost ? 'disabled' : ''}>🏷️ Preço médio</button><button class="big alt" data-p="alto" ${s.coins < cost ? 'disabled' : ''}>🏷️ Preço alto</button>${s.coins < cost ? '<p class="tiny">Você precisa de 20 🪙 para o aluguel.</p>' : ''}`, openBanco)
    .querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { if (s.coins < cost) return; spend(cost); v.barraca = { p: b.dataset.p, fim: Date.now() + (s.aula ? 60000 : CICLO) }; C.save(); ECO.toast('🧺 Barraca alugada! Volte daqui a pouco.'); closeAll(); }));
}

// ---------- carteira ----------
function walletExtra(prev) {
  const v = V(); const [fx] = faixa(v.score);
  return (prev ? prev() : '') + `<h3>🏦 Vida Real</h3><div class="kv"><span>📊 Score</span><b>${v.score} · ${fx}</b></div>${v.fatura ? `<div class="kv"><span>💳 Fatura</span><b>${v.fatura} 🪙 (vence em ${left(v.venc - Date.now())})</b></div>` : ''}${v.divida ? `<div class="kv"><span>📛 Dívida</span><b>${v.divida} 🪙</b></div>` : ''}<div class="kv"><span>🎓 Pontos</span><b>${v.pts}</b></div>`;
}
function lab(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#dbeafeee'; g.beginPath(); g.roundRect(6, 6, 500, 116, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = '#1d4ed8'; g.stroke();
  g.fillStyle = '#1e3a8a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px system-ui,sans-serif'; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(8, 2, 1); sp.position.set(x, y, z); sp.renderOrder = 10; C.scene.add(sp); return sp;
}
export async function init(ctx) {
  C = ctx; V();
  const prev = ECO.hooks.walletExtra; ECO.hooks.walletExtra = () => walletExtra(prev);
  setInterval(tickFatura, 2000);
  const [x, z, rot] = [30, 38, Math.PI];
  const b = await C.inst('models/sub/building-type-g.glb', 11); b.position.set(x, 0, z); b.rotation.y = rot; C.scene.add(b);
  const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
  C.colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
  C.doors.bancocid = new THREE.Vector3(x + Math.sin(rot) * (size.z / 2 + 3), 0, z + Math.cos(rot) * (size.z / 2 + 3));
  lab('🏦 Banco Cidadão', x, size.y + 2.5, z);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.5 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors.bancocid.x, 0.06, C.doors.bancocid.z); C.scene.add(rug);
  C.SPOTS.bancocid = { emoji: '🏦', name: 'Banco Cidadão', open: openBanco };
}
export const _dbg = { openBanco, tickFatura, V };
