import { W, H, COL, EK, G, S, net, view, rng, rand, $ } from './core.js';

export const cv = $('cv'), cx = cv.getContext('2d');
const T = {};
const TAU = 6.2832;
function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); return c; }
function rg(g, x, y, r0, r1, st) { const q = g.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; }
function lg(g, x0, y0, x1, y1, st) { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; }
function shade(h, f) { const n = parseInt(h.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = f < 0 ? 0 : 255, p = Math.abs(f); r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b); return `rgb(${r},${g},${b})`; }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function glowTex(c) { return mk(128, 128, g => { g.fillStyle = rg(g, 64, 64, 0, 64, [[0, c + 'ff'], [.25, c + '88'], [.6, c + '22'], [1, c + '00']]); g.fillRect(0, 0, 128, 128); }); }

/* ---------- ТЕКСТУРЫ ---------- */
export function initGfx() {
  T.glow = COL.map(glowTex); T.white = glowTex('#ffffff');
  T.hole = mk(128, 128, g => { g.fillStyle = rg(g, 64, 64, 0, 64, [[0, 'rgba(255,255,255,1)'], [.5, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 128, 128); });
  T.noise = mk(256, 256, g => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
  T.smoke = mk(64, 64, g => { g.fillStyle = rg(g, 32, 32, 0, 32, [[0, 'rgba(90,90,100,.55)'], [1, 'rgba(90,90,100,0)']]); g.fillRect(0, 0, 64, 64); });
  T.pl = [0, 1].map(i => playerTex(COL[i])); T.suit = [0, 1].map(i => suitTex(COL[i]));
  T.gun = [gunTex(0), gunTex(1)];
  T.spider = spiderTex('#ff3b3b', '#ff3b3b'); T.mini = spiderTex('#ff9a2e', '#ffb84a'); T.boss = spiderTex('#ff2bd0', '#ff2bd0');
  T.bot = botTex(); T.tank = tankTex(); T.hb = [0, 1].map(i => droneTex(COL[i]));
  T.scrap = mk(40, 40, g => { g.translate(20, 20); g.fillStyle = lg(g, -10, -10, 10, 10, [[0, '#f0dc78'], [1, '#7a6a20']]); g.strokeStyle = '#2a2208'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 9 : 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#2a2208'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); });
  T.core = mk(40, 40, g => { g.translate(20, 20); g.shadowColor = '#4af'; g.shadowBlur = 10; g.fillStyle = lg(g, 0, -14, 0, 14, [[0, '#d8ffff'], [.5, '#3ac0ff'], [1, '#0a50b0']]); g.beginPath(); g.moveTo(0, -14); g.lineTo(9, -2); g.lineTo(0, 14); g.lineTo(-9, -2); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.moveTo(-9, -2); g.lineTo(9, -2); g.stroke(); });
  T.med = mk(40, 40, g => { g.translate(20, 20); g.fillStyle = '#e8f0f0'; rrect(g, -12, -12, 24, 24, 6); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e22'; g.fillRect(-3, -9, 6, 18); g.fillRect(-9, -3, 18, 6); });
  T.bolt = COL.map(c => mk(72, 20, g => { g.translate(0, 10); g.fillStyle = lg(g, 0, 0, 72, 0, [[0, c + '00'], [.7, c + 'aa'], [1, '#ffffff']]); g.beginPath(); g.moveTo(0, 0); g.lineTo(60, -6); g.quadraticCurveTo(72, 0, 60, 6); g.closePath(); g.fill(); g.fillStyle = '#fff'; rrect(g, 36, -2, 30, 4, 2); g.fill(); }));
  T.orb = COL.map(c => mk(40, 40, g => { g.fillStyle = rg(g, 20, 20, 0, 20, [[0, '#fff'], [.3, c], [.6, c + '88'], [1, c + '00']]); g.fillRect(0, 0, 40, 40); }));
  T.flash = mk(64, 64, g => { g.translate(32, 32); g.fillStyle = rg(g, 0, 0, 0, 30, [[0, '#fff'], [.4, '#ffe9a0'], [1, 'rgba(255,200,80,0)']]); g.fillRect(-32, -32, 64, 64); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * 1.047); g.fillRect(0, -1.5, 30, 3); g.restore(); } });
  T.lm = mk(320, 180, () => { });
}
function playerTex(c) {
  return mk(96, 96, g => {
    g.translate(48, 48); g.lineCap = 'round';
    g.fillStyle = '#161d28'; rrect(g, -26, -12, 16, 24, 5); g.fill(); g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 8; g.fillRect(-24, -3, 10, 6); g.shadowBlur = 0;
    g.fillStyle = lg(g, 0, -22, 0, 22, [[0, shade(c, .35)], [.5, c], [1, shade(c, -.55)]]); g.beginPath(); g.ellipse(-2, 0, 13, 23, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(-8, -15); g.lineTo(-8, 15); g.stroke();
    for (const s of [-1, 1]) { g.strokeStyle = shade(c, -.5); g.lineWidth = 8; g.beginPath(); g.moveTo(0, s * 17); g.lineTo(19, s * 8); g.stroke(); g.strokeStyle = shade(c, .1); g.lineWidth = 4; g.stroke(); g.fillStyle = '#1a1f28'; g.beginPath(); g.arc(21, s * 7.5, 5, 0, TAU); g.fill(); }
    g.fillStyle = rg(g, 0, -4, 1, 13, [[0, '#fff'], [.3, shade(c, .3)], [1, shade(c, -.5)]]); g.beginPath(); g.arc(2, 0, 12, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#04111a'; g.beginPath(); g.ellipse(7.5, 0, 6, 8.5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(140,255,255,.85)'; g.beginPath(); g.ellipse(9, -2.5, 2.2, 4.5, 0, 0, TAU); g.fill();
  });
}
function suitTex() {
  return mk(112, 112, g => {
    g.translate(56, 56); g.lineCap = 'round';
    g.fillStyle = '#2a2f38'; rrect(g, -32, -15, 18, 30, 6); g.fill(); for (const s of [-1, 1]) { g.fillStyle = rg(g, -30, s * 8, 0, 12, [[0, '#fff'], [.4, '#6ff'], [1, 'rgba(0,200,255,0)']]); g.fillRect(-44, s * 8 - 12, 24, 24); }
    g.fillStyle = lg(g, 0, -26, 0, 26, [[0, '#ff6a5a'], [.45, '#c8202a'], [1, '#5a0a10']]); g.beginPath(); g.ellipse(-2, 0, 15, 26, 0, 0, TAU); g.fill(); g.strokeStyle = '#ffcc33'; g.lineWidth = 2.5; g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = lg(g, 0, s * 18, 0, s * 32, [[0, '#ffdb55'], [1, '#a77a00']]); g.beginPath(); g.ellipse(2, s * 24, 11, 8, 0, 0, TAU); g.fill(); g.strokeStyle = '#5a3a00'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = '#a81a22'; g.lineWidth = 9; g.beginPath(); g.moveTo(2, s * 20); g.lineTo(24, s * 10); g.stroke(); g.strokeStyle = '#ffcc33'; g.lineWidth = 3; g.stroke();
      g.fillStyle = rg(g, 28, s * 9, 0, 9, [[0, '#fff'], [.5, '#7ff'], [1, 'rgba(0,200,255,0)']]); g.beginPath(); g.arc(28, s * 9, 9, 0, TAU); g.fill();
    }
    g.fillStyle = rg(g, -8, 0, 0, 8, [[0, '#fff'], [.5, '#6ff'], [1, 'rgba(0,200,255,0)']]); g.beginPath(); g.arc(-8, 0, 8, 0, TAU); g.fill();
    g.fillStyle = rg(g, 0, -4, 1, 14, [[0, '#fff2a8'], [.4, '#ffcc33'], [1, '#8a5a00']]); g.beginPath(); g.arc(3, 0, 13, 0, TAU); g.fill(); g.strokeStyle = '#4a2a00'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#c8202a'; g.beginPath(); g.ellipse(9, 0, 6.5, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 6; g.fillRect(8, -7, 4, 4); g.fillRect(8, 3, 4, 4);
  });
}
function gunTex(n) {
  const c = n ? '#c070ff' : '#35e6ff';
  return mk(72, 28, g => {
    g.translate(8, 14); g.lineCap = 'round';
    g.fillStyle = lg(g, 0, -7, 0, 7, [[0, '#7a8596'], [.5, '#2c3440'], [1, '#12161d']]); rrect(g, 0, -6, 30, 12, 3); g.fill(); g.strokeStyle = '#05080c'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = lg(g, 0, -3, 0, 3, [[0, '#b0bac8'], [1, '#444c58']]); g.fillRect(28, -3, n ? 34 : 26, 6);
    g.fillStyle = '#10141a'; g.fillRect(n ? 60 : 52, -5, 6, 10);
    g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 8; for (let i = 0; i < (n ? 4 : 3); i++) g.fillRect(34 + i * 7, -4, 2.5, 8); g.fillRect(9, -4.5, 15, 3); g.shadowBlur = 0;
    g.fillStyle = '#222a34'; g.fillRect(14, -10, 10, 4); g.fillStyle = '#10151c'; g.fillRect(8, 5, 8, 8);
    if (n) { g.fillStyle = c; g.beginPath(); g.arc(24, 0, 3.5, 0, TAU); g.fill(); }
  });
}
function spiderTex(c, ec) {
  return mk(160, 128, g => {
    g.translate(64, 64); g.lineCap = 'round';
    g.fillStyle = lg(g, 0, -26, 0, 26, [[0, '#8a96a8'], [.45, '#363f4e'], [1, '#10141b']]); g.beginPath(); g.ellipse(-14, 0, 31, 26, 0, 0, TAU); g.fill(); g.strokeStyle = '#06080c'; g.lineWidth = 2.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-14, 0, 29 - i * 7, 24 - i * 6, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = ec; g.shadowColor = ec; g.shadowBlur = 12; for (const [x, y] of [[-24, 10], [-24, -10], [-12, 13], [-12, -13], [-34, 0]]) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } g.shadowBlur = 0;
    g.fillStyle = lg(g, 0, -15, 0, 15, [[0, '#6c788a'], [1, '#1a1f28']]); g.beginPath(); g.ellipse(22, 0, 17, 15, 0, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = '#b0bac8'; g.lineWidth = 3; g.beginPath(); g.moveTo(34, -6); g.quadraticCurveTo(46, -8, 46, -1); g.moveTo(34, 6); g.quadraticCurveTo(46, 8, 46, 1); g.stroke();
    g.fillStyle = ec; g.shadowColor = ec; g.shadowBlur = 14; g.beginPath(); g.arc(30, -6, 4.5, 0, TAU); g.arc(30, 6, 4.5, 0, TAU); g.fill(); g.beginPath(); g.arc(23, -10, 2, 0, TAU); g.arc(23, 10, 2, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(31, -7, 1.5, 0, TAU); g.arc(31, 5, 1.5, 0, TAU); g.fill();
  });
}
function botTex() {
  return mk(96, 96, g => {
    g.translate(48, 48); g.lineCap = 'round';
    g.fillStyle = '#10141a'; rrect(g, -22, -30, 18, 10, 3); g.fill(); rrect(g, -22, 20, 18, 10, 3); g.fill(); rrect(g, 6, -31, 18, 10, 3); g.fill(); rrect(g, 6, 21, 18, 10, 3); g.fill();
    g.fillStyle = lg(g, 0, -24, 0, 24, [[0, '#8693a6'], [.5, '#3c4554'], [1, '#161b23']]); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; g.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); } g.closePath(); g.fill(); g.strokeStyle = '#05070a'; g.lineWidth = 2.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke();
    g.fillStyle = '#c3cbd6'; g.fillRect(8, -13, 6, 26); g.fillStyle = '#20262f'; rrect(g, 6, -4, 36, 8, 2); g.fill(); g.fillStyle = '#10141a'; g.fillRect(36, -6, 8, 12);
    g.fillStyle = '#ff3b3b'; g.shadowColor = '#ff3b3b'; g.shadowBlur = 12; g.beginPath(); g.arc(-4, 0, 7, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(-5.5, -1.5, 2, 0, TAU); g.fill();
  });
}
function tankTex() {
  return mk(128, 112, g => {
    g.translate(64, 56); g.lineCap = 'round';
    for (const s of [-1, 1]) { g.fillStyle = '#12161c'; rrect(g, -42, s * 28 - 9 + (s > 0 ? 0 : -9), 84, 18, 6); g.fill(); g.fillStyle = '#2a323e'; for (let i = -38; i < 40; i += 8) g.fillRect(i, s * 28 - 8 + (s > 0 ? 0 : -9), 4, 16); }
    g.fillStyle = lg(g, 0, -30, 0, 30, [[0, '#6a7790'], [.5, '#343c4c'], [1, '#12161d']]); rrect(g, -38, -27, 76, 54, 10); g.fill(); g.strokeStyle = '#05070a'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; rrect(g, -30, -20, 60, 40, 6); g.stroke();
    g.fillStyle = '#ff4fd8'; g.shadowColor = '#ff4fd8'; g.shadowBlur = 10; for (const s of [-1, 1]) g.fillRect(-36, s * 18 - 2, 6, 4); g.shadowBlur = 0;
    g.fillStyle = lg(g, 0, -18, 0, 18, [[0, '#8d9ab2'], [1, '#1d232d']]); g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill(); g.stroke();
    for (const s of [-1, 0, 1]) { g.fillStyle = '#c3cbd6'; g.fillRect(14, s * 8 - 3, 38, 6); g.fillStyle = '#0c0f14'; g.fillRect(48, s * 8 - 4, 7, 8); }
    g.fillStyle = '#ff4fd8'; g.shadowColor = '#ff4fd8'; g.shadowBlur = 14; g.beginPath(); g.arc(-3, 0, 6, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(-4, -1, 2, 0, TAU); g.fill();
  });
}
function droneTex(c) {
  return mk(64, 64, g => {
    g.translate(32, 32); g.lineCap = 'round';
    g.strokeStyle = '#10141a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.57 + .78) * 20, Math.sin(i * 1.57 + .78) * 20); g.stroke(); }
    g.fillStyle = '#222a34'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(Math.cos(i * 1.57 + .78) * 20, Math.sin(i * 1.57 + .78) * 20, 5, 0, TAU); g.fill(); }
    g.fillStyle = lg(g, 0, -12, 0, 12, [[0, shade(c, .3)], [.5, c], [1, shade(c, -.6)]]); g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.strokeStyle = '#05070a'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#20262f'; rrect(g, 6, -3, 20, 6, 2); g.fill(); g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = 8; g.beginPath(); g.arc(-2, 0, 4, 0, TAU); g.fill();
  });
}

/* ---------- ФОН КОМНАТЫ ---------- */
export function makeBG() {
  const hue = (G.level * 37) % 360, R = rng(G.seed + 7), neon = `hsl(${hue},95%,58%)`;
  G.bg = mk(W, H, g => {
    g.fillStyle = '#0a0e15'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 80) for (let x = 0; x < W; x += 80) {
      const s = 20 + R() * 10 | 0; g.fillStyle = lg(g, x, y, x + 80, y + 80, [[0, `rgb(${s + 8},${s + 14},${s + 24})`], [1, `rgb(${s - 6},${s},${s + 8})`]]); g.fillRect(x + 1, y + 1, 78, 78);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 1, y + 1, 78, 2); g.fillRect(x + 1, y + 1, 2, 78); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 1, y + 77, 78, 2); g.fillRect(x + 77, y + 1, 2, 78);
      g.fillStyle = '#05080d'; for (const [a, b] of [[7, 7], [73, 7], [7, 73], [73, 73]]) { g.beginPath(); g.arc(x + a, y + b, 2.2, 0, TAU); g.fill(); }
      const r = R();
      if (r < .1) { g.fillStyle = '#05080d'; g.fillRect(x + 14, y + 14, 52, 52); g.strokeStyle = '#2a3342'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 14, y + 20 + i * 8); g.lineTo(x + 66, y + 20 + i * 8); g.stroke(); } }
      else if (r < .2) { g.fillStyle = `hsla(${hue},90%,55%,.09)`; g.fillRect(x + 8, y + 8, 64, 64); }
      else if (r < .27) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 20 + R() * 40, y + 20 + R() * 40, 12 + R() * 14, 8 + R() * 10, R() * 3, 0, TAU); g.fill(); }
    }
    g.globalAlpha = .1; g.globalCompositeOperation = 'overlay'; for (let x = 0; x < W; x += 256) for (let y = 0; y < H; y += 256) g.drawImage(T.noise, x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // кабели
    g.strokeStyle = `hsla(${hue},90%,55%,.35)`; g.lineWidth = 3; g.shadowColor = neon; g.shadowBlur = 8; for (let i = 0; i < 3; i++) { const y = 160 + i * 190; g.beginPath(); g.moveTo(40, y); g.lineTo(240 + R() * 200, y); g.lineTo(260 + R() * 200, y + (R() < .5 ? 80 : -80)); g.stroke(); } g.shadowBlur = 0;
    // зона старта
    g.strokeStyle = `hsla(${hue},90%,60%,.5)`; g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.ellipse(640, 620, 150, 55, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    // полосы у двери
    g.save(); g.beginPath(); g.rect(540, 40, 200, 30); g.clip(); for (let i = -4; i < 14; i++) { g.fillStyle = i % 2 ? '#e6b800' : '#14171d'; g.beginPath(); g.moveTo(540 + i * 20, 40); g.lineTo(560 + i * 20, 40); g.lineTo(540 + i * 20 + 10, 70); g.lineTo(520 + i * 20 + 10, 70); g.fill(); } g.restore();
    // стены
    for (const [x, y, w, h] of [[0, 0, W, 40], [0, H - 40, W, 40], [0, 0, 40, H], [W - 40, 0, 40, H]]) {
      g.fillStyle = lg(g, x, y, x + (w > h ? 0 : w), y + (w > h ? h : 0), [[0, '#2a3546'], [1, '#141a24']]); g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; if (w > h) for (let i = 0; i < w; i += 64) { g.beginPath(); g.moveTo(i, y); g.lineTo(i, y + h); g.stroke(); } else for (let i = 0; i < h; i += 64) { g.beginPath(); g.moveTo(x, i); g.lineTo(x + w, i); g.stroke(); }
    }
    g.fillStyle = '#05070b'; g.fillRect(560, 0, 160, 40);
    g.strokeStyle = neon; g.lineWidth = 3; g.shadowColor = neon; g.shadowBlur = 14; g.beginPath(); g.moveTo(560, 40); g.lineTo(40, 40); g.lineTo(40, H - 40); g.lineTo(W - 40, H - 40); g.lineTo(W - 40, 40); g.lineTo(720, 40); g.stroke(); g.shadowBlur = 0;
    // ящики
    for (const b of G.obst) {
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(b.x + 9, b.y + 11, b.w, b.h);
      g.fillStyle = lg(g, b.x, b.y, b.x + b.w, b.y + b.h, [[0, '#4a586e'], [1, '#222a38']]); g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(b.x, b.y, b.w, 4); g.fillRect(b.x, b.y, 4, b.h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(b.x, b.y + b.h - 5, b.w, 5); g.fillRect(b.x + b.w - 5, b.y, 5, b.h);
      g.strokeStyle = '#06080c'; g.lineWidth = 3; g.strokeRect(b.x, b.y, b.w, b.h);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.strokeRect(b.x + 9, b.y + 9, b.w - 18, b.h - 18); g.beginPath(); g.moveTo(b.x + 9, b.y + 9); g.lineTo(b.x + b.w - 9, b.y + b.h - 9); g.moveTo(b.x + b.w - 9, b.y + 9); g.lineTo(b.x + 9, b.y + b.h - 9); g.stroke();
      g.fillStyle = '#e6b800'; for (const [px, py] of [[b.x + 6, b.y + 6], [b.x + b.w - 6, b.y + 6], [b.x + 6, b.y + b.h - 6], [b.x + b.w - 6, b.y + b.h - 6]]) { g.beginPath(); g.arc(px, py, 2.5, 0, TAU); g.fill(); }
      g.fillStyle = neon; g.shadowColor = neon; g.shadowBlur = 8; g.fillRect(b.x + b.w / 2 - 8, b.y + b.h / 2 - 2, 16, 4); g.shadowBlur = 0;
    }
  });
  G.dec = mk(W, H, () => { });
}
export function decal(x, y, k) {
  const g = G.dec.getContext('2d'); g.save(); g.translate(x, y);
  if (k === 0) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 0, 8 + rand() * 10, 6 + rand() * 8, rand() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,120,30,.12)'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); }
  else { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(0, 0, 26, 22, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,100,20,.25)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); }
  g.restore();
}

/* ---------- ЭФФЕКТЫ ---------- */
const MAXP = 320;
function pp(o) { if (G.parts.length < MAXP) G.parts.push(o); }
export function spark(x, y, n, col, sp = 200) { for (let i = 0; i < n; i++) { const a = rand() * TAU, s = 60 + rand() * sp; pp({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .25 + rand() * .3, m: .5, c: col, s: 1.5 + rand() * 2, k: 0 }); } }
export function boom(x, y, n) {
  G.shake = Math.min(14, G.shake + 2 + n * 2); decal(x, y, n > 3 ? 1 : 0);
  for (let i = 0; i < 12 + n * 7; i++) { const a = rand() * TAU, s = 40 + rand() * 200 * Math.sqrt(n); pp({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .4 + rand() * .5, m: .9, c: rand() < .5 ? '#ff8a1f' : '#ffe36b', s: 3 + rand() * 4 * Math.sqrt(n), k: 0 }); }
  for (let i = 0; i < 3 + n * 2; i++) { const a = rand() * TAU; pp({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, l: 1 + rand() * .6, m: 1.4, s: 14 + rand() * 14 * n, k: 1 }); }
  for (let i = 0; i < 4 + n * 3; i++) { const a = rand() * TAU, s = 80 + rand() * 220; pp({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .8 + rand() * .5, m: 1.2, c: '#1a1f27', s: 2 + rand() * 3, k: 2, r: rand() * 6, vr: rand() * 14 - 7 }); }
  G.parts.push({ x, y, vx: 0, vy: 0, l: .35, m: .35, c: '#fff', s: 20 * Math.sqrt(n), k: 3 });
}
export function floatText(x, y, t, c = '#fff') { if (G.txt.length < 30) G.txt.push({ x: x + (rand() - .5) * 14, y, t, c, l: .7 }); }
export function say(p, t) { p.say = { t, l: 2.6 }; }
export function fxUpdate(dt) {
  for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt; const d = q.k === 1 ? .97 : .94; q.vx *= d; q.vy *= d; if (q.k === 2) q.r += q.vr * dt; if (q.k === 1) q.s += dt * 14; }
  G.parts = G.parts.filter(q => q.l > 0);
  for (const t of G.txt) { t.y -= 40 * dt; t.l -= dt; } G.txt = G.txt.filter(t => t.l > 0);
  G.shake = Math.max(0, G.shake - dt * 30); G.hurtT = Math.max(0, G.hurtT - dt);
  for (const p of G.players) { p.rc = Math.max(0, (p.rc || 0) - dt * 12); p.fl = Math.max(0, (p.fl || 0) - dt); if (p.say) { p.say.l -= dt; if (p.say.l <= 0) p.say = null; } }
  for (const e of G.enemies) if (e.hf > 0) e.hf -= dt;
  G.t2 = (G.t2 || 0);
}
export function hitFlash(x, y) { let b = null, bd = 50; for (const e of G.enemies) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } if (b) b.hf = .08; }

/* ---------- РИСОВАНИЕ ---------- */
function shadow(x, y, r) { cx.fillStyle = 'rgba(0,0,0,.38)'; cx.beginPath(); cx.ellipse(x + 4, y + r * .5, r, r * .75, 0, 0, TAU); cx.fill(); }
function drawLegs(e, r, col, t) {
  const s = r / 32, sp = e.k === 'mini' ? 1.5 : 1; cx.save(); cx.translate(e.x, e.y); cx.rotate(e.a); cx.scale(s, s); cx.lineCap = 'round'; cx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    cx.strokeStyle = pass ? col : '#0b0e13'; cx.lineWidth = pass ? 3 : 7;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
      const ph = Math.sin(t * 11 * sp + i * 1.9 + (sd > 0 ? 2.2 : 0)), bx = 14 - i * 9, th = sd * (1.1 + (i - 1.5) * .42);
      const kx = bx + Math.cos(th) * 26, ky = Math.sin(th) * 26, fx = bx + Math.cos(th) * 52 + ph * 7, fy = Math.sin(th) * 54;
      cx.beginPath(); cx.moveTo(bx, sd * 8); cx.lineTo(kx, ky); cx.lineTo(fx, fy); cx.stroke();
      if (pass) { cx.fillStyle = '#c8d2e0'; cx.beginPath(); cx.arc(kx, ky, 2.5, 0, TAU); cx.fill(); }
    }
  }
  cx.restore();
}
function drawEnemy(e, t) {
  const E = EK[e.k]; t += e.id;
  if (e.sp) {
    cx.save(); cx.translate(e.x, e.y); const k = 1 + Math.sin(t * 18) * .15; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .8; cx.drawImage(T.glow[2], -E.r * 2 * k, -E.r * 2 * k, E.r * 4 * k, E.r * 4 * k);
    cx.strokeStyle = '#ff6a6a'; cx.lineWidth = 2; cx.rotate(t * 5); for (let i = 0; i < 3; i++) { cx.rotate(2.09); cx.beginPath(); cx.arc(0, 0, E.r * 1.3, 0, 1.2); cx.stroke(); }
    cx.restore(); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; return;
  }
  shadow(e.x, e.y, E.r);
  if (e.k === 'spider' || e.k === 'mini' || e.k === 'boss') {
    drawLegs(e, E.r, e.k === 'boss' ? '#ff2bd0' : e.k === 'mini' ? '#ffb84a' : '#ff5a5a', t);
    const tx = T[e.k], s = E.r / 32; cx.save(); cx.translate(e.x, e.y); cx.rotate(e.a); cx.scale(s, s); cx.drawImage(tx, -64, -64); cx.restore();
    if (e.k === 'boss') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .6 + Math.sin(t * 6) * .3; cx.drawImage(T.glow[3], e.x - 70, e.y - 70, 140, 140); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  } else {
    const tx = e.k === 'tank' ? T.tank : T.bot, s = E.r / (e.k === 'tank' ? 30 : 25) * (e.k === 'tank' ? 1 : 1);
    cx.save(); cx.translate(e.x, e.y); cx.rotate(e.a); cx.scale(s, s); cx.drawImage(tx, -tx.width / 2, -tx.height / 2); cx.restore();
  }
  if (e.hf > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .7; cx.drawImage(T.white, e.x - E.r * 1.4, e.y - E.r * 1.4, E.r * 2.8, E.r * 2.8); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  if (e.hp < e.mhp && e.k !== 'boss') bar(e.x - E.r, e.y - E.r - 12, E.r * 2, 4, e.hp / e.mhp, '#ff4a4a');
}
function bar(x, y, w, h, f, c) { cx.fillStyle = 'rgba(0,0,0,.65)'; cx.fillRect(x - 1, y - 1, w + 2, h + 2); cx.fillStyle = c; cx.fillRect(x, y, w * Math.max(0, Math.min(1, f)), h); cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(x, y, w * Math.max(0, Math.min(1, f)), h / 2); }
function drawPlayer(p, t) {
  const c = p.id;
  if (p.down) {
    shadow(p.x, p.y, 16); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = .45; cx.scale(.8, .8); cx.drawImage(T.pl[c], -48, -48); cx.restore(); cx.globalAlpha = 1;
    cx.strokeStyle = '#7f7'; cx.lineWidth = 5; cx.beginPath(); cx.arc(p.x, p.y, 28, -1.57, -1.57 + p.rev / 2.5 * TAU); cx.stroke();
    cx.fillStyle = '#fff'; cx.font = 'bold 15px system-ui'; cx.textAlign = 'center'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText('ПОМОГИ!', p.x, p.y - 38); cx.fillText('ПОМОГИ!', p.x, p.y - 38); return;
  }
  shadow(p.x, p.y, 17);
  cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(.8, .8);
  if (p.inv > 0 && Math.floor(t * 20) % 2) cx.globalAlpha = .55;
  const tx = p.suit ? T.suit[c] : T.pl[c]; cx.drawImage(tx, -tx.width / 2, -tx.height / 2);
  if (!p.suit) { const gt = T.gun[p.wl ? 1 : 0]; cx.drawImage(gt, 10 - 8 - (p.rc || 0) * 5, -14); }
  cx.globalAlpha = 1;
  if (p.fl > 0) { cx.globalCompositeOperation = 'lighter'; const mx = p.suit ? 34 : p.wl ? 72 : 62; const sz = p.suit ? 40 : 52; for (const oy of p.suit ? [-9, 9] : [0]) cx.drawImage(T.flash, mx - sz / 2, oy - sz / 2, sz, sz); cx.globalCompositeOperation = 'source-over'; }
  cx.restore();
  cx.font = 'bold 12px system-ui'; cx.textAlign = 'center'; cx.fillStyle = COL[c]; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(p.name, p.x, p.y - 34); cx.fillText(p.name, p.x, p.y - 34);
  bar(p.x - 20, p.y - 30, 40, 4, p.hp / p.mhp, '#52ff6a');
}
function bubble(p) {
  if (!p.say) return; const w = cx.measureText(p.say.t).width + 18; cx.globalAlpha = Math.min(1, p.say.l * 2);
  cx.fillStyle = 'rgba(10,20,34,.92)'; cx.strokeStyle = COL[p.id]; cx.lineWidth = 2; rrect(cx, p.x - w / 2, p.y - 78, w, 26, 8); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.font = 'bold 14px system-ui'; cx.textAlign = 'center'; cx.fillText(p.say.t, p.x, p.y - 60); cx.globalAlpha = 1;
}
function lighting() {
  const lm = T.lm, g = lm.getContext('2d'), k = lm.width / W;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, lm.width, lm.height); g.fillStyle = 'rgba(2,5,14,.74)'; g.fillRect(0, 0, lm.width, lm.height); g.globalCompositeOperation = 'destination-out';
  const L = (x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(T.hole, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k); };
  for (const p of G.players) if (!p.down) L(p.x, p.y, p.suit ? 300 : 230); else L(p.x, p.y, 90, .6);
  for (const b of G.bullets) L(b.x, b.y, b.o ? 55 : 70, .8);
  for (const m of G.terms) L(m.x, m.y, 120, .8); L(G.mach.x, G.mach.y, 130, .9);
  for (const h of G.helpers) L(h.x, h.y, 110, .7);
  for (const e of G.enemies) if (e.k === 'boss') L(e.x, e.y, 220, .9); else if (!e.sp) L(e.x, e.y, 60, .4);
  for (const q of G.parts) if (q.k === 3) L(q.x, q.y, 220 * q.l / q.m + 60, .9);
  if (G.door) L(640, 30, 160, .9); L(640, 620, 140, .6);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; cx.drawImage(lm, 0, 0, W, H);
}
export function render(dt) {
  const { sc, ox, oy } = view; cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height);
  if (!G.bg) return; const t = G.t;
  cx.save(); cx.setTransform(sc, 0, 0, sc, ox, oy); cx.beginPath(); cx.rect(0, 0, W, H); cx.clip();
  const sk = G.shake; cx.save(); if (sk > 0) cx.translate((rand() - .5) * sk, (rand() - .5) * sk);
  cx.drawImage(G.bg, 0, 0); cx.drawImage(G.dec, 0, 0);
  // дверь
  if (!G.door) { cx.fillStyle = 'rgba(255,40,40,.28)'; cx.fillRect(560, 0, 160, 40); cx.fillStyle = '#ff4444'; cx.shadowColor = '#f00'; cx.shadowBlur = 10; cx.fillRect(560, 36, 160, 4); for (let i = 0; i < 8; i++) cx.fillRect(566 + i * 20, 4, 8, 28); cx.shadowBlur = 0; }
  else { cx.fillStyle = `rgba(80,255,120,${.18 + .12 * Math.sin(t * 6)})`; cx.fillRect(560, 0, 160, 40); cx.fillStyle = '#7fff8a'; cx.font = 'bold 30px system-ui'; cx.textAlign = 'center'; cx.fillText('▲', 640, 34 + Math.sin(t * 6) * 4); }
  // терминалы
  G.terms.forEach((m, i) => {
    const on = G.occ[i] >= 0 || G.tdone, col = G.tdone ? '#7fff8a' : on ? '#ffe040' : '#35d0ff';
    cx.save(); cx.translate(m.x, m.y); cx.fillStyle = '#10161f'; cx.beginPath(); cx.arc(0, 0, 50, 0, TAU); cx.fill(); cx.strokeStyle = col; cx.shadowColor = col; cx.shadowBlur = 14; cx.lineWidth = 4; cx.beginPath(); cx.arc(0, 0, 48, 0, TAU); cx.stroke();
    cx.rotate(t * (on ? 3 : .8)); cx.lineWidth = 3; for (let k = 0; k < 4; k++) { cx.rotate(1.57); cx.beginPath(); cx.arc(0, 0, 36, 0, .8); cx.stroke(); } cx.rotate(-t * (on ? 3 : .8)); cx.shadowBlur = 0;
    cx.fillStyle = col; cx.font = 'bold 15px system-ui'; cx.textAlign = 'center'; cx.fillText('ТЕРМИНАЛ ' + (i + 1), 0, 5); cx.restore();
  });
  // фабрика
  const M = G.mach; cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(M.x - 44, M.y - 28, 106, 76);
  cx.fillStyle = lg(cx, 0, M.y - 38, 0, M.y + 36, [[0, '#4a586e'], [1, '#1d2430']]); cx.fillRect(M.x - 52, M.y - 38, 104, 76); cx.strokeStyle = '#ffcc33'; cx.lineWidth = 3; cx.strokeRect(M.x - 52, M.y - 38, 104, 76);
  cx.fillStyle = '#06121b'; cx.fillRect(M.x - 40, M.y - 28, 80, 30); cx.fillStyle = Math.sin(t * 8) > -.7 ? '#5df' : '#2a8'; cx.font = 'bold 13px system-ui'; cx.textAlign = 'center'; cx.fillText('ФАБРИКА', M.x, M.y - 8);
  cx.fillStyle = '#ffcc33'; cx.shadowColor = '#fc3'; cx.shadowBlur = 8; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(M.x - 20 + i * 20, M.y + 22, 4, 0, TAU); cx.fill(); } cx.shadowBlur = 0;
  // дроп
  for (const d of G.drops) { const y = d.y + Math.sin(t * 4 + d.id) * 2.5, tx = d.k === 's' ? T.scrap : d.k === 'c' ? T.core : T.med; cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(d.x + 2, d.y + 10, 8, 4, 0, 0, TAU); cx.fill(); cx.drawImage(tx, d.x - 16, y - 16, 32, 32); }
  for (const e of G.enemies) drawEnemy(e, t);
  for (const h of G.helpers) {
    shadow(h.x, h.y, 12); cx.save(); cx.translate(h.x, h.y + Math.sin(t * 5 + h.id) * 1.5); cx.rotate(h.a); cx.drawImage(T.hb[h.o], -22, -22, 44, 44); cx.restore();
    if (h.hp < h.mhp) bar(h.x - 12, h.y - 22, 24, 3, h.hp / h.mhp, '#7dff7d');
  }
  for (const p of G.players) drawPlayer(p, t);
  // дымы, обломки
  for (const q of G.parts) {
    if (q.k === 1) { cx.globalAlpha = Math.max(0, q.l / q.m) * .6; cx.drawImage(T.smoke, q.x - q.s, q.y - q.s, q.s * 2, q.s * 2); }
    else if (q.k === 2) { cx.globalAlpha = Math.min(1, q.l * 2); cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r); cx.fillStyle = q.c; cx.fillRect(-q.s, -q.s / 2, q.s * 2, q.s); cx.restore(); }
  }
  cx.globalAlpha = 1;
  // пули и искры (additive)
  cx.globalCompositeOperation = 'lighter';
  for (const b of G.bullets) {
    if (b.o && b.s !== 4) { const z = b.s === 3 ? 34 : 24; cx.drawImage(T.orb[b.s], b.x - z / 2, b.y - z / 2, z, z); }
    else { const a = Math.atan2(b.vy, b.vx), L = b.s === 4 || b.s === 6 ? 1.15 : 1; cx.save(); cx.translate(b.x, b.y); cx.rotate(a); cx.drawImage(T.bolt[b.s], -66 * L, -10 * L, 72 * L, 20 * L); cx.restore(); }
  }
  for (const q of G.parts) {
    if (q.k === 0) { cx.globalAlpha = Math.max(0, q.l / q.m); cx.fillStyle = q.c; cx.beginPath(); cx.arc(q.x, q.y, q.s, 0, TAU); cx.fill(); }
    else if (q.k === 3) { const a = q.l / q.m; cx.globalAlpha = a; const z = q.s * (3 - a * 2); cx.drawImage(T.white, q.x - z * 2, q.y - z * 2, z * 4, z * 4); }
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  cx.restore(); // конец тряски
  if (S.q > 0) lighting();
  if (S.q > 1) { // цветное свечение
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .28;
    for (const p of G.players) if (!p.down) cx.drawImage(T.glow[p.suit ? 4 : p.id], p.x - 80, p.y - 80, 160, 160);
    for (const m of G.terms) cx.drawImage(T.glow[G.tdone ? 5 : G.occ[G.terms.indexOf(m)] >= 0 ? 4 : 0], m.x - 90, m.y - 90, 180, 180);
    cx.globalAlpha = .4; for (const b of G.bullets) cx.drawImage(T.glow[b.s] || T.white, b.x - 28, b.y - 28, 56, 56);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  for (const p of G.players) bubble(p);
  cx.font = 'bold 16px system-ui'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = '#000';
  for (const q of G.txt) { cx.globalAlpha = Math.min(1, q.l * 2); cx.fillStyle = q.c; cx.strokeText(q.t, q.x, q.y); cx.fillText(q.t, q.x, q.y); } cx.globalAlpha = 1;
  if (G.hurtT > 0) { const v = cx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800); v.addColorStop(0, 'rgba(255,0,0,0)'); v.addColorStop(1, `rgba(255,0,0,${G.hurtT * 1.6})`); cx.fillStyle = v; cx.fillRect(0, 0, W, H); }
  hud();
  cx.restore(); cx.setTransform(1, 0, 0, 1, 0, 0);
  drawSticks();
}
function hud() {
  G.players.forEach((p, i) => {
    const x = i ? W - 300 : 20, c = COL[i];
    cx.fillStyle = 'rgba(8,16,28,.7)'; rrect(cx, x - 8, 8, 288, 58, 12); cx.fill(); cx.strokeStyle = c; cx.lineWidth = 2; cx.stroke();
    cx.fillStyle = c; cx.beginPath(); cx.arc(x + 20, 37, 16, 0, TAU); cx.fill(); cx.fillStyle = '#06101a'; cx.font = 'bold 16px system-ui'; cx.textAlign = 'center'; cx.fillText(p.name[0], x + 20, 43);
    cx.textAlign = 'left'; cx.font = 'bold 13px system-ui'; cx.fillStyle = c; cx.fillText(p.name + (p.suit ? ' ⚡ЖЕЛЕЗНЫЙ' : '') + (i === G.me ? ' • ты' : ''), x + 44, 26);
    bar(x + 44, 33, 230, 14, p.hp / p.mhp, p.down ? '#888' : p.hp / p.mhp < .3 ? '#ff4a4a' : '#52ff6a');
    cx.fillStyle = '#fff'; cx.font = '11px system-ui'; cx.fillText(Math.ceil(p.hp) + ' / ' + p.mhp, x + 50, 44);
  });
  cx.fillStyle = 'rgba(8,16,28,.7)'; rrect(cx, 20, 74, 190, 30, 10); cx.fill(); cx.drawImage(T.scrap, 26, 76, 26, 26); cx.drawImage(T.core, 112, 76, 26, 26);
  cx.fillStyle = '#ffe36b'; cx.font = 'bold 16px system-ui'; cx.textAlign = 'left'; cx.fillText(G.scrap, 56, 96); cx.fillStyle = '#7fe0ff'; cx.fillText(G.cores, 142, 96);
  cx.textAlign = 'center'; cx.fillStyle = 'rgba(8,16,28,.7)'; rrect(cx, W / 2 - 170, 8, 340, 30, 15); cx.fill(); cx.fillStyle = '#aee'; cx.font = 'bold 14px system-ui';
  cx.fillText(G.train ? `ТРЕНИРОВКА · волна ${G.wave}` : `УРОВЕНЬ ${G.level} · КОМНАТА ${G.room + 1}/${G.rooms} · ВРАГОВ ${G.left}`, W / 2, 28);
  if (net.role !== 'solo') {
    const p = Math.round(net.ping), col = !p ? '#888' : p < 80 ? '#52ff6a' : p < 160 ? '#ffe040' : '#ff4a4a';
    cx.textAlign = 'right'; cx.fillStyle = col; cx.font = 'bold 12px system-ui'; cx.fillText((p ? p + ' мс' : 'нет связи') + ' ●', W - 14, H - 12);
  }
  const bs = G.enemies.find(e => e.k === 'boss');
  if (bs) { cx.fillStyle = '#ff6af0'; cx.font = 'bold 14px system-ui'; cx.textAlign = 'center'; cx.fillText('М А Т К А — СТРАЖ', W / 2, 62); bar(W / 2 - 220, 68, 440, 12, bs.hp / bs.mhp, '#ff2bd0'); }
  else if (G.terms.length && !G.tdone) { bar(W / 2 - 150, 50, 300, 10, G.tprog, '#ffcc33'); cx.fillStyle = '#ffcc33'; cx.font = '12px system-ui'; cx.textAlign = 'center'; cx.fillText('ВЗЛОМ: оба игрока на терминалах одновременно!', W / 2, 78); }
  if (G.msg) { cx.globalAlpha = Math.min(1, G.msg.l); cx.fillStyle = '#fff'; cx.font = 'bold 26px system-ui'; cx.strokeStyle = '#000'; cx.lineWidth = 5; cx.textAlign = 'center'; cx.strokeText(G.msg.t, W / 2, 190); cx.fillText(G.msg.t, W / 2, 190); cx.globalAlpha = 1; }
  if (G.hint > 0) { cx.fillStyle = '#fff'; cx.font = '16px system-ui'; cx.textAlign = 'center'; cx.globalAlpha = Math.min(1, G.hint); cx.fillText('Левый палец — ходьба · Правый — стрельба (быстрый тап = автоатака)', W / 2, H - 20); cx.globalAlpha = 1; }
}
export const touches = {};
function drawSticks() {
  const d = view.DPR; cx.lineWidth = 3 * d;
  for (const t of Object.values(touches)) {
    const bx = t.sx * d, by = t.sy * d; let dx = (t.x - t.sx) * d, dy = (t.y - t.sy) * d; const l = Math.hypot(dx, dy), m = 70 * d; if (l > m) { dx = dx / l * m; dy = dy / l * m; }
    const c = t.side === 'L' ? '80,200,255' : '255,150,60';
    cx.strokeStyle = `rgba(${c},.65)`; cx.fillStyle = `rgba(${c},.18)`; cx.beginPath(); cx.arc(bx, by, m, 0, TAU); cx.fill(); cx.stroke();
    cx.fillStyle = `rgba(${c},.55)`; cx.beginPath(); cx.arc(bx + dx, by + dy, 30 * d, 0, TAU); cx.fill();
  }
}
export { T, rrect, shade, lg, rg };
export function drawSpiderMenu(x, y, r, a, t, col, ec) { drawLegs({ x, y, a, k: 'spider' }, r, col, t); const s = r / 32; cx.save(); cx.translate(x, y); cx.rotate(a); cx.scale(s, s); cx.drawImage(T.spider, -64, -64); cx.restore(); }
