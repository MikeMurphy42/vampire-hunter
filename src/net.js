// Peer-to-peer link. Real games use Trystero (free, no server of ours). "local" mode uses a same-device
// BroadcastChannel so I can test the whole host/guest protocol without internet.
import {joinRoom} from 'trystero';

const APP = 'majik-vampire-hunter-v1';
export const makeCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[(Math.random() * c.length) | 0]; return s; };

export function openRoom(code, mode) {
  const handlers = {}, joinFns = [], leaveFns = [];
  let api;
  if (mode === 'local') {
    const me = Math.random().toString(36).slice(2, 9), ch = new BroadcastChannel(APP + code), peers = new Set();
    ch.onmessage = ev => {
      const m = ev.data; if (m.from === me) return;
      if (m.k === 'join') { peers.add(m.from); ch.postMessage({k: 'here', from: me}); joinFns.forEach(f => f(m.from)); }
      else if (m.k === 'here') { if (!peers.has(m.from)) { peers.add(m.from); joinFns.forEach(f => f(m.from)); } }
      else if (m.k === 'bye') { peers.delete(m.from); leaveFns.forEach(f => f(m.from)); }
      else if (m.k === 'msg' && (!m.to || m.to === me)) (handlers[m.a] || []).forEach(f => f(m.d, m.from));
    };
    ch.postMessage({k: 'join', from: me});
    addEventListener('pagehide', () => ch.postMessage({k: 'bye', from: me}));
    api = {id: me, send: (a, d, to) => ch.postMessage({k: 'msg', a, d, to, from: me}), leave: () => { ch.postMessage({k: 'bye', from: me}); ch.close(); }};
  } else {
    const room = joinRoom({appId: APP}, code), acts = {};
    const act = a => acts[a] || (acts[a] = room.makeAction(a)); act('m');
    room.onPeerJoin(id => joinFns.forEach(f => f(id)));
    room.onPeerLeave(id => leaveFns.forEach(f => f(id)));
    api = {
      id: 'me',
      send: (a, d, to) => { const [snd] = act(a); snd(d, to); },
      leave: () => room.leave(),
      _bind: a => { const [, get] = act(a); get((d, from) => (handlers[a] || []).forEach(f => f(d, from))); }
    };
  }
  api.on = (a, f) => { (handlers[a] = handlers[a] || []).push(f); if (api._bind && handlers[a].length === 1) api._bind(a); };
  api.onJoin = f => joinFns.push(f); api.onLeave = f => leaveFns.push(f);
  return api;
}
