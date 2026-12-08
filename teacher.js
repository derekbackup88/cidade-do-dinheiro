// Fatia 4: Painel do Professor (local, com PIN): eventos macroeconômicos e Taxa Selic.
import * as ECO from './economy.js';
let C = null;
const $ = (id) => document.getElementById(id);
const PINK = 'cdd.pin';
const getPin = () => { try { return localStorage.getItem(PINK) || ''; } catch (e) { return ''; } };
const EVS = {
  inflacao: { emoji: '📈', name: 'Semana de Inflação', msg: 'Os preços da cidade subiram 50% e os imprevistos custam mais. Quem guardou reserva sente menos. O que acontece com o poder de compra das suas moedas?', debate: ['Por que os preços sobem para todo mundo ao mesmo tempo?', 'O que vale mais: 100 moedas hoje ou daqui a um ano, se os preços subirem?', 'Como a reserva de emergência e o Tesouro protegem você da inflação?'] },
  black: { emoji: '🛍️', name: 'Black Friday', msg: 'Os preços da loja caíram 40%, mas todo mundo quer comprar! Cuidado com compra por impulso: eu preciso disso ou só quero? Compare preços antes de comprar.', debate: ['Todo desconto é uma boa compra? Como saber se o preço original era justo?', 'O que é compra por impulso?', 'Se muita gente compra o mesmo item, o que acontece com o preço?'] },
};
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const showModal = (html) => { const m = $('mbody'); m.className = 'card wide band-' + C.S().band; m.innerHTML = html; $('modal').classList.remove('hidden'); return m; };
export function announce(key) {
  const e = EVS[key];
  showModal(`<h2>${e.emoji} ${e.name.toUpperCase()}!</h2><p class="lesson">${e.msg}</p><button class="sm" id="sp">🔊 Ouvir</button><button class="big alt" id="ok">Entendi ▶</button>`);
  $('sp').onclick = () => C.speak(e.name + '. ' + e.msg); $('ok').onclick = () => { $('modal').classList.add('hidden'); try { speechSynthesis.cancel(); } catch (x) {} };
  C.speak(e.name + '!');
}
function pinGate(next) {
  const has = getPin();
  const p = $('pbody'); p.dataset.t = 1;
  p.innerHTML = `<div class="top-line"><h2>👩‍🏫 Painel do Professor</h2><button class="sm" id="x">Fechar</button></div>
    <p class="sub">${has ? 'Digite o PIN do professor.' : 'Primeira vez aqui! Crie um PIN de 4 números. Só quem sabe o PIN abre este painel.'}</p>
    <input id="pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="text-align:center;letter-spacing:8px">
    <button class="big alt" id="go">${has ? 'Entrar' : 'Criar PIN'}</button><div id="fb"></div>`;
  $('panel').classList.remove('hidden'); $('x').onclick = closeP;
  $('go').onclick = () => {
    const v = $('pin').value.trim();
    if (!/^\d{4}$/.test(v)) { $('fb').innerHTML = '<div class="exp">O PIN precisa ter 4 números.</div>'; return; }
    if (has) { if (v !== has) { $('fb').innerHTML = '<div class="exp">PIN incorreto.</div>'; return; } }
    else { try { localStorage.setItem(PINK, v); } catch (e) {} }
    next();
  };
}
function closeP() { delete $('pbody').dataset.t; C.closePanel(); }
const ECO_S = () => C.S();
let sel = 'inflacao', dur = 180;
function panel() {
  const st = ECO.macroState(); const p = $('pbody');
  const ev = st.ev && EVS[st.ev];
  p.innerHTML = `<div class="top-line"><h2>👩‍🏫 Painel do Professor</h2><button class="sm" id="x">Fechar</button></div>
  <p class="sub">Você é o "Banco Central" da cidade. Dispare eventos e converse com a turma sobre o efeito deles.</p>
  <div class="exp">${ev ? `${ev.emoji} <b>${ev.name}</b> ativo, faltam <b>${fmt(st.left)}</b>.` : 'Nenhum evento ativo.'} · Taxa Selic: <b>${String(st.selic).replace('.', ',')}% ao ano</b></div>
  <h3>Eventos</h3>
  <div class="seg"><button data-e="inflacao" class="${sel === 'inflacao' ? 'on' : ''}">📈 Inflação</button><button data-e="black" class="${sel === 'black' ? 'on' : ''}">🛍️ Black Friday</button></div>
  <label>Duração</label><div class="seg">${[[120, '2 min'], [180, '3 min'], [300, '5 min'], [600, '10 min']].map(([s, t]) => `<button data-d="${s}" class="${dur === s ? 'on' : ''}">${t}</button>`).join('')}</div>
  <button class="big" id="fire">Disparar ${EVS[sel].emoji} ${EVS[sel].name}</button>
  ${st.ev ? '<button class="big alt" id="stop">Encerrar evento agora</button>' : ''}
  <div class="exp"><b>Para debater:</b><br>${EVS[sel].debate.map((d) => '• ' + d).join('<br>')}</div>
  <h3>Taxa Selic da cidade</h3>
  <div class="kv"><span>Selic</span><b id="sv">${String(st.selic).replace('.', ',')}% ao ano</b></div>
  <input type="range" class="slider" id="sl" min="2" max="20" step="0.5" value="${st.selic}">
  <button class="big alt" id="ap">Aplicar Selic</button><button class="sm" id="rs">Voltar para 10,5%</button>
  <p class="tiny">Selic alta: a reserva e o Tesouro rendem mais, e empréstimos e dívidas ficam mais caros. Selic baixa: o contrário. Pergunte: quem ganha e quem perde?</p>
  <h3>Modo aula (Teste da Espera)</h3><p class="tiny">Liga: a espera da lista de desejos vira 3 minutos em vez de 1 dia. Vale neste aparelho.</p><button class="big alt" id="au">${ECO_S().aula ? '🎓 Modo aula LIGADO (tocar para desligar)' : 'Ligar modo aula'}</button>
  <button class="sm" id="cp">Trocar PIN</button>`;
  p.dataset.t = 1; $('panel').classList.remove('hidden'); $('x').onclick = closeP;
  p.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => { sel = b.dataset.e; panel(); }));
  p.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { dur = +b.dataset.d; panel(); }));
  $('fire').onclick = () => { ECO.setEvent(sel, dur); closeP(); announce(sel); tick(); };
  if ($('stop')) $('stop').onclick = () => { ECO.setEvent(null, 0); panel(); tick(); };
  $('sl').oninput = () => { $('sv').textContent = String($('sl').value).replace('.', ',') + '% ao ano'; };
  $('ap').onclick = () => { ECO.setSelic(+$('sl').value); C.toast(`🏦 Selic agora em ${String($('sl').value).replace('.', ',')}% ao ano`); panel(); tick(); };
  $('rs').onclick = () => { ECO.setSelic(10.5); panel(); tick(); };
  $('au').onclick = () => { const x = C.S(); x.aula = !x.aula; C.save(); C.toast(x.aula ? '🎓 Modo aula ligado: espera de 3 minutos.' : 'Modo aula desligado: espera de 1 dia.'); panel(); };
  $('cp').onclick = () => { try { localStorage.removeItem(PINK); } catch (e) {} pinGate(panel); };
}
export function open() { pinGate(panel); }
let last = '';
function tick() {
  const st = ECO.macroState(); const el = $('macro'); const ev = st.ev && EVS[st.ev];
  const txt = (ev ? `${ev.emoji} ${ev.name} · ${fmt(st.left)}` : '') + (st.selic !== 10.5 ? `${ev ? ' · ' : ''}🏦 Selic ${String(st.selic).replace('.', ',')}%` : '');
  if (txt !== last) { last = txt; el.textContent = txt; el.classList.toggle('hidden', !txt); }
  if (!ev && last === '' ) return;
  if (!ev && st.left === 0 && $('pbody').dataset.t) return;
}
let ended = false;
export function init(ctx) { C = ctx; setInterval(() => { const was = last.includes('·') && /^(📈|🛍️)/.test(last); tick(); const now = /^(📈|🛍️)/.test(last); if (was && !now && !ended) C.toast('⏰ O evento terminou. Os preços voltaram ao normal.'); }, 1000); }
