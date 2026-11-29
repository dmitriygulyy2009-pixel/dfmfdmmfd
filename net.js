import Peer from 'peerjs';
import { net } from './core.js';

const TURN = { username: 'openrelayproject', credential: 'openrelayproject' };
const CFG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' },
      { urls: 'turn:openrelay.metered.ca:80', ...TURN }, { urls: 'turn:openrelay.metered.ca:443', ...TURN }, { urls: 'turn:openrelay.metered.ca:443?transport=tcp', ...TURN }
    ]
  }
};
// колбэки выставляет игра: data, open, close, error, lost
export const cb = {};
let peer = null, conn = null, beat = 0, wd = 0, lastCode = '';
const now = () => performance.now();

export const connected = () => !!(conn && conn.open);
export function send(o) { try { if (conn && conn.open) { conn.send(o); net.tx++; } } catch (e) { } }
export function leave() {
  clearInterval(beat); clearInterval(wd);
  try { if (conn) { conn.removeAllListeners && conn.removeAllListeners(); conn.close(); } } catch (e) { }
  try { if (peer) peer.destroy(); } catch (e) { }
  conn = null; peer = null; net.role = 'solo'; net.ping = 0; net.off = null; net.offH = null;
}
export function hostRoom() {
  leave(); net.role = 'host';
  const code = String(10000 + Math.floor(Math.random() * 90000)); net.code = code; lastCode = code;
  peer = new Peer('hv7-' + code, CFG);
  peer.on('open', () => cb.hosted && cb.hosted(code));
  peer.on('error', e => { if (e.type === 'unavailable-id') hostRoom(); else cb.error && cb.error('Сеть: ' + e.type); });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  peer.on('connection', c => {
    if (conn && conn.open) { c.on('open', () => c.close()); return; }
    conn = c; wire();
  });
}
export function joinRoom(code) {
  leave(); net.role = 'guest'; net.code = code; lastCode = code;
  peer = new Peer(undefined, CFG);
  peer.on('open', () => connect());
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  peer.on('error', e => { if (e.type === 'peer-unavailable') cb.error && cb.error('Комната не найдена', true); else cb.error && cb.error('Сеть: ' + e.type, true); });
}
function connect() { conn = peer.connect('hv7-' + net.code, { reliable: true, serialization: 'json' }); wire(); }
// попытка переподключения гостя
export function retry() {
  if (net.role !== 'guest' || !peer || peer.destroyed || connected()) return;
  if (peer.disconnected) { try { peer.reconnect(); } catch (e) { } }
  if (peer.open) { try { if (conn) conn.close(); } catch (e) { } connect(); }
}
function wire() {
  const c = conn;
  c.on('open', () => {
    net.rx = now(); net.off = null; net.offH = null; clearInterval(beat); clearInterval(wd);
    beat = setInterval(() => send({ t: 'ping', n: now() }), 1000);
    wd = setInterval(() => { if (conn && conn.open && now() - net.rx > 6000) { try { conn.close(); } catch (e) { } closed(c); } }, 1000);
    cb.open && cb.open();
  });
  c.on('data', m => {
    net.rx = now();
    if (m.t === 'ping') { send({ t: 'pong', n: m.n }); return; }
    if (m.t === 'pong') { const p = now() - m.n; net.ping = net.ping ? net.ping * .7 + p * .3 : p; return; }
    cb.data && cb.data(m);
  });
  c.on('close', () => closed(c)); c.on('error', () => closed(c));
}
function closed(c) {
  if (conn !== c) return; conn = null; clearInterval(beat); clearInterval(wd); net.ping = 0; cb.close && cb.close();
}
