import { W, H, MAXL, SPF, INTERP, $, rr, rand, dist, rng, KINDS, EK, COL, PHR, view, S, G, net, sfx, boomSnd, sfxReset } from './core.js';
import { NAMES, STORY } from './story.js';
import { cv, initGfx, makeBG, render, spark, boom, floatText, say, fxUpdate, hitFlash, touches } from './gfx.js';
import { drawMenu } from './menu.js';
import * as N from './net.js';

initGfx();
function resize() {
  const d = Math.min(window.devicePixelRatio || 1, 2); view.DPR = d; cv.width = innerWidth * d; cv.height = innerHeight * d;
  view.sc = Math.min(cv.width / W, cv.height / H); view.ox = (cv.width - W * view.sc) / 2; view.oy = (cv.height - H * view.sc) / 2;
}
addEventListener('resize', resize); resize();
document.addEventListener('contextmenu', e => e.preventDefault());

const lv = () => G.train ? 1 + G.wave * .35 : G.level;
const hs = () => 1 + .16 * (lv() - 1) + G.room * .04;
const ds = () => 1 + .07 * (lv() - 1);
const maxAlive = () => Math.min(16, 5 + (lv() * .6 | 0));
const maxUnlocked = () => +(localStorage.getItem('hv7max') || 1);
const isHost = () => net.role !== 'guest';
const vib = n => { if (S.vib && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { } };
const rateOf = p => p.suit ? .1 : p.wl ? .14 : .17;
const dmgOf = p => p.suit ? 20 : p.wl ? 17 : 11;
function mkPlayer(i) { return { id: i, x: 0, y: 0, a: -1.57, hp: 100, mhp: 100, suit: false, wl: 0, down: false, rev: 0, cd: 0, f: false, inv: 0, tok: 0, h: [], name: i ? 'БРАВО' : 'АЛЬФА', fl: 0, rc: 0, fT: 0 }; }

/* ---------- UI ---------- */
const show = id => $(id).style.display = 'flex', hide = id => $(id).style.display = 'none';
const OVL = ['menu', 'lobby', 'story', 'craft', 'info', 'settings', 'pause'];
const hideAll = () => OVL.forEach(hide);
const setSt = t => $('st').textContent = t;
function hudBtns(on) { $('exitBtn').style.display = on ? 'block' : 'none'; $('chatBtn').style.display = on && net.role !== 'solo' ? 'block' : 'none'; if (!on) { $('craftBtn').style.display = 'none'; $('chatPanel').style.display = 'none'; } }
function info(t, x) { hideAll(); $('iTitle').textContent = t; $('iText').textContent = x || ''; show('info'); G.mode = 'menu'; hudBtns(false); }
function toMenu() { stopRetry(); N.leave(); G.mode = 'menu'; G.train = false; G.paused = false; hideAll(); show('menu'); setSt(''); hudBtns(false); }
$('bHost').onclick = () => { sfx(600, .08, 'sine'); startHosting(); };
$('bJoin').onclick = () => { const c = $('code').value.trim(); if (!/^\d{5}$/.test(c)) { setSt('Введите 5 цифр'); return; } sfx(600, .08, 'sine'); setSt('Подключаемся…'); N.joinRoom(c); };
$('bTrain').onclick = startTrain;
$('bBack').onclick = toMenu; $('bInfo').onclick = toMenu; $('exitBtn').onclick = toMenu; $('bPauseExit').onclick = toMenu;
$('lvPrev').onclick = () => { G.startLvl = Math.max(1, G.startLvl - 1); $('lvTxt').textContent = 'Уровень ' + G.startLvl; };
$('lvNext').onclick = () => { G.startLvl = Math.min(maxUnlocked(), G.startLvl + 1); $('lvTxt').textContent = 'Уровень ' + G.startLvl; };
$('bStart').onclick = startMission; $('bStory').onclick = storyReady;
$('craftBtn').onclick = () => show('craft'); $('cClose').onclick = () => hide('craft');
$('cBot').onclick = () => doCraft('bot'); $('cRep').onclick = () => doCraft('rep'); $('cGun').onclick = () => doCraft('gun'); $('cSuit').onclick = () => doCraft('suit');
$('bShare').onclick = () => { const t = `Заходи в «Улей-7»! Код комнаты: ${net.code}`; if (navigator.share) navigator.share({ text: t }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(net.code).then(() => $('lobTxt').textContent = 'Код скопирован!'); };
function doCraft(w) { if (net.role === 'guest') N.send({ t: 'craft', w }); else craft(0, w); }
// настройки
$('bSet').onclick = () => { selSeg(); show('settings'); }; $('bSetClose').onclick = () => hide('settings');
function selSeg() { for (const b of $('segSnd').children) b.classList.toggle('sel', (b.dataset.v === '1') === S.sound); for (const b of $('segQ').children) b.classList.toggle('sel', +b.dataset.v === S.q); }
for (const b of $('segSnd').children) b.onclick = () => { S.sound = b.dataset.v === '1'; localStorage.setItem('hv7s', S.sound ? 1 : 0); selSeg(); sfx(700, .08, 'sine'); };
for (const b of $('segQ').children) b.onclick = () => { S.q = +b.dataset.v; localStorage.setItem('hv7q', S.q); selSeg(); };
// быстрый чат
PHR.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.className = 'g'; b.onclick = () => { $('chatPanel').style.display = 'none'; sayLocal(i); }; $('chatPanel').appendChild(b); });
$('chatBtn').onclick = () => { const p = $('chatPanel'); p.style.display = p.style.display === 'flex' ? 'none' : 'flex'; };
function sayLocal(i) {
  const p = G.players[G.me]; if (!p) return; say(p, PHR[i]); sfx(800, .06, 'sine');
  if (net.role === 'guest') N.send({ t: 'chat', i }); else N.send({ t: 'say', p: 0, i });
}

/* ---------- СЕТЬ: события ---------- */
let retryT = 0;
function stopRetry() { clearInterval(retryT); retryT = 0; }
N.cb.hosted = code => { $('code2').textContent = code; $('lobTxt').textContent = 'Скажи код другу. Ждём напарника…'; };
N.cb.error = (m, guest) => { if (guest && G.paused) return; if (guest && G.mode === 'menu' && $('menu').style.display === 'flex') setSt(m); else info('Ошибка сети', m + ' — проверьте интернет'); };
function startHosting() {
  N.leave(); net.role = 'host'; hideAll(); show('lobby'); $('code2').textContent = '-----'; $('lobTxt').textContent = 'Создаём комнату…';
  $('hostCtl').style.display = 'none'; $('bStart').style.display = 'none'; $('sl1').classList.remove('on'); $('sl1t').textContent = 'БРАВО — ждём…'; N.hostRoom();
}
N.cb.open = () => {
  if (net.role === 'host') {
    $('sl1').classList.add('on'); $('sl1t').textContent = 'БРАВО (подключён)';
    if (G.players.length === 2 && (G.mode === 'play' || G.mode === 'story')) { // возврат напарника
      if (G.mode === 'play') N.send({ t: 'room', l: G.level, r: G.room, s: G.seed, rs: 1 }); else { G.rdyG = false; N.send({ t: 'story', l: G.level, n: 0 }); sendRdy(); }
      G.paused = false; hide('pause'); return;
    }
    G.startLvl = Math.min(G.startLvl, maxUnlocked()); $('lvTxt').textContent = 'Уровень ' + G.startLvl;
    $('lobTxt').textContent = 'Напарник подключён! Выбери уровень и начинай.'; $('hostCtl').style.display = 'flex'; $('bStart').style.display = '';
  } else {
    stopRetry();
    if (G.players.length === 2 && (G.mode === 'play' || G.mode === 'story')) { $('pTitle').textContent = 'Соединение восстановлено'; $('pText').textContent = 'Синхронизация…'; return; }
    hideAll(); show('lobby'); $('code2').textContent = '✔'; $('sl1').classList.add('on'); $('sl1t').textContent = 'БРАВО (ты)'; $('lobTxt').textContent = 'Подключено! Ждём, пока хост начнёт миссию…'; $('hostCtl').style.display = 'none'; $('bStart').style.display = 'none';
  }
};
N.cb.close = () => {
  if (G.mode === 'play' || G.mode === 'story') {
    G.paused = true; show('pause');
    if (net.role === 'host') { $('pTitle').textContent = 'Напарник потерял связь'; $('pText').textContent = `Игра на паузе. Ждём возвращения… Код комнаты: ${net.code}`; $('sl1').classList.remove('on'); }
    else {
      $('pTitle').textContent = 'Связь потеряна'; $('pText').textContent = 'Переподключаемся к хосту…'; let n = 0; stopRetry();
      retryT = setInterval(() => { n++; N.retry(); $('pText').textContent = `Переподключаемся к хосту… попытка ${n}`; if (n > 30) { stopRetry(); info('Связь потеряна', 'Не удалось вернуться в игру.'); } }, 2000);
    }
  } else if (net.role === 'host') { $('lobTxt').textContent = 'Напарник вышел. Ждём…'; $('bStart').style.display = 'none'; $('hostCtl').style.display = 'none'; $('sl1').classList.remove('on'); $('sl1t').textContent = 'БРАВО — ждём…'; }
  else if ($('menu').style.display !== 'flex') info('Связь потеряна', 'Хост отключился.');
};
N.cb.data = m => {
  if (net.role === 'host') {
    const p = G.players[1];
    if (m.t === 'in') {
      if (!p || G.mode !== 'play') return; const d = performance.now() - m.ts; if (net.offH === null || d < net.offH) net.offH = d; else net.offH += (d - net.offH) * .02;
      if (!p.down) { p.h.push([m.ts, m.x, m.y, m.a]); if (p.h.length > 8) p.h.shift(); } p.a = m.a; p.f = !!m.f && !p.down;
    } else if (m.t === 'fire') {
      if (!p || p.down || G.mode !== 'play' || G.paused) return; const r = rateOf(p);
      if (p.tok >= r * .6) { p.tok -= r; let x = m.x, y = m.y; if (Math.hypot(x - p.x, y - p.y) > 110) { x = p.x; y = p.y; } const adv = Math.min(.12, net.ping / 2000); shoot(p, x, y, m.a, false, adv); }
    } else if (m.t === 'craft') craft(1, m.w);
    else if (m.t === 'rdy') { G.rdyG = true; sendRdy(); checkGo(); }
    else if (m.t === 'chat') { if (p) say(p, PHR[m.i]); sfx(800, .06, 'sine'); }
  } else {
    if (m.t === 's') applySnap(m);
    else if (m.t === 'story') { stopRetry(); G.paused = false; if (m.n) newMission(); G.level = m.l; G.mode = 'story'; showStory(m.l); }
    else if (m.t === 'rdy') { setRdy(m.h, m.g); }
    else if (m.t === 'room') { stopRetry(); G.paused = false; G.train = false; if (!G.players.length) newMission(); startRoom(m.l, m.r, m.s, m.f, m.rs); }
    else if (m.t === 'say') { const p = G.players[m.p]; if (p) say(p, PHR[m.i]); sfx(800, .06, 'sine'); }
    else if (m.t === 'end') info(m.v ? 'ПОБЕДА!' : 'Миссия окончена', m.v ? 'Вы остановили реактор. «Улей-7» замолчал. АЛЬФА и БРАВО — герои!' : '');
  }
};

/* ---------- СТАРТ ---------- */
function newMission() { G.players = [mkPlayer(0), mkPlayer(1)]; G.me = net.role === 'guest' ? 1 : 0; G.scrap = 0; G.cores = 0; G.helpers = []; G.enemies = []; G.bullets = []; G.drops = []; G.train = false; }
function startTrain() {
  sfx(600, .08, 'sine'); stopRetry(); N.leave(); G.paused = false; G.train = true; G.me = 0; G.players = [mkPlayer(0)]; G.scrap = 0; G.cores = 0; G.helpers = []; G.wave = 0; G.hint = 8;
  startRoom(1, 0, rand() * 1e9 | 0);
}
function startMission() { newMission(); beginLevel(G.startLvl, true); }
function beginLevel(l, nw) { G.level = l; G.mode = 'story'; G.rdyH = false; G.rdyG = false; N.send({ t: 'story', l, n: nw ? 1 : 0 }); showStory(l); }
function setRdy(h, g) { $('rd0').classList.toggle('on', !!h); $('rd1').classList.toggle('on', !!g); }
function sendRdy() { setRdy(G.rdyH, G.rdyG); N.send({ t: 'rdy', h: G.rdyH, g: G.rdyG }); }
function showStory(l) {
  hideAll(); hudBtns(false); $('sTitle').textContent = 'Уровень ' + l + ': ' + NAMES[(l - 1) % NAMES.length]; $('sText').textContent = STORY[(l - 1) % STORY.length];
  $('bStory').textContent = 'В БОЙ'; $('bStory').disabled = false; setRdy(false, false); show('story');
}
function storyReady() { $('bStory').disabled = true; $('bStory').textContent = 'Ждём напарника…'; if (net.role === 'host') { G.rdyH = true; sendRdy(); checkGo(); } else N.send({ t: 'rdy' }); }
function checkGo() { if (G.mode === 'story' && G.rdyH && G.rdyG) { const s = rand() * 1e9 | 0; N.send({ t: 'room', l: G.level, r: 0, s }); startRoom(G.level, 0, s); } }

/* ---------- КОМНАТА ---------- */
function startRoom(level, room, seed, fail, resume) {
  hideAll(); G.level = level; G.room = room; G.seed = seed; G.rooms = Math.min(3 + (level >> 2), 6);
  const last = room === G.rooms - 1;
  G.rtype = G.train ? 'train' : (last ? (level % 5 === 0 ? 'boss' : 'final') : (room % 2 ? 'term' : 'fight'));
  G.terms = (G.rtype === 'term' || G.rtype === 'final') ? [{ x: 210, y: 340 }, { x: 1070, y: 340 }] : [];
  G.tprog = 0; G.tdone = false; G.door = false; G.occ = [-1, -1]; G.enemies = []; G.bullets = []; G.drops = []; G.parts = []; G.txt = []; G.ev = []; G.nb = []; G.rb = [];
  G.failT = 0; G.spT = 1; G.queue = 0; G.mode = 'play'; G.wT = 1.5; G.msg = null; G.lid = 0; G.shake = 0; G.hurtT = 0; G.paused = false;
  genRoom();
  const sp = [[560, 620], [720, 620]];
  G.players.forEach((p, i) => {
    p.h = []; p.f = false; p.tok = 0;
    if (resume) { p.fl = 0; return; }
    p.x = sp[i][0]; p.y = sp[i][1]; p.down = false; p.rev = 0; p.inv = 1;
    p.hp = fail ? p.mhp : Math.min(p.mhp, p.hp + p.mhp * .25); if (p.hp <= 0) p.hp = p.mhp;
  });
  if (resume) G.snapPos = true;
  if (!isHost()) { G.helpers = []; } else if (!resume) {
    G.helpers.forEach(h => { const o = G.players[h.o]; h.x = o.x + rand() * 60 - 30; h.y = o.y + 30; h.h = []; });
    if (G.rtype === 'boss') spawnEnemy('boss', 640, 190, 1.5);
    else if (G.rtype !== 'train') G.queue = Math.min(45, Math.round((3 + lv() * 1.3 + room * 1.6) * (G.rtype === 'final' ? 1.4 : 1)));
    emit('m', 0, 0, G.rtype === 'term' ? 'Комната терминалов: держите ОБА терминала вместе!' : G.rtype === 'boss' ? 'СТРАЖ-БОСС!' : G.rtype === 'final' ? 'Последняя комната уровня!' : fail ? 'Повторяем попытку…' : G.rtype === 'train' ? 'ТРЕНИРОВКА. Миссия — только вдвоём' : 'Уничтожьте роботов');
  }
  hudBtns(true); if (!G.hint) G.hint = room === 0 && level === 1 ? 8 : 0;
}
function genRoom() {
  const R = rng(G.seed); G.obst = [];
  const n = 2 + Math.floor(R() * 3) + Math.min(G.level >> 2, 2);
  for (let i = 0; i < n; i++) { const w = 70 + R() * 110, h = 50 + R() * 90, x = 300 + R() * (W - 600 - w), y = 170 + R() * (H - 400 - h); G.obst.push({ x, y, w, h }); if (R() < .7) G.obst.push({ x: W - x - w, y, w, h }); }
  makeBG();
}
function collide(o, r, pl) {
  const top = (pl && G.door && Math.abs(o.x - W / 2) < 80) ? -30 : 40 + r;
  o.x = Math.max(40 + r, Math.min(W - 40 - r, o.x)); o.y = Math.max(top, Math.min(H - 40 - r, o.y));
  for (const b of G.obst) {
    const px = Math.max(b.x, Math.min(o.x, b.x + b.w)), py = Math.max(b.y, Math.min(o.y, b.y + b.h)); let dx = o.x - px, dy = o.y - py, d = dx * dx + dy * dy;
    if (d < r * r) { if (d === 0) o.y = b.y - r; else { d = Math.sqrt(d); o.x = px + dx / d * r; o.y = py + dy / d * r; } }
  }
}

/* ---------- ВВОД ---------- */
const keys = {}, mouse = { x: 0, y: 0, down: false }; let autoUntil = 0;
const wx = t => (t.clientX * view.DPR - view.ox) / view.sc, wy = t => (t.clientY * view.DPR - view.oy) / view.sc;
cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) touches[t.identifier] = { side: t.clientX < innerWidth / 2 ? 'L' : 'R', sx: t.clientX, sy: t.clientY, x: t.clientX, y: t.clientY, t0: performance.now(), mv: 0 }; }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const o = touches[t.identifier]; if (o) { o.x = t.clientX; o.y = t.clientY; o.mv = Math.max(o.mv, Math.hypot(o.x - o.sx, o.y - o.sy)); } } }, { passive: false });
const tend = e => { e.preventDefault(); for (const t of e.changedTouches) { const o = touches[t.identifier]; if (o && o.side === 'R' && performance.now() - o.t0 < 250 && o.mv < 22) autoUntil = performance.now() + 450; delete touches[t.identifier]; } };
cv.addEventListener('touchend', tend, { passive: false }); cv.addEventListener('touchcancel', tend, { passive: false });
addEventListener('keydown', e => keys[e.key.toLowerCase()] = 1); addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0);
cv.addEventListener('mousemove', e => { mouse.x = wx(e); mouse.y = wy(e); });
cv.addEventListener('mousedown', e => { mouse.x = wx(e); mouse.y = wy(e); mouse.down = true; }); addEventListener('mouseup', () => mouse.down = false);
function nearest(p) { let b = null, bd = 1e9; for (const e of G.enemies) { if (e.sp) continue; const d = dist(p, e); if (d < bd) { bd = d; b = e; } } return b; }
function readInput(p) {
  let mx = 0, my = 0, f = false, a = null; const now = performance.now(), TV = Object.values(touches);
  const L = TV.find(t => t.side === 'L'), R = TV.find(t => t.side === 'R');
  if (L) { const dx = L.x - L.sx, dy = L.y - L.sy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(d, 70) / 70; mx = dx / d * k; my = dy / d * k; } }
  else { mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); my = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } }
  let auto = now < autoUntil;
  if (R) { const dx = R.x - R.sx, dy = R.y - R.sy, d = Math.hypot(dx, dy); if (d > 22) { a = Math.atan2(dy, dx); f = true; } else if (now - R.t0 > 250) auto = true; }
  if (mouse.down) { a = Math.atan2(mouse.y - p.y, mouse.x - p.x); f = true; }
  if (auto && !f) { const n = nearest(p); f = true; a = n ? Math.atan2(n.y - p.y, n.x - p.x) : p.a; }
  return { mx, my, a, f };
}
function updMe(dt) {
  const p = G.players[G.me]; if (!p) return; p.cd -= dt;
  if (p.down) { p.f = false; return; }
  const I = readInput(p), sp = p.suit ? 300 : 230;
  p.x += I.mx * sp * dt; p.y += I.my * sp * dt; collide(p, 16, true); if (I.a !== null) p.a = I.a; p.f = I.f;
  if (net.role === 'guest' && p.f && p.cd <= 0) { p.cd = rateOf(p); shoot(p, p.x, p.y, p.a, true); N.send({ t: 'fire', x: rr(p.x * 10) / 10, y: rr(p.y * 10) / 10, a: +p.a.toFixed(3) }); }
}

/* ---------- СИМУЛЯЦИЯ ---------- */
function emit(c, x, y, n) { handleEv(c, x, y, n); if (net.role === 'host') G.ev.push([c, rr(x), rr(y), n === undefined ? 0 : n]); }
function handleEv(c, x, y, n) {
  if (c === 'h') { spark(x, y, 4, '#ffe36b'); if (n) floatText(x, y - 10, n, '#ffe9a0'); hitFlash(x, y); sfx(220, .04, 'square', .02); }
  else if (c === 'x') { boom(x, y, n || 1); boomSnd(.1 + (n || 1) * .03); }
  else if (c === 'p') { spark(x, y, 5, '#7df', 120); sfx(900, .05, 'sine', .03, 1400); }
  else if (c === 'u') { spark(x, y, 8, '#f33'); sfx(140, .12, 'sawtooth', .05, 70); if (n === G.me) { G.hurtT = .45; vib(35); } }
  else if (c === 'd') sfx(420, .35, 'sine', .06, 880);
  else if (c === 'k') { spark(x, y, 26, '#5df', 260); sfx(500, .3, 'triangle', .06, 1200); }
  else if (c === 'm') G.msg = { t: n, l: 3.5 };
}
function addBullet(b, local) { G.bullets.push(b); if (net.role === 'host' && !local && !(b.pl && b.w === 1)) G.nb.push([b.id, rr(b.x), rr(b.y), rr(b.vx), rr(b.vy), b.o, b.s]); }
function delBullet(b) { const i = G.bullets.indexOf(b); if (i >= 0) G.bullets.splice(i, 1); if (net.role === 'host' && b.id > 0 && !(b.pl && b.w === 1)) G.rb.push(b.id); }
function shoot(p, x, y, a, local, adv = 0) {
  const n = p.suit ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const aa = a + (n > 1 ? (i ? .05 : -.05) : 0) + (rand() - .5) * .04, vx = Math.cos(aa) * 850, vy = Math.sin(aa) * 850;
    addBullet({ id: local ? -(++G.lid) : G.nid++, x: x + Math.cos(aa) * 40 + vx * adv, y: y + Math.sin(aa) * 40 + vy * adv, vx, vy, o: 0, d: dmgOf(p), l: .9 - adv, r: 5, s: p.suit ? 4 : p.wl ? 6 : p.id, w: p.id, pl: 1 }, local);
  }
  p.fl = .06; p.rc = 1; sfx(p.suit ? 520 : p.wl ? 300 : 380, .05, p.wl ? 'sawtooth' : 'square', .022, p.suit ? 260 : 190);
}
function spawnEnemy(k, x, y, sp = .9) { const E = EK[k]; let hp = E.hp * hs(); if (k === 'boss') hp = 1400 * (1 + .3 * (G.level / 5 - 1)); G.enemies.push({ id: G.nid++, k, x, y, hp, mhp: hp, a: 1.57, sp, cd: 1 + rand(), mc: 0, sc: 3, hf: 0 }); }
function pickKind() { const l = lv(), r = rand(); if (l >= 4 && r < .1) return 'tank'; if (l >= 2 && r < .35) return 'gun'; return r < .72 ? 'spider' : 'mini'; }
function ebul(x, y, a, s, d, st) { addBullet({ id: G.nid++, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, o: 1, d, l: 3, r: st === 3 ? 7 : 5, s: st, w: -1 }); }
function hurt(p, d) { if (p.inv > 0 || p.down) return; p.hp -= d * (p.suit ? .6 : 1); p.inv = .12; emit('u', p.x, p.y, p.id); if (p.hp <= 0) { p.hp = 0; p.down = true; p.rev = 0; p.f = false; emit('m', 0, 0, p.name + ' ранен! Подбегите и помогите!'); } }
function kill(e) {
  G.enemies.splice(G.enemies.indexOf(e), 1); emit('x', e.x, e.y, e.k === 'boss' ? 5 : e.k === 'tank' ? 2 : 1);
  const sv = { spider: 3, mini: 1, gun: 5, tank: 12, boss: 40 }[e.k], cc = { spider: .03, mini: 0, gun: .07, tank: .4, boss: 5 }[e.k], parts = e.k === 'boss' ? 8 : 1;
  for (let i = 0; i < parts; i++) G.drops.push({ id: G.nid++, x: e.x + (rand() - .5) * 40 * parts / 2, y: e.y + (rand() - .5) * 40 * parts / 2, k: 's', v: Math.ceil(sv / parts) });
  if (cc >= 1) for (let i = 0; i < cc; i++) G.drops.push({ id: G.nid++, x: e.x + (rand() - .5) * 80, y: e.y + (rand() - .5) * 80, k: 'c', v: 1 }); else if (rand() < cc) G.drops.push({ id: G.nid++, x: e.x, y: e.y, k: 'c', v: 1 });
  if (rand() < .07) G.drops.push({ id: G.nid++, x: e.x + 10, y: e.y, k: 'm', v: 35 });
}
function craft(pid, w) {
  const p = G.players[pid]; if (!p || p.down || dist(p, G.mach) > 160) return;
  const need = (s, c) => { if (G.scrap < s || G.cores < c) { emit('m', 0, 0, `Нужно ${s} ⚙` + (c ? ` и ${c} ◆` : '')); return false; } G.scrap -= s; G.cores -= c; return true; };
  if (w === 'bot') { if (G.helpers.filter(h => h.o === pid).length >= 3) return emit('m', 0, 0, 'Максимум 3 робота у игрока'); if (!need(25, 0)) return; G.helpers.push({ id: G.nid++, x: p.x + 30, y: p.y + 30, hp: 70, mhp: 70, o: pid, cd: 0, a: 0, h: [] }); emit('k', G.mach.x, G.mach.y); emit('m', 0, 0, 'Робот-помощник готов!'); }
  else if (w === 'rep') { if (!need(15, 0)) return; p.hp = p.mhp; emit('k', p.x, p.y); }
  else if (w === 'gun') { if (p.wl) return emit('m', 0, 0, 'Плазма уже есть'); if (!need(60, 3)) return; p.wl = 1; emit('k', p.x, p.y); emit('m', 0, 0, p.name + ': плазменная винтовка!'); }
  else if (w === 'suit') { if (p.suit) return emit('m', 0, 0, 'Костюм уже надет'); if (!need(120, 8)) return; p.suit = true; p.mhp = 220; p.hp = 220; emit('k', p.x, p.y); emit('m', 0, 0, p.name + ' надел костюм Железного!'); }
}
/* интерполяция по истории */
function pushH(o, ts, x, y, a) { (o.h = o.h || []).push([ts, x, y, a]); if (o.h.length > 8) o.h.shift(); }
function lerpA(a, b, k) { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * k; }
function sampleH(o, rt) {
  const h = o.h; if (!h || !h.length) return; let i = h.length - 1;
  if (rt >= h[i][0]) { o.x = h[i][1]; o.y = h[i][2]; o.a = h[i][3]; return; }
  while (i > 0 && h[i - 1][0] > rt) i--;
  if (i === 0) { o.x = h[0][1]; o.y = h[0][2]; o.a = h[0][3]; return; }
  const A = h[i - 1], B = h[i], k = (rt - A[0]) / (B[0] - A[0] || 1); o.x = A[1] + (B[1] - A[1]) * k; o.y = A[2] + (B[2] - A[2]) * k; o.a = lerpA(A[3], B[3], k);
}
function hostSim(dt) {
  const P = G.players;
  if (net.role === 'host' && P[1] && net.offH !== null && !P[1].down) sampleH(P[1], performance.now() - net.offH - 70);
  P.forEach((p, i) => {
    p.inv -= dt; p.cd -= dt; p.tok = Math.min(.5, p.tok + dt);
    if (p.down) {
      const m = P.find(q => q !== p && !q.down && dist(p, q) < 80);
      if (m) { p.rev += dt; if (p.rev >= 2.5) { p.down = false; p.hp = p.mhp * .5; p.rev = 0; p.inv = 1; emit('m', 0, 0, p.name + ' поднят!'); } } else p.rev = Math.max(0, p.rev - dt);
    } else if (i === 0 && p.f && p.cd <= 0) { p.cd = rateOf(p); shoot(p, p.x, p.y, p.a, false); }
  });
  if (G.rtype === 'train' && G.queue === 0 && G.enemies.length === 0) { G.wT -= dt; if (G.wT <= 0) { G.wave++; G.queue = Math.min(3 + G.wave * 2, 30); G.wT = 2.5; emit('m', 0, 0, 'Волна ' + G.wave); } }
  G.spT -= dt;
  if (G.queue > 0 && G.spT <= 0 && G.enemies.length < maxAlive()) {
    G.spT = .45; let x, y, ok;
    for (let i = 0; i < 12; i++) { x = 80 + rand() * (W - 160); y = 90 + rand() * H * .5; ok = P.every(p => Math.hypot(p.x - x, p.y - y) > 260) && !G.obst.some(b => x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 20 && y < b.y + b.h + 20); if (ok) break; }
    spawnEnemy(pickKind(), x, y); G.queue--;
  }
  for (const e of G.enemies.slice()) updEnemy(e, dt);
  for (const h of G.helpers) {
    h.cd -= dt; const o = P[h.o];
    if (o) { const d = dist(h, o); if (d > 110) { const a = Math.atan2(o.y - h.y, o.x - h.x); h.x += Math.cos(a) * 230 * dt; h.y += Math.sin(a) * 230 * dt; } }
    let t = null, bd = 520; for (const e of G.enemies) { if (e.sp) continue; const d = dist(h, e); if (d < bd) { bd = d; t = e; } }
    if (t) { h.a = Math.atan2(t.y - h.y, t.x - h.x); if (h.cd <= 0) { h.cd = .4; addBullet({ id: G.nid++, x: h.x + Math.cos(h.a) * 18, y: h.y + Math.sin(h.a) * 18, vx: Math.cos(h.a) * 750, vy: Math.sin(h.a) * 750, o: 0, d: 8 + lv() * .6, l: .8, r: 4, s: 5, w: -2 }); } }
    collide(h, 12, false);
  }
  for (const b of G.bullets.slice()) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; let dead = b.l <= 0 || b.x < 30 || b.x > W - 30 || b.y > H - 30 || (b.y < 30 && !(G.door && Math.abs(b.x - W / 2) < 80));
    if (!dead) for (const o of G.obst) if (b.x > o.x - b.r && b.x < o.x + o.w + b.r && b.y > o.y - b.r && b.y < o.y + o.h + b.r) { dead = true; break; }
    if (!dead && b.o === 0) { for (const e of G.enemies) if (!e.sp && Math.hypot(e.x - b.x, e.y - b.y) < EK[e.k].r + b.r) { e.hp -= b.d; e.hf = .08; emit('h', b.x, b.y, Math.round(b.d)); dead = true; if (e.hp <= 0) kill(e); break; } }
    else if (!dead) {
      for (const p of P) if (!p.down && Math.hypot(p.x - b.x, p.y - b.y) < 16 + b.r) { hurt(p, b.d); dead = true; break; }
      if (!dead) for (const h of G.helpers) if (Math.hypot(h.x - b.x, h.y - b.y) < 12 + b.r) { h.hp -= b.d; dead = true; emit('h', b.x, b.y, 0); if (h.hp <= 0) { G.helpers.splice(G.helpers.indexOf(h), 1); emit('x', h.x, h.y, 1); } break; }
    }
    if (dead) delBullet(b);
  }
  for (const d of G.drops.slice()) {
    let best = null, bd = 150; for (const p of P) { if (p.down) continue; const k = dist(d, p); if (k < bd) { bd = k; best = p; } }
    if (best) { const a = Math.atan2(best.y - d.y, best.x - d.x); d.x += Math.cos(a) * 320 * dt; d.y += Math.sin(a) * 320 * dt; if (bd < 28) { if (d.k === 's') G.scrap += d.v; else if (d.k === 'c') G.cores += d.v; else best.hp = Math.min(best.mhp, best.hp + d.v); G.drops.splice(G.drops.indexOf(d), 1); emit('p', d.x, d.y); } }
  }
  if (G.terms.length && !G.tdone) {
    G.occ = G.terms.map(t => { for (const p of P) if (!p.down && Math.hypot(p.x - t.x, p.y - t.y) < 55) return p.id; return -1; });
    if (G.occ[0] >= 0 && G.occ[1] >= 0 && G.occ[0] !== G.occ[1]) G.tprog += dt / 3; else G.tprog = Math.max(0, G.tprog - dt / 5);
    if (G.tprog >= 1) { G.tdone = true; emit('m', 0, 0, 'Терминалы взломаны!'); emit('d', 0, 0); }
  }
  G.left = G.queue + G.enemies.length;
  if (!G.door && G.rtype !== 'train' && G.left === 0 && (!G.terms.length || G.tdone)) { G.door = true; emit('d', 0, 0); emit('m', 0, 0, 'Путь свободен — идите вверх ОБА!'); }
  if (G.door) { const al = P.filter(p => !p.down); if (al.length && al.every(p => p.y < 55)) advance(); }
  if (P.every(p => p.down)) {
    G.failT += dt;
    if (G.failT > 2.5) { const s = rand() * 1e9 | 0; if (G.train) { G.wave = 0; startRoom(1, 0, s, true); } else { N.send({ t: 'room', l: G.level, r: 0, s, f: 1 }); startRoom(G.level, 0, s, true); } }
  } else G.failT = 0;
}
function advance() {
  if (G.room >= G.rooms - 1) {
    const nl = G.level + 1; localStorage.setItem('hv7max', Math.max(maxUnlocked(), Math.min(nl, MAXL)));
    if (nl > MAXL) { N.send({ t: 'end', v: 1 }); info('ПОБЕДА!', 'Вы остановили реактор. «Улей-7» замолчал. АЛЬФА и БРАВО — герои!'); } else beginLevel(nl, false);
  } else { const s = rand() * 1e9 | 0; N.send({ t: 'room', l: G.level, r: G.room + 1, s }); startRoom(G.level, G.room + 1, s); }
}
function updEnemy(e, dt) {
  if (e.sp > 0) { e.sp -= dt; if (e.sp <= 0) e.sp = 0; return; }
  const E = EK[e.k]; let t = null, bd = 1e9;
  for (const p of G.players) { if (p.down) continue; const d = dist(e, p); if (d < bd) { bd = d; t = p; } }
  if (!t) return;
  const ang = Math.atan2(t.y - e.y, t.x - e.x); e.a = lerpA(e.a, ang, Math.min(1, dt * 10));
  let mv = 1; if (e.k === 'gun') mv = bd > 330 ? 1 : (bd < 220 ? -.8 : 0); else if (e.k === 'tank') mv = bd > 260 ? 1 : .2; else if (e.k === 'boss') mv = bd > 280 ? 1 : 0;
  const spd = E.sp * (1 + .03 * lv()) * (e.k === 'boss' && e.hp < e.mhp / 2 ? 1.5 : 1);
  e.x += Math.cos(ang) * spd * mv * dt; e.y += Math.sin(ang) * spd * mv * dt;
  for (const o of G.enemies) { if (o === e || o.sp) continue; const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), m = E.r + EK[o.k].r; if (d < m && d > .01) { const f = (m - d) * .4; e.x += dx / d * f; e.y += dy / d * f; } }
  collide(e, E.r, false); e.mc -= dt; e.cd -= dt;
  if (e.k !== 'gun' && bd < E.r + 20 && e.mc <= 0) { hurt(t, ({ mini: 4, spider: 8, tank: 16, boss: 25 })[e.k] * ds()); e.mc = .7; }
  if (e.k === 'gun' && e.cd <= 0 && bd < 560) { ebul(e.x + Math.cos(ang) * 26, e.y + Math.sin(ang) * 26, ang, 330, 8 * ds(), 2); e.cd = 1.3 + rand() * .4; }
  if (e.k === 'tank' && e.cd <= 0 && bd < 600) { for (const o of [-.25, 0, .25]) ebul(e.x + Math.cos(ang) * 40, e.y + Math.sin(ang) * 40, ang + o, 280, 9 * ds(), 3); e.cd = 2.2; }
  if (e.k === 'boss') {
    if (e.cd <= 0) { const n = e.hp < e.mhp / 2 ? 20 : 14, o = rand() * 6; for (let i = 0; i < n; i++) ebul(e.x, e.y, o + i / n * 6.283, 230, 9 * ds(), 3); e.cd = e.hp < e.mhp / 2 ? 1.6 : 2.3; sfx(120, .25, 'sawtooth', .05, 60); G.shake = Math.max(G.shake, 5); }
    e.sc -= dt; if (e.sc <= 0) { e.sc = 4.5; if (G.enemies.length < 18) for (let i = 0; i < 3; i++) spawnEnemy(rand() < .5 ? 'mini' : 'spider', e.x + (rand() - .5) * 160, e.y + 70 + rand() * 40, .6); }
  }
}

/* ---------- СНАПШОТЫ ---------- */
let netT = 0, snapN = 0;
function sendSnap() {
  const f = rr; snapN++;
  const m = {
    t: 's', ts: performance.now(),
    p: G.players.map(p => [f(p.x), f(p.y), +p.a.toFixed(2), Math.ceil(p.hp), p.mhp, p.suit ? 1 : 0, p.down ? 1 : 0, +p.rev.toFixed(1), p.f ? 1 : 0, p.wl]),
    e: G.enemies.map(e => [e.id, KINDS.indexOf(e.k), f(e.x), f(e.y), Math.ceil(e.hp), f(e.mhp), +e.a.toFixed(2), e.sp > 0 ? 1 : 0]),
    nb: G.nb, rb: G.rb, sc: G.scrap, co: G.cores, dr: G.door ? 1 : 0, tp: +G.tprog.toFixed(2), oc: G.occ, q: G.left, ev: G.ev
  };
  if (snapN % 2 === 0) { m.h = G.helpers.map(h => [h.id, f(h.x), f(h.y), Math.ceil(h.hp), h.mhp, h.o, +h.a.toFixed(2)]); m.d = G.drops.map(d => [d.id, f(d.x), f(d.y), d.k]); }
  N.send(m); G.nb = []; G.rb = []; G.ev = [];
}
function applySnap(m) {
  const now = performance.now(), d = now - m.ts; if (net.off === null || d < net.off) net.off = d; else net.off += (d - net.off) * .02;
  m.p.forEach((a, i) => {
    const p = G.players[i]; if (!p) return;
    if (i !== G.me) { pushH(p, m.ts, a[0], a[1], a[2]); p.fire = !!a[8]; }
    else if (G.snapPos || Math.hypot(p.x - a[0], p.y - a[1]) > 250) { p.x = a[0]; p.y = a[1]; G.snapPos = false; }
    p.hp = a[3]; p.mhp = a[4]; p.suit = !!a[5]; p.down = !!a[6]; p.rev = a[7]; p.wl = a[9];
  });
  const em = new Map(G.enemies.map(e => [e.id, e]));
  G.enemies = m.e.map(a => { let e = em.get(a[0]); if (!e) e = { id: a[0], x: a[2], y: a[3], h: [], hf: 0 }; e.k = KINDS[a[1]]; e.hp = a[4]; e.mhp = a[5]; e.sp = a[7]; pushH(e, m.ts, a[2], a[3], a[6]); return e; });
  if (m.rb.length) { const rs = new Set(m.rb); G.bullets = G.bullets.filter(b => !rs.has(b.id)); }
  const adv = Math.min(.12, net.ping / 2000);
  for (const a of m.nb) { const o = a[5]; G.bullets.push({ id: a[0], x: a[1] + a[3] * adv, y: a[2] + a[4] * adv, vx: a[3], vy: a[4], o, s: a[6], l: (o ? 3 : .9) - adv, r: 5, pl: 0 }); }
  if (m.h) { const hm = new Map(G.helpers.map(h => [h.id, h])); G.helpers = m.h.map(a => { let h = hm.get(a[0]); if (!h) h = { id: a[0], x: a[1], y: a[2], h: [] }; h.hp = a[3]; h.mhp = a[4]; h.o = a[5]; pushH(h, m.ts, a[1], a[2], a[6]); return h; }); }
  if (m.d) G.drops = m.d.map(a => ({ id: a[0], x: a[1], y: a[2], k: a[3] }));
  G.scrap = m.sc; G.cores = m.co; G.door = !!m.dr; G.tprog = m.tp; G.occ = m.oc; G.left = m.q;
  for (const v of m.ev) handleEv(v[0], v[1], v[2], v[3]);
}
function guestSim(dt) {
  const rt = performance.now() - (net.off || 0) - INTERP;
  G.players.forEach((p, i) => { if (i !== G.me) { sampleH(p, rt); p.fT -= dt; if (p.fire && !p.down && p.fT <= 0) { p.fT = rateOf(p); p.fl = .06; p.rc = 1; } } });
  for (const e of G.enemies) sampleH(e, rt); for (const h of G.helpers) sampleH(h, rt);
  for (const b of G.bullets.slice()) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; let dead = b.l <= 0 || b.x < 30 || b.x > W - 30 || b.y > H - 30 || (b.y < 30 && !(G.door && Math.abs(b.x - W / 2) < 80));
    if (!dead) for (const o of G.obst) if (b.x > o.x - b.r && b.x < o.x + o.w + b.r && b.y > o.y - b.r && b.y < o.y + o.h + b.r) { dead = true; break; }
    if (!dead && b.id < 0) for (const e of G.enemies) if (!e.sp && Math.hypot(e.x - b.x, e.y - b.y) < EK[e.k].r + b.r) { dead = true; spark(b.x, b.y, 3, '#ffe36b'); break; }
    if (dead) G.bullets.splice(G.bullets.indexOf(b), 1);
  }
}

/* ---------- ЦИКЛ ---------- */
let last = performance.now(), fpsT = 0;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; G.t += dt; sfxReset();
  G.fps = G.fps * .95 + (1 / Math.max(dt, .001)) * .05; fpsT += dt; if (fpsT > 6) { fpsT = 0; if (G.fps < 38 && S.q > 0 && G.mode === 'play') S.q--; }
  if (G.mode === 'play') { if (!G.paused) update(dt); render(dt); } else { drawMenu(dt, cv.width, cv.height, view); }
  requestAnimationFrame(loop);
}
function update(dt) {
  updMe(dt); netT += dt;
  if (net.role !== 'guest') { hostSim(dt); if (net.role === 'host' && netT >= SPF) { netT = 0; sendSnap(); } }
  else { guestSim(dt); if (netT >= SPF) { netT = 0; const p = G.players[G.me]; N.send({ t: 'in', ts: performance.now(), x: rr(p.x * 10) / 10, y: rr(p.y * 10) / 10, a: +p.a.toFixed(2), f: p.f ? 1 : 0 }); } }
  fxUpdate(dt);
  if (G.msg) { G.msg.l -= dt; if (G.msg.l <= 0) G.msg = null; } if (G.hint > 0) G.hint -= dt;
  const me = G.players[G.me], open = $('craft').style.display === 'flex';
  $('craftBtn').style.display = (me && !me.down && dist(me, G.mach) < 130 && !open) ? 'block' : 'none';
  if (open) { $('cRes').textContent = `⚙ материал: ${G.scrap}   ◆ ядра: ${G.cores}`; if (me && dist(me, G.mach) > 170) hide('craft'); }
}
requestAnimationFrame(loop);
