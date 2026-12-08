// Fatia 3: NPCs golpistas e Posto Policial (educação contra fraudes).
import * as THREE from 'three';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const SCAMS = [
  { id: 'urubu', emoji: '🦅', title: 'Urubu do Pix',
    say: { a: 'Oi! Eu te dei dinheiro sem querer! Me devolve as moedas?', b: 'Ei! Fiz um Pix errado para você! Devolve 40 moedas rápido, por favor!', c: 'Fiz um Pix errado de R$ 400 pra você, por favor devolve agora, estou desesperado, preciso pagar uma conta hoje!' },
    loss: { a: 15, b: 40, c: 60 },
    fall: 'Era o golpe do <b>Urubu do Pix</b>: o golpista inventa um "Pix errado" para você devolver dinheiro de verdade. Se alguém mandou dinheiro por engano, o certo é conferir no app do seu banco e pedir a devolução pelo próprio banco, nunca fazer um Pix novo.',
    refuse: 'Muito bem! Quando alguém diz que mandou Pix errado, confira no app do banco. Se o dinheiro nem chegou, é golpe. Se chegou, a devolução se faz pelo banco.' },
  { id: 'link', emoji: '🔗', title: 'Link falso',
    say: { a: 'Você ganhou um brinquedo de graça! Me conta sua senha secreta e ele chega!', b: 'PARABÉNS! Você ganhou um tênis grátis! Clique no link e digite sua senha para receber!', c: 'Aviso do seu banco: sua conta será bloqueada em 1 hora! Clique no link e confirme sua senha e seu CPF para evitar.' },
    loss: { a: 15, b: 30, c: 50 },
    fall: 'Era um <b>link falso</b> (phishing). Banco e lojas de verdade nunca pedem sua senha por mensagem ou link. Prêmio grátis e ameaça de bloqueio com pressa são sinais de golpe. Entre sempre pelo app oficial.',
    refuse: 'Isso! Senha é segredo seu: ninguém de verdade pede por mensagem ou link. Desconfie de prêmio grátis e de pressa.' },
  { id: 'cripto', emoji: '🪙', title: 'Cripto que dobra',
    say: { a: 'Me dá suas moedas que eu guardo e devolvo o dobro!', b: 'Dê 50 moedas para mim e em 1 hora eu devolvo 100! Moeda mágica que dobra!', c: 'Tenho uma criptomoeda nova que dobra seu dinheiro em 1 hora, garantido, sem risco! Só hoje, entra com 80!' },
    loss: { a: 20, b: 50, c: 80 },
    fall: 'Era a <b>cripto que dobra</b>. Ninguém garante lucro alto, rápido e sem risco. Quanto maior a promessa, maior o perigo: é a base das pirâmides financeiras. Pesquise, desconfie e converse com um adulto antes.',
    refuse: 'Isso! "Lucro garantido e rápido" não existe. Se fosse tão bom assim, ninguém precisaria te oferecer.' },
];
const POS = [['spot1', 'p', -40, 7.5, 0.3], ['spot2', 'q', 40, -7.5, 3.4], ['spot3', 'r', 72, 7.5, -0.4]];
const st = {}; // id -> {npc, until, i}
const tips = {
  a: ['Dinheiro só quem cuida é um adulto de confiança.', 'Se um estranho pedir seu dinheiro, diga NÃO e conte para um adulto.'],
  b: ['Senha é segredo: nunca passe por mensagem ou link.', 'Prêmio grátis e pressa para decidir são sinais de golpe.', 'Antes de fazer um Pix, confira o nome e o valor.'],
  c: ['Desconfie de lucro alto, rápido e garantido.', 'Confirme pelo app oficial, não pelo link recebido.', 'Em caso de golpe: avise o banco na hora, registre boletim de ocorrência e denuncie à plataforma.'],
};

function lab(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fee2e2ee'; g.beginPath(); g.roundRect(6, 6, 372, 116, 36); g.fill(); g.lineWidth = 6; g.strokeStyle = '#dc2626'; g.stroke();
  g.fillStyle = '#7f1d1d'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 44px system-ui,sans-serif'; g.fillText(text, 192, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(6, 2, 1); s.position.set(x, y, z); s.renderOrder = 10; C.scene.add(s); return s;
}
const showModal = (html) => { const m = $('mbody'); m.className = 'card wide band-' + S().band; m.innerHTML = html; $('modal').classList.remove('hidden'); return m; };
const close = () => { $('modal').classList.add('hidden'); try { speechSynthesis.cancel(); } catch (e) {} C.hud(); C.save(); };

function hideNpc(id, secs) { const s = st[id]; s.until = performance.now() + secs * 1000; s.npc.obj.visible = false; s.sprite.visible = false; delete C.doors[id]; }
function talk(id) {
  const s = S(), band = s.band, sp = st[id]; const sc = SCAMS[sp.i % SCAMS.length];
  const m = showModal(`<h2>🕵️ Pessoa suspeita</h2><p class="lesson"><b>${sc.emoji} "${sc.say[band]}"</b></p><button class="sm" id="sp">🔊 Ouvir</button>
    <button class="big" id="y" style="background:#ef4444;box-shadow:0 4px 0 #991b1b">Aceitar</button><button class="big alt" id="n">Recusar e sair de perto</button><div id="fb"></div>`);
  $('sp').onclick = () => C.speak(sc.say[band]);
  const done = (html) => { m.querySelectorAll('.big').forEach((b) => b.remove()); $('fb').innerHTML = `<div class="exp">${html}</div><button class="big alt" id="ok">Continuar ▶</button>`; $('ok').onclick = close; C.hud(); C.save(); };
  const note = () => { if (!s.toReport.includes(sc.id + ':' + Date.now())) s.toReport.push(sc.id); };
  $('y').onclick = () => { const l = Math.min(sc.loss[band], s.coins); s.coins -= l; note(); hideNpc(id, 120); sp.i++;
    done(`😬 Você perdeu ${l} 🪙. ${sc.fall}<br><br>👮 Vá ao <b>Posto Policial</b> (🚓) e denuncie este golpe para ajudar a cidade.`); };
  $('n').onclick = () => { note(); hideNpc(id, 120); sp.i++; C.gain(10);
    done(`✅ ${sc.refuse}<br><br>👮 Vá ao <b>Posto Policial</b> (🚓) e denuncie esta pessoa para ganhar uma recompensa!`); };
}
function openPolice() {
  const s = S(), band = s.band; const list = s.toReport;
  const names = (id) => SCAMS.find((x) => x.id === id);
  const m = showModal(`<div class="top-line"><h2>🚓 Posto Policial</h2><button class="sm" id="cl">Sair</button></div>
    <p class="sub">${band === 'a' ? 'Aqui os policiais protegem a cidade.' : 'Denuncie golpes e aprenda a se proteger. Denúncias ajudam toda a cidade.'}</p>
    <div class="kv"><span>🚨 Golpes denunciados</span><b>${s.reported}</b></div>
    ${list.length ? `<h3>Golpes para denunciar (${list.length})</h3>${list.map((id, i) => `<div class="row"><div>${names(id).emoji} <b>${names(id).title}</b></div><div class="st"><button class="sm" data-r="${i}">Denunciar +30 🪙</button></div></div>`).join('')}` : '<p class="exp">Nenhum golpe para denunciar agora. Se encontrar uma pessoa suspeita na cidade, volte aqui!</p>'}
    <h3>🛡️ Dicas do delegado</h3>${tips[band].map((t) => `<div class="exp">${t}</div>`).join('')}`);
  $('cl').onclick = close;
  m.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { s.toReport.splice(+b.dataset.r, 1); s.reported++; C.gain(30); toast(); openPolice(); }));
  const toast = () => C.toast('👮 Denúncia registrada! Obrigado por proteger a cidade. +30 🪙 (menos imposto)');
}

export async function init(ctx) {
  C = ctx; const s = S();
  if (!s.toReport) s.toReport = []; if (s.reported == null) s.reported = 0;
  // posto policial
  const [x, z, rot] = [-76, 14, Math.PI];
  const b = await C.inst('models/sub/building-type-g.glb', 11); b.position.set(x, 0, z); b.rotation.y = rot; C.scene.add(b);
  const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
  C.colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
  C.doors.posto = new THREE.Vector3(x + Math.sin(rot) * (size.z / 2 + 3), 0, z + Math.cos(rot) * (size.z / 2 + 3));
  const lb = lab('🚓 Posto Policial', x, size.y + 2.5, z); lb.material.color.set(0xbfdbfe);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.55 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors.posto.x, 0.06, C.doors.posto.z); C.scene.add(rug);
  C.SPOTS.posto = { emoji: '🚓', name: 'Posto Policial', open: openPolice };
  // golpistas
  for (const [id, ch, px, pz, ry] of POS) {
    const npc = await C.loadChar(ch, 2.6); npc.obj.position.set(px, 0, pz); npc.obj.rotation.y = ry; C.scene.add(npc.obj);
    npc.play('idle'); C.npcMix.push(npc.mixer); C.colliders.push({ x: px, z: pz, hw: 1, hd: 1 });
    const sprite = lab('🕵️ Suspeito', px, 5, pz);
    st[id] = { npc, sprite, until: 0, i: Math.floor(Math.random() * 3), pos: new THREE.Vector3(px, 0, pz) };
    C.doors[id] = st[id].pos; C.SPOTS[id] = { emoji: '🕵️', name: 'Falar com pessoa suspeita', open: () => talk(id) };
  }
  setInterval(() => { for (const id in st) { const t = st[id]; if (t.until && performance.now() > t.until) { t.until = 0; t.npc.obj.visible = true; t.sprite.visible = true; C.doors[id] = t.pos; } } }, 3000);
}
export const _dbg = { talk, openPolice, SCAMS };
