// Fatia 5: turma online (aluno, professor, admin), feirinha e cooperativas. Só apelido/primeiro nome + matrícula.
import { rpc } from './net.js';
import * as ECO from './economy.js';
import * as TCH from './teacher.js';
let C = null;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'cdd.cls';
let ses = null; try { ses = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
const saveSes = () => { try { ses ? localStorage.setItem(KEY, JSON.stringify(ses)) : localStorage.removeItem(KEY); } catch (e) {} };
const BAND = { a: '4 a 6 anos', b: '7 a 10 anos', c: '11 a 14 anos' };
let timer = null, lastCoins = 0, busy = false;
const P = () => $('pbody');
const show = (html) => { const p = P(); p.dataset.t = 1; p.innerHTML = html; $('panel').classList.remove('hidden'); const x = $('x'); if (x) x.onclick = close; };
function close() { stopPoll(); delete P().dataset.t; C.closePanel(); }
const head = (t) => `<div class="top-line"><h2>${t}</h2><button class="sm" id="x">Fechar</button></div>`;
const err = (e) => `<div class="exp">⚠️ ${esc(e && e.message === 'rede 429' ? 'Muitas tentativas. Espere um pouco.' : 'Sem conexão com a turma. Tente de novo.')}</div>`;
let poll = null; const stopPoll = () => { clearInterval(poll); poll = null; };
const back = (fn) => { $('bk').onclick = fn; };

// ---------- hub ----------
export function open() {
  if (ses) return studentHub();
  show(`${head('🏫 Turma online')}<p class="sub">Entre na sua turma para jogar com os colegas.</p>
  <button class="big" id="a">🎒 Sou aluno</button><button class="big alt" id="p">👩‍🏫 Sou professor(a)</button><button class="big alt" id="m" style="background:#475569;box-shadow:0 4px 0 #1e293b">🛠️ Administração da escola</button>
  <p class="tiny">O jogo funciona sozinho sem turma. Guardamos só primeiro nome e matrícula.</p>`);
  $('a').onclick = studentLogin; $('p').onclick = teacherLogin; $('m').onclick = adminLogin;
}

// ---------- aluno ----------
function studentLogin() {
  show(`${head('🎒 Entrar na turma')}<p class="sub">Digite o código de 5 letras que o professor te deu.</p>
  <input id="cd" maxlength="5" placeholder="ABCDE" autocapitalize="characters" style="text-align:center;letter-spacing:8px;text-transform:uppercase"><button class="big" id="go">Entrar</button><button class="sm" id="bk">Voltar</button><div id="fb"></div>`);
  back(open);
  $('go').onclick = async () => {
    const lc = $('cd').value.trim().toUpperCase(); if (lc.length !== 5) { $('fb').innerHTML = '<div class="exp">O código tem 5 letras.</div>'; return; }
    try {
      const r = await rpc('student_login', { lc });
      if (!r) { $('fb').innerHTML = '<div class="exp">Código não encontrado.</div>'; return; }
      const first = !(r.progress && r.progress.init); const S = C.S();
      ses = { sid: r.id, lc, name: r.name, cls: r.class, band: r.band }; saveSes();
      S.name = r.name; S.band = r.band; if (r.avatar && r.avatar.a) { S.avatar = r.avatar.a; if (r.avatar.equip) S.equip = r.avatar.equip; }
      lastCoins = r.coins; S.coins = r.coins + (first ? Math.min(S.coins || 0, 300) : 0);
      await sync(true); C.save(); C.hud(); C.reloadAvatar && C.reloadAvatar(); startSync(); ECO.toast(`🏫 Bem-vindo(a), ${r.name}!`); studentHub();
    } catch (e) { $('fb').innerHTML = err(e); }
  };
}
async function sync(first) {
  if (!ses || busy) return null; busy = true;
  try {
    const S = C.S(); const sent = S.coins; const d = sent - lastCoins;
    const r = await rpc('student_sync', { sid: ses.sid, lc: ses.lc, dcoins: d, av: { a: S.avatar, equip: S.equip || {} }, prog: { init: 1, stars: S.stars || {} } });
    if (!r) { ses = null; saveSes(); stopSync(); return null; }
    S.coins = r.coins + (S.coins - sent); lastCoins = r.coins;
    const m = S.macro || {};
    if (r.ev) { const left = Math.max(1, Math.round((new Date(r.ev_until) - Date.now()) / 1000)); if (m.ev !== r.ev) { ECO.setEvent(r.ev, left); S.macro.remote = 1; if (!first) TCH.announce(r.ev); } }
    else if (m.ev && m.remote) { ECO.setEvent(null, 0); S.macro.remote = 0; }
    if (Number(r.selic) !== ECO.selicNow()) ECO.setSelic(Number(r.selic));
    C.save(); C.hud(); return r;
  } catch (e) { return null; } finally { busy = false; }
}
function startSync() { stopSync(); timer = setInterval(sync, 12000); }
function stopSync() { clearInterval(timer); timer = null; }
function studentHub() {
  show(`${head('🏫 ' + esc(ses.name))}<div class="exp">Turma: <b>${esc(ses.cls)}</b> · 🪙 ${C.S().coins}</div>
  <button class="big" id="fe">🧺 Feirinha dos alunos</button><button class="big alt" id="co">🤝 Cooperativas</button><button class="sm" id="lo">Sair da turma</button>`);
  $('fe').onclick = feirinha; $('co').onclick = coops;
  $('lo').onclick = () => { ses = null; saveSes(); stopSync(); ECO.toast('Você saiu da turma.'); open(); };
}
async function feirinha(msg) {
  let l = []; try { l = await rpc('stall_list', { sid: ses.sid, lc: ses.lc }) || []; } catch (e) { return show(`${head('🧺 Feirinha')}${err(e)}<button class="sm" id="bk">Voltar</button>`), back(studentHub); }
  show(`${head('🧺 Feirinha dos alunos')}<p class="sub">Venda algo e compre dos colegas. Você tem 🪙 <b>${C.S().coins}</b>. ${msg ? '<br><b>' + esc(msg) + '</b>' : ''}</p>
  ${l.length ? l.map((k) => `<div class="row"><div><b>${esc(k.item)}</b><br><small>de ${esc(k.seller)}</small></div><div class="st">🪙 ${k.price}<br>${k.mine ? `<button class="sm" data-c="${k.id}">Retirar</button>` : `<button class="sm" data-b="${k.id}">Comprar</button>`}</div></div>`).join('') : '<p class="exp">Nenhuma banca ainda. Seja o primeiro a vender!</p>'}
  <h3>Montar minha banca</h3><input id="it" maxlength="30" placeholder="O que vai vender? (ex.: Desenho)"><input id="pr" type="number" min="1" max="500" placeholder="Preço em moedas (1 a 500)" style="margin-top:6px"><button class="big alt" id="mk">Colocar à venda</button>
  <p class="tiny">Máximo de 5 bancas abertas. Use só nomes de coisas de brincadeira, sem dados pessoais.</p><button class="sm" id="bk">Voltar</button>`);
  back(studentHub);
  P().querySelectorAll('[data-b]').forEach((b) => (b.onclick = async () => { await sync(); try { const r = await rpc('stall_buy', { sid: ses.sid, lc: ses.lc, kid: b.dataset.b }); if (r && r.ok) { C.S().coins = r.coins; lastCoins = r.coins; C.save(); C.hud(); feirinha('Comprou! 🎉'); } else feirinha('Não deu: moedas insuficientes ou já vendido.'); } catch (e) { feirinha('Sem conexão.'); } }));
  P().querySelectorAll('[data-c]').forEach((b) => (b.onclick = async () => { try { await rpc('stall_cancel', { sid: ses.sid, lc: ses.lc, kid: b.dataset.c }); } catch (e) {} feirinha(); }));
  $('mk').onclick = async () => { const it = $('it').value.trim(), pr = Math.round(+$('pr').value); if (!it || !(pr >= 1 && pr <= 500)) return feirinha('Escreva o item e um preço de 1 a 500.'); try { const ok = await rpc('stall_create', { sid: ses.sid, lc: ses.lc, it, pr }); feirinha(ok ? 'Banca aberta! ✅' : 'Limite de 5 bancas abertas.'); } catch (e) { feirinha('Sem conexão.'); } };
}
async function coops(msg) {
  let l = []; try { l = await rpc('coop_list', { sid: ses.sid, lc: ses.lc }) || []; } catch (e) { return show(`${head('🤝 Cooperativas')}${err(e)}<button class="sm" id="bk">Voltar</button>`), back(studentHub); }
  const mine = l.find((k) => k.in);
  show(`${head('🤝 Cooperativas')}<p class="sub">Juntos vocês alcançam metas maiores. Máximo de 5 por grupo. Você tem 🪙 <b>${C.S().coins}</b>. ${msg ? '<br><b>' + esc(msg) + '</b>' : ''}</p>
  ${l.map((k) => `<div class="row"><div><b>${esc(k.name)}</b>${k.in ? ' ✅' : ''}<br><small>${k.members}/5 membros · cofre 🪙 ${k.vault} de ${k.goal}</small><div class="bar" style="width:100%;margin-top:4px"><i style="width:${Math.min(100, Math.round(100 * k.vault / k.goal))}%"></i></div></div><div class="st">${k.in ? `<button class="sm" data-d="${k.id}" data-n="10">+10</button> <button class="sm" data-d="${k.id}" data-n="25">+25</button>` : (!mine && k.members < 5 ? `<button class="sm" data-j="${k.id}">Entrar</button>` : '')}</div></div>`).join('') || '<p class="exp">Nenhuma cooperativa ainda.</p>'}
  ${mine ? '' : `<h3>Criar cooperativa</h3><input id="cn" maxlength="24" placeholder="Nome do grupo"><input id="cg" type="number" min="50" max="2000" placeholder="Meta em moedas (50 a 2000)" style="margin-top:6px"><button class="big alt" id="mk">Criar</button>`}
  <button class="sm" id="bk">Voltar</button>`);
  back(studentHub);
  P().querySelectorAll('[data-j]').forEach((b) => (b.onclick = async () => { try { coops((await rpc('coop_join', { sid: ses.sid, lc: ses.lc, kid: b.dataset.j })) ? 'Você entrou! 🎉' : 'Grupo cheio.'); } catch (e) { coops('Sem conexão.'); } }));
  P().querySelectorAll('[data-d]').forEach((b) => (b.onclick = async () => { await sync(); try { const r = await rpc('coop_deposit', { sid: ses.sid, lc: ses.lc, kid: b.dataset.d, amt: +b.dataset.n }); if (r && r.ok) { C.S().coins = r.coins; lastCoins = r.coins; C.save(); C.hud(); coops('Depositou no cofre! 🪙'); } else coops('Moedas insuficientes.'); } catch (e) { coops('Sem conexão.'); } }));
  if ($('mk')) $('mk').onclick = async () => { const n = $('cn').value.trim(), g = Math.round(+$('cg').value); if (!n || !(g >= 50 && g <= 2000)) return coops('Nome e meta de 50 a 2000.'); try { coops((await rpc('coop_create', { sid: ses.sid, lc: ses.lc, n, g })) ? 'Cooperativa criada! 🤝' : 'Não foi possível criar.'); } catch (e) { coops('Sem conexão.'); } };
}

// ---------- professor ----------
let T = null;
function teacherLogin() {
  show(`${head('👩‍🏫 Professor(a)')}<p class="sub">Use o código e o PIN que a administração da escola te deu.</p>
  <input id="tc" maxlength="5" placeholder="Código (5 letras)" autocapitalize="characters" style="text-transform:uppercase"><input id="tp" type="password" inputmode="numeric" maxlength="6" placeholder="PIN de 6 números" style="margin-top:6px"><button class="big" id="go">Entrar</button><button class="sm" id="bk">Voltar</button><div id="fb"></div>`);
  back(open);
  $('go').onclick = async () => { try { const r = await rpc('teacher_login', { tc: $('tc').value.trim().toUpperCase(), p: $('tp').value.trim() }); if (!r) { $('fb').innerHTML = '<div class="exp">Código ou PIN incorreto. Depois de 5 erros, espere 15 minutos.</div>'; return; } T = { id: r.id, pin: $('tp').value.trim(), name: r.name, classes: r.classes, cur: r.classes[0] && r.classes[0].id, sel: 'inflacao', dur: 180 }; teacherPanel(); } catch (e) { $('fb').innerHTML = err(e); } };
}
async function teacherPanel(msg) {
  stopPoll();
  const c = T.classes.find((x) => x.id === T.cur);
  if (!c) return show(`${head('👩‍🏫 ' + esc(T.name))}<p class="exp">Você ainda não tem turma. Peça à administração para criar uma.</p>`);
  let ro = []; try { ro = await rpc('teacher_roster', { t: T.id, p: T.pin, c: c.id }) || []; } catch (e) {}
  const EV = { inflacao: '📈 Inflação', black: '🛍️ Black Friday' }; const on = c.ev && new Date(c.ev_until) > Date.now() ? c.ev : null; const now = Date.now();
  show(`${head('👩‍🏫 ' + esc(T.name))}
  ${T.classes.length > 1 ? `<div class="seg" style="flex-wrap:wrap">${T.classes.map((x) => `<button data-k="${x.id}" class="${x.id === T.cur ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
  <div class="exp">Turma <b>${esc(c.name)}</b> (${BAND[c.band]}) · código da turma <b>${esc(c.code)}</b>${on ? `<br>${EV[on]} ativo` : ''}<br>Selic: <b>${String(c.selic).replace('.', ',')}%</b>${msg ? '<br><b>' + esc(msg) + '</b>' : ''}</div>
  <h3>Evento para a turma toda</h3>
  <div class="seg"><button data-e="inflacao" class="${T.sel === 'inflacao' ? 'on' : ''}">📈 Inflação</button><button data-e="black" class="${T.sel === 'black' ? 'on' : ''}">🛍️ Black Friday</button></div>
  <div class="seg" style="margin-top:6px">${[[120, '2 min'], [180, '3 min'], [300, '5 min'], [600, '10 min']].map(([s, t]) => `<button data-d="${s}" class="${T.dur === s ? 'on' : ''}">${t}</button>`).join('')}</div>
  <button class="big" id="fire">Disparar para todos</button>${on ? '<button class="big alt" id="stop">Encerrar evento</button>' : ''}
  <h3>Taxa Selic da turma</h3><div class="kv"><span>Selic</span><b id="sv">${String(c.selic).replace('.', ',')}% ao ano</b></div><input type="range" class="slider" id="sl" min="2" max="20" step="0.5" value="${c.selic}"><button class="big alt" id="ap">Aplicar Selic</button>
  <h3>Alunos (${ro.length})</h3>${ro.map((s) => `<div class="kv"><span>${now - new Date(s.last_seen || 0) < 40000 ? '🟢' : '⚪'} ${esc(s.n)}</span><b>🪙 ${s.coins}</b></div>`).join('') || '<p class="tiny">Nenhum aluno cadastrado.</p>'}
  <button class="sm" id="ex">Sair</button>`);
  P().querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { T.cur = b.dataset.k; teacherPanel(); }));
  P().querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => { T.sel = b.dataset.e; teacherPanel(); }));
  P().querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { T.dur = +b.dataset.d; teacherPanel(); }));
  const set = async (s, e, secs, m) => { try { await rpc('teacher_set_macro', { t: T.id, p: T.pin, c: c.id, s, e, secs }); c.selic = s; c.ev = e || null; c.ev_until = e ? new Date(Date.now() + secs * 1000).toISOString() : null; teacherPanel(m); } catch (x) { teacherPanel('Sem conexão.'); } };
  $('fire').onclick = () => set(+c.selic, T.sel, T.dur, 'Evento enviado para a turma! Os alunos recebem em até 12 s.');
  if ($('stop')) $('stop').onclick = () => set(+c.selic, '', 0, 'Evento encerrado.');
  $('sl').oninput = () => { $('sv').textContent = String($('sl').value).replace('.', ',') + '% ao ano'; };
  $('ap').onclick = () => set(+$('sl').value, on || '', on ? Math.max(1, Math.round((new Date(c.ev_until) - Date.now()) / 1000)) : 0, 'Selic aplicada.');
  $('ex').onclick = () => { T = null; close(); };
  poll = setInterval(async () => { if (!T || !$('sl') || document.activeElement === $('sl')) return; try { const r = await rpc('teacher_roster', { t: T.id, p: T.pin, c: c.id }); if (r) { const h = P().querySelector('h3:last-of-type'); if (h) { h.textContent = `Alunos (${r.length})`; let n = h.nextSibling; const list = r.map((s) => `<div class="kv"><span>${Date.now() - new Date(s.last_seen || 0) < 40000 ? '🟢' : '⚪'} ${esc(s.n)}</span><b>🪙 ${s.coins}</b></div>`).join(''); const tmp = document.createElement('div'); tmp.innerHTML = list; while (n && n.id !== 'ex') { const nx = n.nextSibling; n.remove(); n = nx; } while (tmp.firstChild) P().insertBefore(tmp.firstChild, $('ex')); } } } catch (e) {} }, 10000);
}

// ---------- administração ----------
let A = null;
function adminLogin() {
  show(`${head('🛠️ Administração')}<p class="sub">Só a direção/coordenação. Entre com o PIN de admin (mínimo 8 caracteres).</p>
  <input id="ap" type="password" placeholder="PIN de admin"><button class="big" id="go">Entrar</button><button class="big alt" id="nw">Primeiro acesso: criar PIN</button><button class="sm" id="bk">Voltar</button><div id="fb"></div>`);
  back(open);
  $('go').onclick = async () => { const p = $('ap').value; try { if (await rpc('admin_check', { p })) { A = { p, tab: 't' }; adminPanel(); } else $('fb').innerHTML = '<div class="exp">PIN incorreto. Depois de 5 erros, espere 15 minutos.</div>'; } catch (e) { $('fb').innerHTML = err(e); } };
  $('nw').onclick = async () => { const p = $('ap').value; if (p.length < 8) { $('fb').innerHTML = '<div class="exp">Crie um PIN com pelo menos 8 caracteres e anote em lugar seguro.</div>'; return; } try { if (await rpc('admin_setup', { p })) { A = { p, tab: 't' }; adminPanel('PIN de admin criado. Guarde-o!'); } else $('fb').innerHTML = '<div class="exp">Já existe um PIN de admin. Use "Entrar".</div>'; } catch (e) { $('fb').innerHTML = err(e); } };
}
async function adminPanel(msg, extra) {
  let d; try { d = await rpc('admin_list', { p: A.p }); } catch (e) { return show(`${head('🛠️ Administração')}${err(e)}`); }
  if (!d) return adminLogin();
  const tn = (id) => (d.teachers.find((t) => t.id === id) || {}).name || '—';
  const tabs = `<div class="seg"><button data-t="t" class="${A.tab === 't' ? 'on' : ''}">Professores</button><button data-t="c" class="${A.tab === 'c' ? 'on' : ''}">Turmas</button><button data-t="a" class="${A.tab === 'a' ? 'on' : ''}">Alunos</button></div>`;
  let body = '';
  if (A.tab === 't') body = `<h3>Cadastrar professor(a)</h3><input id="tn" maxlength="30" placeholder='Nome de exibição (ex.: "Profa. Ana")'><button class="big alt" id="ta">Cadastrar</button>
    ${d.teachers.map((t) => `<div class="row"><div><b>${esc(t.name)}</b><br><small>código ${esc(t.code)}</small></div><div class="st"><button class="sm" data-x="teacher" data-i="${t.id}">Apagar</button></div></div>`).join('') || '<p class="tiny">Nenhum professor.</p>'}
    <p class="tiny">O PIN do professor aparece uma única vez ao cadastrar. Se perder, apague e cadastre de novo.</p>`;
  if (A.tab === 'c') body = `<h3>Criar turma</h3><input id="cn" maxlength="30" placeholder='Nome (ex.: "3º ano B")'><label>Faixa de idade</label><div class="seg" id="bd">${['a', 'b', 'c'].map((k) => `<button data-b="${k}" class="${(A.band || 'b') === k ? 'on' : ''}">${BAND[k]}</button>`).join('')}</div>
    <label>Professor(a)</label><select id="ts" style="width:100%;font-size:18px;padding:10px;border-radius:12px">${d.teachers.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('') || '<option value="">(cadastre um professor antes)</option>'}</select><button class="big alt" id="ca">Criar turma</button>
    ${d.classes.map((c) => `<div class="row"><div><b>${esc(c.name)}</b> · ${BAND[c.band]}<br><small>${esc(tn(c.teacher_id))} · código <b>${esc(c.code)}</b> · ${c.students} alunos</small></div><div class="st"><button class="sm" data-x="class" data-i="${c.id}">Apagar</button></div></div>`).join('')}`;
  if (A.tab === 'a') { const cur = A.cls || (d.classes[0] && d.classes[0].id); const sts = d.students.filter((s) => s.class_id === cur);
    body = `<div class="exp">🔒 <b>Privacidade (LGPD):</b> cadastre só o <b>primeiro nome</b> e o <b>número de matrícula</b>. Para menores de 12 anos, a escola deve ter autorização dos responsáveis; esse consentimento fica com a escola, fora do app. Dá para apagar qualquer aluno ou turma de vez.</div>
    <label>Turma</label><select id="cs" style="width:100%;font-size:18px;padding:10px;border-radius:12px">${d.classes.map((c) => `<option value="${c.id}" ${c.id === cur ? 'selected' : ''}>${esc(c.name)}</option>`).join('') || '<option value="">(crie uma turma antes)</option>'}</select>
    <label>Lista de alunos (uma linha por aluno: Nome;matrícula)</label><textarea id="ls" rows="5" placeholder="Ana;20240101&#10;Beto;20240102" style="width:100%;font-size:16px;padding:10px;border:2px solid #cbd5e1;border-radius:12px"></textarea><button class="big alt" id="sa">Cadastrar alunos</button>
    ${extra || ''}<h3>Alunos da turma (${sts.length})</h3>${sts.map((s) => `<div class="row"><div><b>${esc(s.n)}</b> · mat. ${esc(s.m)}<br><small>código de entrada <b>${esc(s.code)}</b> · 🪙 ${s.coins}</small></div><div class="st"><button class="sm" data-x="student" data-i="${s.id}">Apagar</button></div></div>`).join('')}
    <button class="sm" id="ec">Exportar turma (CSV)</button>`; }
  show(`${head('🛠️ Administração')}${msg ? '<div class="exp"><b>' + esc(msg) + '</b></div>' : ''}${tabs}${body}<button class="sm" id="ex">Sair</button>`);
  P().querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { A.tab = b.dataset.t; adminPanel(); }));
  P().querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Confirmar?'; return; } rpc('admin_delete', { p: A.p, kind: b.dataset.x, i: b.dataset.i }).then(() => adminPanel('Apagado.')).catch(() => adminPanel('Sem conexão.')); }));
  $('ex').onclick = () => { A = null; close(); };
  if ($('ta')) $('ta').onclick = async () => { const n = $('tn').value.trim(); if (!n) return; try { const r = await rpc('admin_create_teacher', { p: A.p, n }); adminPanel(r ? `Professor(a) ${r.name}: código ${r.code} · PIN ${r.pin} (anote agora, não aparece de novo)` : 'Falhou.'); } catch (e) { adminPanel('Sem conexão.'); } };
  P().querySelectorAll('#bd [data-b]').forEach((b) => (b.onclick = () => { A.band = b.dataset.b; P().querySelectorAll('#bd button').forEach((x) => x.classList.toggle('on', x === b)); }));
  if ($('ca')) $('ca').onclick = async () => { const n = $('cn').value.trim(), t = $('ts').value; if (!n || !t) return adminPanel('Informe o nome e escolha o professor.'); try { const r = await rpc('admin_create_class', { p: A.p, n, b: A.band || 'b', t }); adminPanel(r ? `Turma criada. Código da turma: ${r.code}` : 'Falhou.'); } catch (e) { adminPanel('Sem conexão.'); } };
  if ($('cs')) $('cs').onchange = () => { A.cls = $('cs').value; adminPanel(); };
  if ($('sa')) $('sa').onclick = async () => {
    const cid = $('cs').value; const rows = $('ls').value.split('\n').map((l) => l.split(/[;,\t]/).map((x) => x.trim())).filter((r) => r[0] && r[1]).map((r) => ({ n: r[0].split(/\s+/)[0], m: r[1] }));
    if (!cid || !rows.length) return adminPanel('Escolha a turma e escreva ao menos uma linha Nome;matrícula.');
    try { const r = await rpc('admin_add_students', { p: A.p, cid, rows }); A.cls = cid; adminPanel(`${rows.length} aluno(s) cadastrado(s). Cada um tem um código de entrada abaixo.`); } catch (e) { adminPanel('Sem conexão.'); } };
  if ($('ec')) $('ec').onclick = () => { const cur = A.cls || (d.classes[0] && d.classes[0].id); const cl = d.classes.find((c) => c.id === cur); const csv = 'nome,matricula,codigo,moedas\n' + d.students.filter((s) => s.class_id === cur).map((s) => [s.n, s.m, s.code, s.coins].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'turma-' + (cl ? cl.name : 'x') + '.csv'; a.click(); };
}
export function init(ctx) { C = ctx; if (ses) { lastCoins = ctx.S().coins; sync(true).then(startSync); } }
