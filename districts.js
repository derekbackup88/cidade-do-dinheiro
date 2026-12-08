// Fatia 2: bairros por faixa etária + 3 novos lugares (Notas e Moedas, Pix, Tesouro).
import * as THREE from 'three';
import { PLACES } from './content.js';
import { selicNow } from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const S = () => C.S();
const brl = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const ZONES = [
  { id: 'vila', name: 'Vila do Cofrinho', emoji: '🐷', band: 'a', ages: '4 a 6 anos', x0: -95, x1: -20, col: 0xf9a8d4 },
  { id: 'comercio', name: 'Bairro do Comércio', emoji: '🛍️', band: 'b', ages: '7 a 10 anos', x0: -20, x1: 20, col: 0xfde047 },
  { id: 'distrito', name: 'Distrito Financeiro', emoji: '🏦', band: 'c', ages: '11 a 14 anos', x0: 20, x1: 95, col: 0xa5b4fc },
];
export const zoneAt = (x) => ZONES.find((z) => x >= z.x0 && x < z.x1) || ZONES[x < 0 ? 0 : 2];
export const START_X = { a: -42, b: 0, c: 42 };

// ---------- conteúdo dos novos lugares ----------
const NEW = [
  { id: 'notas', name: 'Casa das Notas e Moedas', emoji: '💵', color: 0xf472b6, activity: 'notas', topic: 'Notas e moedas do Real, escambo, preciso ou quero', at: [-70, -38, 0], model: ['sub/building-type-j', 11],
    a: { lesson: 'As notas e moedas do Real são o dinheiro do Brasil. Moeda de 1 real, nota de 2, de 5, de 10. Antes de comprar, pergunte: eu PRECISO disso ou só QUERO? Precisar é água, comida e roupa. Querer é brinquedo. Dá para esperar e juntar moedas para algo maior!',
      q: [['O que a gente PRECISA para viver?', 'Água e comida', ['Um brinquedo novo', 'Um jogo de celular'], 'Água e comida são preciso. Brinquedo é vontade.'],
        ['Para ganhar um brinquedo grande, o que fazer?', 'Juntar moedas e esperar', ['Chorar até ganhar', 'Pegar sem pagar'], 'Esperar e juntar ensina a conquistar.'],
        ['Trocar uma maçã por uma banana, sem dinheiro, se chama...', 'Escambo', ['Imposto', 'Lucro'], 'Escambo é trocar coisa por coisa. O dinheiro nasceu para facilitar isso.']] },
    b: { lesson: 'Cada nota do Real tem um bicho: R$ 2 tartaruga-marinha, R$ 5 garça, R$ 10 arara, R$ 20 mico-leão-dourado, R$ 50 onça-pintada, R$ 100 garoupa e R$ 200 lobo-guará. Quando for comprar, separe o que você precisa do que você quer.',
      q: [['Qual bicho está na nota de R$ 50?', 'Onça-pintada', ['Arara', 'Lobo-guará'], 'A onça-pintada está na nota de 50 reais.'],
        ['Qual é uma NECESSIDADE?', 'Material da escola', ['Figurinhas raras', 'Mais um boné'], 'Escola é necessidade; os outros são desejos.']] },
    c: { lesson: 'A maior parte dos pagamentos hoje é digital, mas saber lidar com dinheiro em espécie ainda importa. Faça um orçamento: necessidades, desejos e poupança. A regra 50/30/20 é um bom começo.',
      q: [['Na regra 50/30/20, quanto vai para as necessidades?', '50%', ['30%', '20%'], '50% necessidades, 30% desejos, 20% poupança.'],
        ['Qual bicho está na nota de R$ 200?', 'Lobo-guará', ['Garça', 'Garoupa'], 'A nota de R$ 200 tem o lobo-guará.']] } },
  { id: 'pix', name: 'Ponto do Pix', emoji: '📲', color: 0x14b8a6, activity: 'pix', topic: 'Pix com QR Code, descontos e segurança', at: [14, 38, Math.PI], model: ['sub/building-type-k', 11],
    a: { lesson: 'Pix é um jeito de pagar usando o celular, bem rápido. Antes de pagar, a gente sempre confere com um adulto: o nome de quem recebe e o valor.',
      q: [['Antes de confirmar um Pix, o que conferir?', 'O nome e o valor', ['A cor do celular', 'O tamanho da tela'], 'Conferir evita erro e golpe.'],
        ['Quem ajuda você a pagar com Pix?', 'Um adulto de confiança', ['Um estranho', 'Ninguém'], 'Criança sempre paga com um adulto de confiança.']] },
    b: { lesson: 'Pix paga e recebe na hora, 24 horas por dia, pelo celular. Você lê o QR Code ou usa a chave do vendedor (CPF, telefone, e-mail ou chave aleatória). Antes de confirmar, confira o nome e o valor. Desconto: 10% de R$ 50 é R$ 5.',
      q: [['Uma blusa de R$ 80 tem 25% de desconto. Quanto ela custa?', 'R$ 60', ['R$ 55', 'R$ 20'], '25% de 80 = 20, então 80 − 20 = 60.'],
        ['O que é uma chave Pix?', 'Um jeito de identificar quem recebe', ['A senha do banco', 'Um tipo de moeda'], 'A chave aponta para a conta de quem recebe.']] },
    c: { lesson: 'O Pix é instantâneo e não dá para "desfazer" sozinho: se você pagar a pessoa errada, depende dela ou do banco (em fraudes existe o MED, mecanismo especial de devolução). Por isso confira nome e valor. Descontos em sequência não se somam: 20% e depois 10% não é 30%.',
      q: [['Um tênis de R$ 200 tem 20% de desconto e depois mais 10% sobre o novo preço. Preço final?', 'R$ 144', ['R$ 140', 'R$ 160'], '200 × 0,8 = 160; 160 × 0,9 = 144.'],
        ['Alguém diz que fez um Pix errado e pede devolução. O mais seguro é...', 'Conferir no app do banco e pedir a devolução pelo banco', ['Fazer outro Pix agora', 'Passar sua senha'], 'É o golpe do "Pix errado".']] } },
  { id: 'tesouro', name: 'Mesa do Tesouro', emoji: '📈', color: 0x8b5cf6, activity: 'tesouro', topic: 'Tesouro Direto, Bitcoin, risco e paciência', at: [70, -38, 0], model: ['sub/building-type-q', 11],
    a: { lesson: 'Quando você guarda dinheiro por bastante tempo, ele pode crescer. Guardar com paciência faz o cofrinho ficar maior!',
      q: [['Quem espera e guarda por mais tempo ganha...', 'Mais dinheiro depois', ['Menos dinheiro', 'Nada muda'], 'Guardar com paciência faz o dinheiro crescer.'],
        ['Guardar um pouquinho todo mês ajuda?', 'Sim, vira um montinho', ['Não, nunca', 'Só se for muito'], 'Pouco a pouco vira muito.']] },
    b: { lesson: 'Investir é colocar o dinheiro para trabalhar. O Tesouro Direto é um empréstimo que você faz ao governo, que paga juros para você. É um dos investimentos mais seguros do Brasil. O Bitcoin é uma moeda digital cujo preço sobe e desce muito.',
      q: [['No Tesouro Direto, você está...', 'Emprestando dinheiro ao governo', ['Comprando uma loja', 'Doando dinheiro'], 'O governo paga juros pelo empréstimo.'],
        ['Qual investimento oscila mais?', 'Bitcoin', ['Tesouro Selic', 'Cofrinho'], 'O Bitcoin pode subir e cair muito em poucos dias.']] },
    c: { lesson: 'Risco e retorno andam juntos. Renda fixa (Tesouro Selic) tem regra de rentabilidade conhecida; renda variável (ações, Bitcoin) pode render mais, mas também perder. Diversificar é não colocar todos os ovos na mesma cesta. Projetos de longo prazo pedem juros compostos e paciência.',
      q: [['O que é diversificar?', 'Dividir o dinheiro em investimentos diferentes', ['Colocar tudo no mais arriscado', 'Guardar embaixo do colchão'], 'Diversificar reduz o impacto de um erro.'],
        ['O que define a renda fixa?', 'Regra de rentabilidade conhecida na compra', ['Rende sempre mais que ações', 'Pode perder metade em um dia'], 'Na renda fixa você sabe a regra do rendimento.']] } },
];

// ---------- atividades ----------
const ACT = {};
ACT.notas = (shell, done, band) => {
  const bills = band === 'a' ? [1, 2, 5, 10] : [0.5, 1, 2, 5, 10, 20, 50];
  const targets = band === 'a' ? [3, 7, 12] : band === 'b' ? [4.5, 13.5, 27] : [37.5, 82.5, 145];
  const dens = band === 'c' ? [0.5, 1, 2, 5, 10, 20, 50, 100] : bills;
  const label = (v) => (v < 1 ? `${Math.round(v * 100)} centavos` : v >= 2 ? `nota R$ ${v}` : `moeda R$ ${v}`);
  let r = 0, ok = 0;
  const go = () => {
    let sum = 0; const t = targets[r];
    shell(`<p class="sub">Atividade: monte o valor! (${r + 1} de 3)</p><p class="lesson">Monte exatamente <b>${brl(t)}</b> usando as notas e moedas.</p>
      <div class="kv"><span>Você montou</span><b id="sm">${brl(0)}</b></div>
      <div id="d">${dens.map((v) => `<button class="sm" data-v="${v}" style="margin:3px">${v < 1 ? '🪙' : v >= 2 ? '💵' : '🪙'} ${label(v)}</button>`).join('')}</div>
      <button class="sm" id="clr">Limpar</button><button class="big alt" id="chk">Pagar ✔</button><div id="fb"></div>`);
    $('d').querySelectorAll('button').forEach((b) => (b.onclick = () => { sum = Math.round((sum + +b.dataset.v) * 100) / 100; $('sm').textContent = brl(sum); }));
    $('clr').onclick = () => { sum = 0; $('sm').textContent = brl(0); };
    $('chk').onclick = () => {
      const good = Math.abs(sum - t) < 0.001; if (good) ok++;
      $('chk').remove(); $('clr').remove(); $('d').remove();
      $('fb').innerHTML = `<div class="exp">${good ? '✅ Valor certo!' : `💡 Você montou ${brl(sum)}, o certo era ${brl(t)}.`}</div><button class="big alt" id="nx">${r < 2 ? 'Próximo ▶' : 'Terminar ▶'}</button>`;
      $('nx').onclick = () => { r++; if (r < 3) go(); else done(10 + ok * 5); };
    };
  };
  go();
};
function qrSvg(seed) {
  let s = seed, cells = '';
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
    const finder = (x < 5 && y < 5) || (x > 9 && y < 5) || (x < 5 && y > 9);
    const on = finder ? (x % 14 < 5 ? (x === 0 || x === 4 || y === 0 || y === 4 || (x > 9 && (x === 10 || x === 14)) || (y > 9 && (y === 10 || y === 14)) || (x > 1 && x < 3 && y > 1 && y < 3) || (x > 11 && x < 13 && y > 1 && y < 3) || (x > 1 && x < 3 && y > 11 && y < 13)) : rnd() > 0.5) : rnd() > 0.5;
    if (on) cells += `<rect x="${x * 10}" y="${y * 10}" width="10" height="10"/>`;
  }
  return `<svg viewBox="0 0 150 150" width="130" height="130" style="background:#fff;border:6px solid #fff;border-radius:8px"><g fill="#111">${cells}</g></svg>`;
}
ACT.pix = (shell, done, band) => {
  const stores = ['Padaria do João', 'Mercadinho da Ana', 'Sorveteria Gelada', 'Papelaria Estrela'];
  const rounds = shuffle([{ kind: 'ok' }, { kind: 'valor' }, { kind: 'nome' }]);
  let r = 0, ok = 0;
  const go = () => {
    const rd = rounds[r]; const store = stores[(r + Math.floor(Math.random() * 4)) % 4]; const fake = 'Promoções Rápidas Ltda';
    const val = band === 'a' ? 5 + r * 3 : band === 'b' ? 18 + r * 7 : 124.9 + r * 31;
    const qrName = rd.kind === 'nome' ? fake : store, qrVal = rd.kind === 'valor' ? Math.round(val * 3) : val;
    shell(`<p class="sub">Atividade: pague com Pix! (${r + 1} de 3)</p><p class="lesson">A nota diz: pagar <b>${brl(val)}</b> para <b>${esc(store)}</b>.</p>
      <div style="text-align:center">${qrSvg(1234 + r * 77)}</div><button class="big alt" id="rd">📷 Ler QR Code</button><div id="fb"></div>`);
    $('rd').onclick = () => {
      $('rd').remove();
      $('fb').innerHTML = `<div class="exp" style="font-size:19px">O app mostra:<br>Pagar para: <b>${esc(qrName)}</b><br>Valor: <b>${brl(qrVal)}</b></div><button class="big alt" id="cf">✅ Confirmar Pix</button><button class="big" id="cn" style="background:#ef4444;box-shadow:0 4px 0 #991b1b">✋ Cancelar</button>`;
      const end = (good, msg) => { if (good) ok++; $('fb').innerHTML = `<div class="exp">${good ? '✅ ' : '💡 '}${msg}</div><button class="big alt" id="nx">${r < 2 ? 'Próximo ▶' : 'Terminar ▶'}</button>`; $('nx').onclick = () => { r++; if (r < 3) go(); else done(10 + ok * 5); }; };
      const match = rd.kind === 'ok';
      $('cf').onclick = () => end(match, match ? 'Nome e valor conferem. Pix correto!' : rd.kind === 'valor' ? 'Cuidado! O valor era diferente do combinado. Sempre confira antes de confirmar.' : 'Cuidado! O nome de quem recebe não era o da loja. Pode ser golpe!');
      $('cn').onclick = () => end(!match, !match ? (rd.kind === 'valor' ? 'Boa! O valor estava errado. Você evitou pagar a mais.' : 'Boa! O nome estava errado. Você evitou um golpe.') : 'Estava tudo certo, dava para pagar. Mas parabéns por conferir!');
    };
  };
  go();
};
ACT.tesouro = (shell, done, band) => {
  const btc = shuffle([25, -30, 10, -20, 35, -15]);
  const rate = band === 'a' ? 2 : Math.round(selicNow() / 12 * 100) / 100; // % ao mês do Tesouro Selic (Selic/12)
  const run = (pct) => {
    let m = 0; let t = 100 * (1 - pct / 100), b = 100 * pct / 100; const hist = [];
    const draw = () => {
      const tot = t + b; const mx = Math.max(130, tot * 1.15);
      shell(`<p class="sub">Mês ${m} de 6 · Tesouro rende ${String(rate).replace('.', ',')}% ao mês · Bitcoin sobe e desce</p>
        <div class="kv"><span>🏛️ Tesouro</span><b>${brl(t)}</b></div><div class="kv"><span>₿ Bitcoin</span><b>${brl(b)}</b></div><div class="kv"><span>Total</span><b>${brl(tot)}</b></div>
        <div class="bars" style="height:90px">${hist.concat([tot]).map((h) => `<div style="height:${Math.max(12, Math.round((h / mx) * 90))}px;background:${h >= 100 ? '#22c55e' : '#ef4444'}">${Math.round(h)}</div>`).join('')}</div>
        <button class="big alt" id="ad">${m < 6 ? 'Avançar 1 mês ▶' : 'Ver resultado ▶'}</button>`);
      $('ad').onclick = () => { if (m < 6) { hist.push(t + b); t *= 1 + rate / 100; b *= 1 + btc[m] / 100; m++; draw(); } else fin(t + b); };
    };
    const fin = (tot) => {
      let tOnly = 100, bOnly = 100; for (let i = 0; i < 6; i++) { tOnly *= 1 + rate / 100; bOnly *= 1 + btc[i] / 100; }
      const mixed = pct >= 10 && pct <= 60;
      shell(`<p class="lesson">Você terminou com <b>${brl(tot)}</b>.<br>Tudo no Tesouro teria dado ${brl(tOnly)}.<br>Tudo no Bitcoin teria dado ${brl(bOnly)}.</p>
        <div class="exp">${band === 'a' ? 'Guardar com paciência faz o dinheiro crescer. Coisas que sobem e descem rápido dão susto!' : 'O Bitcoin teve meses de alta e meses de queda: isso é <b>volatilidade</b>. O Tesouro cresceu devagar e sempre. ' + (mixed ? 'Você <b>diversificou</b>: dividiu entre os dois. Muito bem!' : 'Dividir o dinheiro entre investimentos diferentes (diversificar) ajuda a reduzir o risco.')}</div>
        <button class="big alt" id="ok">Concluir ▶</button>`);
      $('ok').onclick = () => done(15 + (mixed ? 5 : 0));
    };
    draw();
  };
  shell(`<p class="sub">Atividade: invista R$ 100,00 por 6 meses!</p><p class="lesson">Quanto você coloca no Bitcoin (o resto vai para o Tesouro)?</p>
    <div class="kv"><span>₿ Bitcoin</span><b id="pv">30%</b></div><input type="range" class="slider" id="pc" min="0" max="100" step="10" value="30"><div class="kv"><span>🏛️ Tesouro</span><b id="pt">70%</b></div>
    <button class="big alt" id="st">Começar ▶</button>`);
  $('pc').oninput = () => { $('pv').textContent = $('pc').value + '%'; $('pt').textContent = 100 - $('pc').value + '%'; };
  $('st').onclick = () => run(+$('pc').value);
};
export { ACT };

// ---------- mundo ----------
function bigLabel(text, sub, x, y, z, col) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#ffffffee'; g.beginPath(); g.roundRect(6, 6, 628, 188, 44); g.fill(); g.lineWidth = 10; g.strokeStyle = '#' + col.toString(16).padStart(6, '0'); g.stroke();
  g.fillStyle = '#0f172a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 58px system-ui,sans-serif'; g.fillText(text, 320, 78); g.font = '600 38px system-ui,sans-serif'; g.fillText(sub, 320, 142);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, opacity: 0.95 }));
  s.scale.set(13, 4, 1); s.position.set(x, y, z); s.renderOrder = 9; C.scene.add(s); return s;
}
export async function init(ctx) {
  C = ctx;
  // tinta no chão por bairro e faixas nas fronteiras
  for (const z of ZONES) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(z.x1 - z.x0, 130), new THREE.MeshBasicMaterial({ color: z.col, transparent: true, opacity: 0.28, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set((z.x0 + z.x1) / 2, 0.012, 0); C.scene.add(m);
    bigLabel(`${z.emoji} ${z.name}`, `ideal para ${z.ages}`, (z.x0 + z.x1) / 2 + (z.id === 'comercio' ? 0 : z.id === 'vila' ? 2 : -2), 3, 7.6, z.col);
  }
  for (const x of [-20, 20]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 130), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, 0); C.scene.add(m); }
  // novos lugares
  for (const p of NEW) {
    const [x, z, rot] = p.at; const b = await C.inst('models/' + p.model[0] + '.glb', p.model[1]);
    b.position.set(x, 0, z); b.rotation.y = rot; C.scene.add(b);
    const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
    C.colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
    const fx = Math.sin(rot), fz = Math.cos(rot);
    C.doors[p.id] = new THREE.Vector3(x + fx * (size.z / 2 + 3), 0, z + fz * (size.z / 2 + 3));
    const lab = C.labelSprite(p); lab.position.set(x, size.y + 2.5, z); C.scene.add(lab);
    const mk = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 4), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x9a6b00 }));
    mk.rotation.x = Math.PI; mk.position.set(x, size.y + 5.5, z); C.scene.add(mk); C.markers[p.id] = mk;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.55 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(C.doors[p.id].x, 0.06, C.doors[p.id].z); C.scene.add(rug);
    const { at, model, ...place } = p; PLACES.push(place);
  }
}
// chamado a cada quadro: texto do bairro e setas do bairro da idade
let lastZone = '', lastBand = '';
export function tick(px) {
  const z = zoneAt(px); const band = S().band;
  if (z.id !== lastZone || band !== lastBand) {
    lastZone = z.id; lastBand = band;
    const mine = z.band === band;
    $('zone').textContent = `${z.emoji} ${z.name}` + (mine ? ' · ideal para você ✅' : ` · ideal para ${z.ages}`);
    for (const id in C.markers) {
      const d = C.doors[id]; if (!d) continue; const own = zoneAt(d.x).band === band;
      C.markers[id].material.color.set(own ? 0x22c55e : 0xfacc15); C.markers[id].material.emissive.set(own ? 0x0f7a35 : 0x9a6b00); C.markers[id].scale.setScalar(own ? 1.3 : 0.8);
    }
  }
}
