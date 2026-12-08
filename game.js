import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';
import { PLACES } from './content.js';
import * as ECO from './economy.js';
import * as SCM from './scams.js';
import * as DST from './districts.js';
import * as AV from './avatar.js';
import * as TCH from './teacher.js';
import * as CLS from './class.js';
import * as CON from './consumo.js';
import * as VID from './vida.js';
import * as MUS from './museu.js';
import * as JAR from './jardim.js';
const SPOTS = {};

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const KEY = 'cdd.v1';
const BANDS = { a: '4 a 6 anos', b: '7 a 10 anos', c: '11 a 14 anos' };
const CHARS = 'abcdefghijklmnopqr'.split('');
const brl = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- estado salvo ----------
let S = { name: '', band: 'b', avatar: 'a', stars: {}, coins: 0, project: null, reserve: 0, debt: 0, city: 0, taxPaid: 0, bag: {}, toReport: [], reported: 0 };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);

// ---------- cena ----------
const canvas = $('gl');
const coarse = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !coarse;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bdcf7);
scene.fog = new THREE.Fog(0x9bdcf7, 90, 190);
const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 400);
scene.add(new THREE.HemisphereLight(0xffffff, 0x88aa77, 1.5));
const sun = new THREE.DirectionalLight(0xfff3d6, 2.2);
sun.position.set(-40, 70, 30);
sun.castShadow = !coarse;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 200 });
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x86d36b }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 62 : 48;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- carregamento ----------
const packP = fetch('assets.pack').then((r) => { if (!r.ok) throw new Error('assets.pack ' + r.status); return r.arrayBuffer(); }).then((buf) => {
  const hl = new DataView(buf).getUint32(0, true);
  const idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  return { buf, base: 4 + hl, idx };
});
const blobs = {};
const manager = new THREE.LoadingManager();
let PACK = null;
manager.setURLModifier((url) => {
  if (!PACK) return url;
  const key = url.replace(/^\.\//, '');
  const e = PACK.idx[key];
  if (!e) return url;
  if (!blobs[key]) blobs[key] = URL.createObjectURL(new Blob([new Uint8Array(PACK.buf, PACK.base + e[0], e[1])], { type: key.endsWith('.png') ? 'image/png' : 'application/octet-stream' }));
  return blobs[key];
});
const loader = new GLTFLoader(manager);
const cache = {};
let loadedN = 0, totalN = 1;
function load(path) {
  if (!cache[path]) cache[path] = packP.then((P) => {
    PACK = P;
    const e = P.idx[path]; if (!e) throw new Error('modelo ausente: ' + path);
    const ab = P.buf.slice(P.base + e[0], P.base + e[0] + e[1]);
    return loader.parseAsync(ab, path.slice(0, path.lastIndexOf('/') + 1));
  }).then((g) => { loadedN++; $('loadbar').style.width = Math.min(100, (loadedN / totalN) * 100) + '%'; return g; });
  return cache[path];
}
const prep = (o, cast = true) => o.traverse((m) => { if (m.isMesh) { m.castShadow = cast && !coarse; m.receiveShadow = true; } });
async function inst(path, scale, cast = true) {
  const g = await load(path);
  const o = g.scene.clone(true);
  o.scale.setScalar(scale); prep(o, cast);
  return o;
}

// ---------- mapa ----------
const colliders = [];
const markers = {};
const doors = {};
const SLOTS = [
  [-56, -14, 0], [-28, -14, 0], [28, -14, 0], [56, -14, 0],
  [-56, 14, Math.PI], [-28, 14, Math.PI], [28, 14, Math.PI], [56, 14, Math.PI],
  [0, -46, 0], [0, 46, Math.PI],
];
const MODEL = {
  mercado: ['com/building-d', 10], banco: ['com/building-skyscraper-a', 7.5], cofrinho: ['sub/building-type-b', 11],
  bolsa: ['com/building-skyscraper-b', 7.5], receita: ['com/building-h', 10], cripto: ['com/building-skyscraper-c', 7.5],
  juros: ['com/building-f', 10], sonhos: ['sub/building-type-n', 11], cuidar: ['sub/building-type-e', 11], organizar: ['com/building-k', 10],
};
// ordem dos prédios pelos slots, alternando alto e baixo
const ORDER = ['cofrinho', 'sonhos', 'banco', 'bolsa', 'cuidar', 'organizar', 'receita', 'cripto', 'mercado', 'juros'];

function labelSprite(p) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffffee'; g.beginPath(); g.roundRect(6, 6, 500, 148, 40); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#' + p.color.toString(16).padStart(6, '0'); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0f172a';
  g.font = '64px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillText(p.emoji, 70, 82);
  let size = 44; g.font = `800 ${size}px system-ui,sans-serif`;
  while (g.measureText(p.name).width > 360 && size > 22) { size -= 2; g.font = `800 ${size}px system-ui,sans-serif`; }
  g.fillText(p.name, 300, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(9, 2.8, 1); s.renderOrder = 10; return s;
}

async function buildWorld() {
  // ruas
  const ROAD = 'models/road/';
  const addRoad = async (name, x, z, rot = 0) => { const r = await inst(ROAD + name + '.glb', 10, false); r.position.set(x, 0.02, z); r.rotation.y = rot; scene.add(r); };
  for (let x = -90; x <= 90; x += 10) await addRoad(x === 0 ? 'road-crossroad' : 'road-straight', x, 0, 0);
  for (let z = -40; z <= 40; z += 10) if (z !== 0) await addRoad('road-straight', 0, z, Math.PI / 2);
  // postes
  for (let x = -80; x <= 80; x += 20) for (const sz of [-1, 1]) {
    if (Math.abs(x) < 8) continue;
    const l = await inst(ROAD + 'light-square.glb', 10); l.position.set(x, 0, sz * 5.4); l.rotation.y = sz > 0 ? Math.PI : 0; scene.add(l);
  }
  // lugares
  for (let i = 0; i < ORDER.length; i++) {
    const p = PLACES.find((q) => q.id === ORDER[i]);
    const [x, z, rot] = SLOTS[i];
    const [file, sc] = MODEL[p.id];
    const b = await inst('models/' + file + '.glb', sc);
    b.position.set(x, 0, z); b.rotation.y = rot; scene.add(b);
    const box = new THREE.Box3().setFromObject(b); const size = box.getSize(new THREE.Vector3());
    colliders.push({ x, z, hw: size.x / 2 + 0.3, hd: size.z / 2 + 0.3 });
    const fx = Math.sin(rot), fz = Math.cos(rot);
    doors[p.id] = new THREE.Vector3(x + fx * (size.z / 2 + 3), 0, z + fz * (size.z / 2 + 3));
    const lab = labelSprite(p); lab.position.set(x, size.y + 2.5, z); scene.add(lab);
    const mk = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 4), new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x9a6b00 }));
    mk.rotation.x = Math.PI; mk.position.set(x, size.y + 5.5, z); scene.add(mk); markers[p.id] = mk;
    // tapete de entrada
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3, 28), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.55 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(doors[p.id].x, 0.06, doors[p.id].z); scene.add(rug);
  }
  // casas e árvores de fundo
  const houses = 'abcdefghijklmnopqrstu'.split('');
  let k = 0;
  for (const sz of [-1, 1]) for (let x = -84; x <= 84; x += 14) {
    if (Math.abs(x) < 12) continue;
    const t = houses[(k++ * 7) % houses.length];
    if ((sz < 0 && (x === -70 || x === 70)) || (sz > 0 && x === 14)) continue;
    const h = await inst(`models/sub/building-type-${t}.glb`, 10);
    h.position.set(x, 0, sz * 38); h.rotation.y = sz > 0 ? Math.PI : 0; scene.add(h);
    colliders.push({ x, z: sz * 38, hw: 7, hd: 5.5 });
  }
  const rnd = mulberry(7);
  for (let n = 0; n < 70; n++) {
    const x = (rnd() - 0.5) * 190, z = (rnd() - 0.5) * 110;
    if (Math.abs(z) < 24 && true) continue;
    if (Math.abs(x) < 9) continue;
    if (Math.abs(Math.abs(z) - 38) < 7) continue;
    const t = await inst(`models/sub/tree-${rnd() > 0.5 ? 'large' : 'small'}.glb`, 14);
    t.position.set(x, 0, z); t.rotation.y = rnd() * 6; scene.add(t);
    colliders.push({ x, z, hw: 1.2, hd: 1.2 });
  }
  // árvores ao longo da rua vertical
  for (const z of [-30, -22, 22, 30]) for (const sx of [-1, 1]) {
    const t = await inst('models/sub/tree-large.glb', 14); t.position.set(sx * 9, 0, z); scene.add(t); colliders.push({ x: sx * 9, z, hw: 1.2, hd: 1.2 });
  }
  // moradores parados na praça
  const npcs = [['d', -8, 8, 2.2], ['h', 9, -8, -2.4], ['m', 8, 9, 3.6]];
  for (const [c, x, z, ry] of npcs) {
    const n = await loadChar(c, 2.6); n.obj.position.set(x, 0, z); n.obj.rotation.y = ry; scene.add(n.obj);
    n.play('idle'); npcMix.push(n.mixer); colliders.push({ x, z, hw: 1, hd: 1 });
  }
}
const npcMix = [];
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- personagem ----------
async function loadChar(c, height) {
  const g = await load(`models/char/character-${c}.glb`);
  const obj = new THREE.Group();
  const m = skeletonClone(g.scene);
  const box = new THREE.Box3().setFromObject(m); const h = box.getSize(new THREE.Vector3()).y || 1;
  m.scale.setScalar(height / h); prep(m);
  obj.add(m);
  const mixer = new THREE.AnimationMixer(m);
  const acts = {};
  for (const a of g.animations) acts[a.name] = mixer.clipAction(a);
  let cur = null;
  const play = (n) => { const nx = acts[n]; if (!nx || nx === cur) return; nx.reset().fadeIn(0.15).play(); if (cur) cur.fadeOut(0.15); cur = nx; };
  return { obj, mixer, play, inner: m };
}
function skeletonClone(src) {
  const clone = src.clone(true);
  const srcB = [], cloneB = [];
  src.traverse((n) => { if (n.isBone) srcB.push(n); });
  clone.traverse((n) => { if (n.isBone) cloneB.push(n); });
  const sm = [], cm = [];
  src.traverse((n) => { if (n.isSkinnedMesh) sm.push(n); });
  clone.traverse((n) => { if (n.isSkinnedMesh) cm.push(n); });
  cm.forEach((m, i) => {
    const bones = sm[i].skeleton.bones.map((b) => cloneB[srcB.indexOf(b)]);
    m.skeleton = new THREE.Skeleton(bones, sm[i].skeleton.boneInverses);
    m.bind(m.skeleton, m.matrixWorld);
  });
  return clone;
}
let player = null;
async function spawnPlayer() {
  if (player) scene.remove(player.obj);
  player = await loadChar(S.avatar, 2.6);
  player.obj.position.set(0, 0, 8); scene.add(player.obj); player.play('idle');
  player.heading = Math.PI;
  AV.apply(player);
}

// ---------- controles ----------
const keys = {};
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; if ((e.key === 'Enter' || e.key.toLowerCase() === 'e') && !modalOpen() && near) openSpot(near); });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
const joy = { x: 0, y: 0, id: null };
const joyEl = $('joy'), knob = $('knob');
joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); moveJoy(e); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveJoy(e); });
const endJoy = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy), max = 45; if (m > max) { dx = dx / m * max; dy = dy / m * max; }
  joy.x = dx / max; joy.y = dy / max; knob.style.transform = `translate(${dx}px,${dy}px)`;
}

// ---------- loop ----------
let snapCam = true, lastCloset = false;
let near = null, last = performance.now();
const cam = new THREE.Vector3(0, 24, 38);
function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (player && !modalOpen() && !panelOpen()) {
    let ix = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0) + joy.x;
    let iz = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0) + joy.y;
    const m = Math.hypot(ix, iz);
    if (m > 0.12) {
      if (m > 1) { ix /= m; iz /= m; }
      const sp = 15 * Math.min(1, m);
      move(ix * sp * dt, iz * sp * dt);
      const target = Math.atan2(ix, iz);
      let d = target - player.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      player.heading += d * Math.min(1, dt * 14);
      player.obj.rotation.y = player.heading; player.play('walk');
    } else player.play('idle');
  }
  if (player) {
    const p = player.obj.position;
    const closet = AV.isOpen();
    if (closet !== lastCloset) { lastCloset = closet; scene.traverse((o) => { if (o.isSprite) o.visible = !closet; }); if (closet) player.obj.rotation.y = 0; }
    if (closet) { cam.set(p.x, 3.6, p.z + 12); player.obj.rotation.y += dt * 0.9; player.play('idle'); } else cam.set(p.x, 56, p.z + 17);
    if (snapCam) { camera.position.copy(cam); snapCam = false; } else camera.position.lerp(cam, Math.min(1, dt * (closet ? 6 : 5)));
    if (closet) camera.lookAt(p.x, -0.9, p.z); else camera.lookAt(p.x, 1, p.z - 1);
    sun.position.set(p.x - 30, 70, p.z + 25); sun.target.position.copy(p);
    DST.tick(p.x);
    near = null; let best = 6;
    for (const id in doors) { const d = Math.hypot(doors[id].x - p.x, doors[id].z - p.z); if (d < best) { best = d; near = id; } }
    const nb = $('near');
    if (near && !modalOpen()) { nb.classList.remove('hidden'); const pl = PLACES.find((q) => q.id === near) || SPOTS[near]; $('enter').textContent = SPOTS[near] ? `${pl.emoji} ${near === 'posto' ? 'Entrar: ' : ''}${pl.name}` : `${pl.emoji} Entrar: ${pl.name}`; }
    else nb.classList.add('hidden');
    player.mixer.update(dt);
  }
  npcMix.forEach((m) => m.update(dt));
  const t = now / 1000;
  for (const id in markers) { const mk = markers[id]; mk.visible = !(S.stars[id] > 0); mk.position.y += Math.sin(t * 3 + mk.position.x) * 0.02; mk.rotation.y = t * 2; }
  renderer.render(scene, camera);
  requestAnimationFrame(step);
}
function move(dx, dz) {
  const p = player.obj.position;
  const tryMove = (nx, nz) => {
    if (Math.abs(nx) > 94 || Math.abs(nz) > 60) return false;
    for (const c of colliders) if (Math.abs(nx - c.x) < c.hw + 0.9 && Math.abs(nz - c.z) < c.hd + 0.9) return false;
    return true;
  };
  if (tryMove(p.x + dx, p.z)) p.x += dx;
  if (tryMove(p.x, p.z + dz)) p.z += dz;
}
function teleport(id) {
  const d = doors[id]; player.obj.position.set(d.x, 0, d.z + (d.z > 0 ? -1 : 1) * 0);
  snapCam = true;
}

// ---------- interface ----------
const modalOpen = () => !$('modal').classList.contains('hidden');
const panelOpen = () => !$('panel').classList.contains('hidden');
function hud() {
  $('coins').textContent = S.coins; $('stars').textContent = totalStars(); $('smax').textContent = PLACES.length * 3;
  $('who').textContent = '🙂 ' + (S.name || 'Explorador');
  $('wbtn').textContent = '💼 Carteira' + (S.debt > 0.5 ? ' ⚠️' : '');
  const pj = $('proj');
  if (S.project) { pj.classList.remove('hidden'); pj.textContent = `🌈 ${S.project.name}: ${brl(S.project.monthly)}/mês`; } else pj.classList.add('hidden');
}
const speak = (t) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {} };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const starsTxt = (n) => '⭐'.repeat(n) + '☆'.repeat(3 - n);

$('enter').addEventListener('click', () => near && openSpot(near));
function openSpot(id) { if (SPOTS[id]) return SPOTS[id].open(id); return openPlace(id); }
$('mbtn').addEventListener('click', openMissions);
$('menu').addEventListener('click', openMenu);
$('wbtn').addEventListener('click', () => ECO.openWallet());
$('vbtn').addEventListener('click', () => AV.openCloset());

function closeModal() { $('modal').classList.add('hidden'); try { speechSynthesis.cancel(); } catch (e) {} }
function closePanel() { $('panel').classList.add('hidden'); }

function openMissions() {
  const done = PLACES.filter((p) => S.stars[p.id] > 0).length;
  $('pbody').innerHTML = `<div class="top-line"><h2>🎯 Missões</h2><button class="sm" id="x">Fechar</button></div>
  <p class="sub">${done} de ${PLACES.length} lugares visitados · ${totalStars()} estrelas · 🪙 ${S.coins}</p>
  ${PLACES.map((p) => `<div class="row"><div>${p.emoji} <b>${esc(p.name)}</b><br><small>Aprenda: ${esc(p.topic)}</small></div><div class="st">${starsTxt(S.stars[p.id] || 0)}<br><button class="sm" data-go="${p.id}">Ir até lá</button></div></div>`).join('')}
  ${done === PLACES.length ? '<p class="exp">🏆 Parabéns! Você visitou todos os lugares da cidade e virou Mestre do Dinheiro!</p>' : ''}`;
  $('panel').classList.remove('hidden');
  $('x').onclick = closePanel;
  $('pbody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { teleport(b.dataset.go); closePanel(); }));
}
function openMenu() {
  $('pbody').innerHTML = `<div class="top-line"><h2>⚙️ Menu</h2><button class="sm" id="x">Fechar</button></div>
  <label>Faixa de idade</label><div class="seg" id="mb">${Object.keys(BANDS).map((k) => `<button data-b="${k}" class="${S.band === k ? 'on' : ''}">${BANDS[k]}</button>`).join('')}</div>
  <button class="big alt" id="chg">Trocar personagem / nome</button>
  <button class="big" id="cls" style="background:#16a34a;box-shadow:0 4px 0 #166534">🏫 Turma online</button>
  <button class="big alt" id="prof" style="background:#7c3aed;box-shadow:0 4px 0 #5b21b6">👩‍🏫 Painel do Professor (neste aparelho)</button>
  <button class="big" id="rst" style="background:#ef4444;box-shadow:0 4px 0 #991b1b">Apagar progresso</button>
  <p class="tiny">FINANCITY v2 · Modelos 3D Kenney (CC0)</p>`;
  $('panel').classList.remove('hidden');
  $('x').onclick = closePanel;
  $('pbody').querySelectorAll('#mb button').forEach((b) => (b.onclick = () => { S.band = b.dataset.b; save(); openMenu(); }));
  $('chg').onclick = () => { closePanel(); showStart(); };
  $('prof').onclick = () => TCH.open();
  $('cls').onclick = () => CLS.open();
  $('rst').onclick = () => { if ($('rst').dataset.s) { S = { name: S.name, band: S.band, avatar: S.avatar, stars: {}, coins: 0, project: null, reserve: 0, debt: 0, city: 0, taxPaid: 0, bag: {}, toReport: [], reported: 0 }; save(); hud(); closePanel(); } else { $('rst').dataset.s = 1; $('rst').textContent = 'Toque de novo para confirmar'; } };
}

// ---------- lugar: lição → quiz → atividade ----------
function openPlace(id) {
  const p = PLACES.find((q) => q.id === id), c = p[S.band];
  let qi = 0, correct = 0;
  const m = $('mbody');
  const shell = (inner) => { m.className = 'card wide band-' + S.band; m.innerHTML = `<div class="top-line"><h2>${p.emoji} ${esc(p.name)}</h2><button class="sm" id="cl">Sair</button></div><p class="sub">${esc(p.topic)}</p>${inner}`; $('cl').onclick = closeModal; };
  const lesson = () => {
    shell(`<p class="lesson">${esc(c.lesson)}</p><button class="sm" id="sp">🔊 Ouvir</button><button class="big alt" id="nx">Vamos às perguntas ▶</button>`);
    $('sp').onclick = () => speak(c.lesson); $('nx').onclick = () => { try { speechSynthesis.cancel(); } catch (e) {} quiz(); };
  };
  const quiz = () => {
    const [q, ok, wrong, why] = c.q[qi];
    const opts = shuffle([ok, ...wrong]);
    shell(`<p class="sub">Pergunta ${qi + 1} de ${c.q.length}</p><p class="lesson"><b>${esc(q)}</b></p><button class="sm" id="sp">🔊 Ouvir</button><div id="o">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="fb"></div>`);
    $('sp').onclick = () => speak(q + '. ' + opts.join('. ou '));
    let answered = false;
    $('o').querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
      if (answered) return; answered = true;
      const good = opts[+b.dataset.i] === ok;
      b.classList.add(good ? 'ok' : 'bad');
      if (!good) $('o').querySelectorAll('.opt').forEach((x) => { if (opts[+x.dataset.i] === ok) x.classList.add('ok'); });
      if (good) { correct++; ECO.gain(10); }
      $('fb').innerHTML = `<div class="exp">${good ? '✅ Muito bem! +9 🪙 (1 de imposto)' : '💡 Quase!'} ${esc(why)}</div><button class="big alt" id="nx">${qi + 1 < c.q.length ? 'Próxima ▶' : 'Continuar ▶'}</button>`;
      $('nx').onclick = () => { qi++; if (qi < c.q.length) quiz(); else if (p.activity) activity(); else finish(1); };
    }));
  };
  const finish = (extra) => {
    const stars = Math.min(3, correct + extra);
    if (stars > (S.stars[id] || 0)) S.stars[id] = stars; else if (!S.stars[id]) S.stars[id] = Math.max(1, stars);
    save(); hud();
    const all = PLACES.every((q) => S.stars[q.id] > 0);
    shell(`<h2>${starsTxt(stars)}</h2><p class="lesson">Você acertou ${correct} de ${c.q.length} perguntas${extra && p.activity ? ' e fez a atividade' : ''}!</p>${all ? '<div class="exp">🏆 Você visitou todos os lugares! Mestre do Dinheiro!</div>' : ''}<button class="big alt" id="rp">Jogar de novo</button><button class="big" id="ok">Voltar à cidade</button>`);
    $('rp').onclick = () => openPlace(id); $('ok').onclick = closeModal;
  };
  const reward = (n) => { ECO.gain(n); finish(1); };
  const activity = () => {
    if (p.activity === 'troco') actTroco(shell, reward, S.band);
    else if (p.activity === 'juros') actJuros(shell, reward, S.band);
    else if (p.activity === 'sonho') actSonho(shell, reward, S.band, hud, save, () => S);
    else if (p.activity === 'orcamento') actOrc(shell, reward, S.band);
    else if (DST.ACT[p.activity]) DST.ACT[p.activity](shell, reward, S.band);
  };
  $('modal').classList.remove('hidden');
  lesson();
  return { quiz, activity };
}

// ---------- atividades ----------
function actTroco(shell, done, band) {
  let round = 0, ok = 0;
  const go = () => {
    const price = band === 'a' ? 1 + Math.floor(Math.random() * 4) : band === 'b' ? 2 + Math.floor(Math.random() * 17) : Math.round((3 + Math.random() * 40) * 10) / 10;
    const pay = [5, 10, 20, 50, 100].find((v) => v > price);
    const right = Math.round((pay - price) * 100) / 100;
    const opts = shuffle([right, right + (band === 'c' ? 0.5 : 1), Math.max(0.5, right - (band === 'c' ? 1.5 : 2))]);
    shell(`<p class="sub">Atividade: seja o caixa! (${round + 1} de 3)</p><p class="lesson">O cliente compra um item de <b>${brl(price)}</b> e paga com <b>${brl(pay)}</b>. Quanto de troco?</p><div>${opts.map((o) => `<button class="opt" data-v="${o}">${brl(o)}</button>`).join('')}</div><div id="fb"></div>`);
    let a = false;
    document.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
      if (a) return; a = true; const good = Math.abs(+b.dataset.v - right) < 0.001; if (good) ok++;
      b.classList.add(good ? 'ok' : 'bad');
      $('fb').innerHTML = `<div class="exp">${good ? '✅ Certo!' : '💡 O troco é ' + brl(right)}  (${brl(pay)} − ${brl(price)})</div><button class="big alt" id="nx">${round < 2 ? 'Próximo ▶' : 'Terminar ▶'}</button>`;
      $('nx').onclick = () => { round++; if (round < 3) go(); else done(10 + ok * 5); };
    }));
  };
  go();
}
function actJuros(shell, done, band) {
  shell(`<p class="sub">Simulador: veja o dinheiro crescer</p>
  <div class="kv"><span>Capital inicial</span><b id="vc">R$ 1.000,00</b></div><input class="slider" id="c" type="range" min="100" max="5000" step="100" value="1000">
  <div class="kv"><span>Juros por mês</span><b id="vi">5%</b></div><input class="slider" id="i" type="range" min="1" max="15" step="1" value="5">
  <div class="kv"><span>Meses</span><b id="vt">12</b></div><input class="slider" id="t" type="range" min="1" max="36" step="1" value="12">
  <div class="bars"><div id="bs" style="background:#0ea5e9"></div><div id="bc" style="background:#8b5cf6"></div></div>
  <div class="kv"><span>Juros simples</span><b id="ms"></b></div><div class="kv"><span>Juros compostos</span><b id="mc"></b></div>
  <div class="exp" id="ex"></div><button class="big alt" id="ok" disabled>Entendi! ▶</button>`);
  let moved = 0;
  const upd = () => {
    const C = +$('c').value, i = $('i').value / 100, t = +$('t').value;
    const s = C * (1 + i * t), c = C * Math.pow(1 + i, t);
    $('vc').textContent = brl(C); $('vi').textContent = $('i').value + '%'; $('vt').textContent = t;
    $('ms').textContent = brl(s); $('mc').textContent = brl(c);
    const mx = Math.max(s, c); $('bs').style.height = (s / mx * 100) + '%'; $('bc').style.height = (c / mx * 100) + '%';
    $('bs').textContent = 'Simples'; $('bc').textContent = 'Composto';
    $('ex').textContent = `Os juros compostos rendem ${brl(c - s)} a mais que os simples. Quanto mais tempo, maior a diferença!`;
    if (++moved > 4) $('ok').disabled = false;
  };
  ['c', 'i', 't'].forEach((k) => ($(k).oninput = upd)); upd(); moved = 0;
  $('ok').onclick = () => done(15);
}
function actSonho(shell, done, band, hud, save, getS) {
  const S2 = getS();
  shell(`<p class="sub">Monte o plano do seu sonho</p>
  <label>Qual é o seu sonho?</label><input id="n" maxlength="24" placeholder="Ex.: bicicleta" value="${esc(S2.project ? S2.project.name : '')}">
  <div class="kv"><span>Quanto custa</span><b id="vp"></b></div><input class="slider" id="p" type="range" min="20" max="${band === 'c' ? 6000 : 1000}" step="10" value="${S2.project ? S2.project.price : 300}">
  <div class="kv"><span>Em quantos meses</span><b id="vm"></b></div><input class="slider" id="m" type="range" min="1" max="24" value="${S2.project ? S2.project.months : 10}">
  <div class="exp" id="r"></div><button class="big alt" id="ok">Salvar meu projeto ▶</button>`);
  const upd = () => { const pr = +$('p').value, m = +$('m').value; $('vp').textContent = brl(pr); $('vm').textContent = m; $('r').innerHTML = `Para conseguir, guarde <b>${brl(pr / m)}</b> por mês${band === 'a' ? ' 🐷' : ''}. ${band === 'c' ? `Isso dá cerca de ${brl(pr / m / 4.3)} por semana.` : ''}`; };
  ['p', 'm'].forEach((k) => ($(k).oninput = upd)); upd();
  $('ok').onclick = () => { const pr = +$('p').value, m = +$('m').value; S2.project = { name: ($('n').value.trim() || 'Meu sonho').slice(0, 24), price: pr, months: m, monthly: Math.round(pr / m * 100) / 100 }; save(); done(20); };
}
function actOrc(shell, done, band) {
  shell(`<p class="sub">Monte o orçamento do mês. Renda: <b>R$ 1.000,00</b></p>
  <div class="kv"><span>🏠 Necessidades</span><b id="a"></b></div><input class="slider" id="sa" type="range" min="0" max="100" value="60">
  <div class="kv"><span>🎮 Desejos</span><b id="b"></b></div><input class="slider" id="sb" type="range" min="0" max="100" value="30">
  <div class="kv"><span>🐷 Poupar</span><b id="c"></b></div>
  <div class="exp" id="r"></div><button class="big alt" id="ok" disabled>Confirmar ▶</button>`);
  const upd = () => {
    let a = +$('sa').value, b = +$('sb').value; if (a + b > 100) { b = 100 - a; $('sb').value = b; }
    const c = 100 - a - b;
    $('a').textContent = `${a}% · ${brl(a * 10)}`; $('b').textContent = `${b}% · ${brl(b * 10)}`; $('c').textContent = `${c}% · ${brl(c * 10)}`;
    const okc = c >= 20 && a <= 55;
    $('r').textContent = okc ? '✅ Ótimo! Você guarda 20% ou mais e mantém as necessidades sob controle.' : '💡 Tente a regra 50/30/20: 50% necessidades, 30% desejos e 20% para poupar.';
    $('ok').disabled = !okc;
  };
  ['sa', 'sb'].forEach((k) => ($(k).oninput = upd)); upd();
  $('ok').onclick = () => done(15);
}

// ---------- início ----------
function showStart() {
  $('start').classList.remove('hidden'); $('hud').classList.add('hidden');
  $('nm').value = S.name || '';
  const avs = $('avs'); avs.innerHTML = CHARS.map((c, i) => `<div class="av ${S.avatar === c ? 'on' : ''}" data-c="${c}" role="button" aria-label="Personagem ${c}" style="background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 50}%"></div>`).join('');
  avs.querySelectorAll('.av').forEach((im) => (im.onclick = () => { S.avatar = im.dataset.c; avs.querySelectorAll('.av').forEach((x) => x.classList.toggle('on', x === im)); }));
  document.querySelectorAll('#bands button').forEach((b) => { b.classList.toggle('on', b.dataset.b === S.band); b.onclick = () => { S.band = b.dataset.b; document.querySelectorAll('#bands button').forEach((x) => x.classList.toggle('on', x === b)); }; });
}
$('go').onclick = async () => {
  S.name = $('nm').value.trim().slice(0, 14); save();
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden'); hud();
  const oldPos = player ? player.obj.position.clone() : null;
  await spawnPlayer(); if (oldPos) player.obj.position.copy(oldPos); else { player.obj.position.set(DST.START_X[S.band] || 0, 0, 8); snapCam = true; }
};

// ---------- boot ----------
(async function boot() {
  totalN = 75;
  try {
    await buildWorld();
    await spawnPlayer();
    ECO.init({ S: () => S, save, hud, scene, colliders, inst, speak, modalOpen, panelOpen, closePanel, lookAt: (x, z) => { if (player) { player.obj.position.set(x + 4, 0, z + 10); snapCam = true; } } });
    TCH.init({ S: () => S, save, closePanel, toast: ECO.toast, speak });
    CLS.init({ S: () => S, save, hud, closePanel, reloadAvatar: () => AV.apply(player) });
    AV.init({ S: () => S, save, hud, closePanel, toast: ECO.toast, taxOn: ECO.taxOn, player: () => player }); AV.apply(player);
    await DST.init({ S: () => S, scene, colliders, inst, doors, markers, labelSprite });
    await SCM.init({ S: () => S, save, hud, scene, colliders, inst, speak, loadChar, npcMix, doors, SPOTS, gain: ECO.gain, toast: ECO.toast });
    await CON.init({ S: () => S, save, hud, scene, colliders, inst, doors, SPOTS });
    await VID.init({ S: () => S, save, hud, scene, colliders, inst, doors, SPOTS });
    await MUS.init({ S: () => S, save, hud, scene, colliders, inst, doors, SPOTS });
    await JAR.init({ S: () => S, save, hud, scene, colliders, inst, doors, SPOTS });
    $('loading').classList.add('hidden');
    requestAnimationFrame(step);
    if (Q.get('auto')) {
      $('hud').classList.remove('hidden'); hud();
      if (Q.get('band')) S.band = Q.get('band');
      if (Q.get('at')) { teleport(Q.get('at')); const p = doors[Q.get('at')]; player.obj.position.set(p.x, 0, p.z); }
      if (Q.get('open')) { const o = openPlace(Q.get('open')); const s = Q.get('step'); if (s === 'quiz') o.quiz(); if (s === 'act') o.activity(); }
    } else showStart();
  } catch (e) { $('loadmsg').textContent = 'Erro ao carregar: ' + e.message; console.error(e); }
})();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.__g = { getPlayer: () => player, THREE, scene, teleport, doors, eco: ECO._dbg, scm: SCM._dbg, ECO, S: () => S };
