export const W = 1280, H = 720, MAXL = 20, SPF = 1 / 30, INTERP = 100;
export const $ = id => document.getElementById(id);
export const rr = Math.round, rand = Math.random, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const KINDS = ['spider', 'mini', 'gun', 'tank', 'boss'];
export const EK = { spider: { r: 15, hp: 22, sp: 125 }, mini: { r: 9, hp: 9, sp: 175 }, gun: { r: 17, hp: 38, sp: 75 }, tank: { r: 26, hp: 130, sp: 52 }, boss: { r: 56, hp: 1400, sp: 42 } };
// 0 альфа, 1 браво, 2 враг, 3 враг-тяжёлый, 4 костюм, 5 помощник, 6 плазма
export const COL = ['#35d0ff', '#ff9a2e', '#ff3b3b', '#ff4fd8', '#ffe040', '#7dff7d', '#c070ff'];
export const PHR = ['Помоги!', 'Иду к тебе', 'На терминал!', 'Осторожно!', 'Красава!'];
export const view = { sc: 1, ox: 0, oy: 0, DPR: 1 };
export const S = { sound: localStorage.getItem('hv7s') !== '0', q: +(localStorage.getItem('hv7q') || 2), vib: true };
export const G = {
  mode: 'menu', level: 1, room: 0, rooms: 3, rtype: 'fight', seed: 1, train: false, me: 0, paused: false,
  scrap: 0, cores: 0, players: [], enemies: [], bullets: [], drops: [], helpers: [], parts: [], txt: [], obst: [],
  door: false, terms: [], tprog: 0, tdone: false, occ: [-1, -1], queue: 0, left: 0, nid: 1, ev: [], spT: 0,
  msg: null, bg: null, dec: null, t: 0, failT: 0, wave: 0, wT: 0, startLvl: 1, rdyH: false, rdyG: false, hint: 0,
  shake: 0, hurtT: 0, mach: { x: 140, y: 630 }, fps: 60, boss: null
};
export const net = { role: 'solo', ping: 0, off: null, offH: null, rx: 0, tx: 0, rate: 0, code: '' };
let AC, sfxN = 0, NB;
export const sfxReset = () => sfxN = 0;
export function sfx(f, d = .08, type = 'square', v = .04, f2) {
  if (!S.sound || sfxN > 7) return; sfxN++;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, AC.currentTime + d);
    g.gain.value = v; g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
export function boomSnd(v = .12) {
  if (!S.sound || sfxN > 7) return; sfxN++;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * .4, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
    const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = NB; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = v; s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
  } catch (e) { }
}
