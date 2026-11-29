import { W, H, G, rand } from './core.js';
import { cx, T, drawSpiderMenu } from './gfx.js';

const TAU = 6.2832;
const hexes = [], dust = [], streaks = [], drones = [];
for (let i = 0; i < 26; i++) hexes.push({ x: rand() * W, y: rand() * H, r: 20 + rand() * 70, v: 8 + rand() * 22, a: rand() * 6, w: (rand() - .5) * .4, h: 180 + rand() * 60, z: .3 + rand() * .7 });
for (let i = 0; i < 90; i++) dust.push({ x: rand() * W, y: rand() * H, v: 10 + rand() * 40, s: .6 + rand() * 2, a: rand() });
for (let i = 0; i < 6; i++) streaks.push({ x: rand() * W, y: rand() * H, v: 500 + rand() * 500, l: 0, c: rand() < .5 ? 0 : 1, t: rand() * 4 });
for (let i = 0; i < 3; i++) drones.push({ x: rand() * W, y: rand() * H, p: rand() * 6, c: i % 2, s: .6 + rand() * .5 });
const spiders = [{ x: -200, y: 520, v: 55, r: 54, a: 0 }, { x: W + 200, y: 160, v: -40, r: 30, a: Math.PI }];
let mt = 0;

export function drawMenu(dt, cw, ch, view) {
  mt += dt; const { sc, ox, oy } = view;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = cx.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, '#030814'); bg.addColorStop(.6, '#081628'); bg.addColorStop(1, '#10122a'); cx.fillStyle = bg; cx.fillRect(0, 0, cw, ch);
  cx.setTransform(sc, 0, 0, sc, ox, oy);
  // радиальное свечение
  const gl = cx.createRadialGradient(W * .5 + Math.sin(mt * .3) * 200, H * .45, 10, W * .5, H * .45, 700); gl.addColorStop(0, 'rgba(0,160,255,.22)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gl; cx.fillRect(-W, -H, W * 3, H * 3);
  // сетка перспектива
  cx.strokeStyle = 'rgba(0,200,255,.08)'; cx.lineWidth = 1; for (let i = 0; i < 20; i++) { const y = H * .55 + Math.pow((i + (mt * .6) % 1) / 20, 2.2) * H * .6; cx.beginPath(); cx.moveTo(-W, y); cx.lineTo(W * 2, y); cx.stroke(); }
  for (let i = -12; i < 13; i++) { cx.beginPath(); cx.moveTo(W / 2 + i * 40, H * .55); cx.lineTo(W / 2 + i * 190, H * 1.2); cx.stroke(); }
  // плавающие шестиугольники
  for (const h of hexes) {
    h.y -= h.v * dt * h.z; h.a += h.w * dt; if (h.y < -100) { h.y = H + 100; h.x = rand() * W; }
    cx.save(); cx.translate(h.x, h.y); cx.rotate(h.a); cx.strokeStyle = `hsla(${h.h},95%,60%,${.12 + .2 * h.z})`; cx.fillStyle = `hsla(${h.h},95%,60%,${.03 * h.z})`; cx.lineWidth = 1.5 + h.z * 2;
    cx.beginPath(); for (let i = 0; i < 6; i++) cx.lineTo(Math.cos(i * 1.047) * h.r * h.z, Math.sin(i * 1.047) * h.r * h.z); cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
  }
  // пауки-силуэты
  for (const s of spiders) {
    s.x += s.v * dt; if (s.v > 0 && s.x > W + 250) s.x = -250; if (s.v < 0 && s.x < -250) s.x = W + 250;
    cx.globalAlpha = .55; drawSpiderMenu(s.x, s.y + Math.sin(mt + s.r) * 6, s.r, s.v > 0 ? 0 : Math.PI, mt, '#ff4a4a'); cx.globalAlpha = 1;
  }
  // дроны
  for (const d of drones) {
    d.p += dt * .5 * d.s; const x = W / 2 + Math.cos(d.p) * (380 + d.c * 120), y = H * .45 + Math.sin(d.p * 1.3) * 200;
    cx.save(); cx.translate(x, y); cx.rotate(d.p * 2); cx.globalAlpha = .8; cx.drawImage(T.hb[d.c], -26, -26, 52, 52); cx.restore(); cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .5; cx.drawImage(T.glow[d.c], x - 50, y - 50, 100, 100); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  // лазерные росчерки
  cx.globalCompositeOperation = 'lighter';
  for (const s of streaks) {
    s.t -= dt; if (s.t < 0) { s.t = 1 + rand() * 3; s.x = -100; s.y = rand() * H; s.l = 1; s.c = rand() < .5 ? 0 : 1; }
    if (s.l > 0) { s.x += s.v * dt; if (s.x > W + 100) s.l = 0; cx.save(); cx.translate(s.x, s.y); cx.rotate(.05); cx.drawImage(T.bolt[s.c], -66, -10, 72, 20); cx.restore(); }
  }
  // пыль
  for (const d of dust) { d.y -= d.v * dt; if (d.y < 0) { d.y = H; d.x = rand() * W; } cx.globalAlpha = .3 + .5 * Math.abs(Math.sin(mt + d.a * 9)); cx.fillStyle = '#9ef'; cx.beginPath(); cx.arc(d.x, d.y, d.s, 0, TAU); cx.fill(); }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  // сканирующий луч
  const sy = ((mt * 120) % (H + 200)) - 100; const sg = cx.createLinearGradient(0, sy - 60, 0, sy + 60); sg.addColorStop(0, 'rgba(0,200,255,0)'); sg.addColorStop(.5, 'rgba(0,200,255,.07)'); sg.addColorStop(1, 'rgba(0,200,255,0)'); cx.fillStyle = sg; cx.fillRect(-W, sy - 60, W * 3, 120);
  const vg = cx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 900); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)'); cx.fillStyle = vg; cx.fillRect(-W, -H, W * 3, H * 3);
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
