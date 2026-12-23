import Phaser from 'phaser';
import {Sim, ET, ET_KEYS, ATTACKS, ATTACK_ORDER} from './sim.js';
import {openRoom, makeCode} from './net.js';

const Q = new URLSearchParams(location.search);
const NETMODE = Q.get('net') === 'local' ? 'local' : 'p2p';
const A = n => 'assets/' + n + '.webp';
const ATK_COL = ATTACK_ORDER.map(k => ATTACKS[k].col);
const NAMES = ['Mina', 'Van', 'Quincy', 'Lucy', 'Abe', 'Jonathan', 'Renfield', 'Seward'];
const GORE = () => localStorage.getItem('vh_gore') !== '0';

// ------------------------------------------------------------------ BOOT
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const w = this.scale.width, h = this.scale.height;
    const bar = this.add.rectangle(w / 2 - 150, h / 2, 1, 14, 0xc0222f).setOrigin(0, .5);
    this.add.text(w / 2, h / 2 - 30, 'VAMPIRE HUNTER', {fontFamily: 'Georgia, serif', fontSize: '28px', color: '#e8d4d4'}).setOrigin(.5);
    this.load.on('progress', p => bar.width = 300 * p);
    for (let i = 1; i <= 6; i++) this.load.image('hero_cast' + i, A('hero_cast' + i));
    for (let i = 1; i <= 4; i++) this.load.image('hero_dash' + i, A('hero_dash' + i));
    for (const z of ['runner', 'bloater', 'spitter', 'brute', 'nurse', 'riot', 'fireman', 'boss', 'vampire', 'vlord', 'werewolf', 'wraith', 'ghoul', 'bats']) this.load.image('z_' + z, A('z_' + z));
    for (const m of ['vampire', 'vlord', 'werewolf', 'wraith', 'ghoul']) for (const k of ['w1', 'w2', 'w3', 'w4', 'a1', 'a2']) this.load.image('a_' + m + '_' + k, A('a_' + m + '_' + k));
    for (const n of [3, 4, 5, 6, 8]) this.load.image('ground' + n, A('ground' + n));
    for (const n of [1, 2, 3, 4]) this.load.image('splat' + n, A('blood_splat_0' + n));
    this.load.image('pool', A('blood_pool_01')); this.load.image('acidp', A('acid_puddle_01')); this.load.image('logo', A('logo'));
    this.load.image('coin', A('LFF_Icon_coin_v1')); this.load.image('gemI', A('LFF_Icon_xpgem_v1'));
  }
  create() {
    const mk = (key, size, draw) => { const t = this.textures.createCanvas(key, size, size), c = t.getContext(); draw(c, size); t.refresh(); };
    mk('glow', 64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); });
    mk('dot', 16, (c, s) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 1, 0, 7); c.fill(); });
    mk('ring', 128, (c, s) => { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 8, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 14; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 10, 0, 7); c.stroke(); });
    mk('star', 32, (c, s) => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 15, a = i * Math.PI / 4; c.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); });
    mk('shadow', 64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); });
    this.scene.start(Q.get('auto') ? 'Game' : 'Menu', Q.get('auto') ? {mode: Q.get('auto'), code: Q.get('code') || 'TEST'} : {});
  }
}

// ------------------------------------------------------------------ MENU (full menu arrives in step 4)
class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }
  create() {
    const w = this.scale.width, h = this.scale.height;
    this.add.rectangle(0, 0, w, h, 0x0a0710).setOrigin(0);
    this.add.text(w / 2, h * .16, 'VAMPIRE HUNTER', {fontFamily: 'Georgia, serif', fontSize: Math.min(54, w / 9) + 'px', color: '#e8d4d4', stroke: '#6a0d1a', strokeThickness: 6}).setOrigin(.5);
    this.add.text(w / 2, h * .26, 'Phaser rebuild - test build', {fontFamily: 'sans-serif', fontSize: '14px', color: '#9b8a99'}).setOrigin(.5);
    const btn = (y, label, fn) => {
      const b = this.add.rectangle(w / 2, y, Math.min(300, w * .8), 54, 0x2a1020).setStrokeStyle(2, 0xc0222f).setInteractive({useHandCursor: true});
      this.add.text(w / 2, y, label, {fontFamily: 'sans-serif', fontSize: '20px', color: '#fff'}).setOrigin(.5);
      b.on('pointerdown', fn); return b;
    };
    btn(h * .42, 'PLAY  (single player)', () => this.scene.start('Game', {mode: 'single'}));
    btn(h * .54, 'CO-OP: HOST A ROOM', () => this.scene.start('Game', {mode: 'host', code: makeCode()}));
    btn(h * .66, 'CO-OP: JOIN WITH CODE', () => { const c = (prompt('Enter the 4-letter room code') || '').trim().toUpperCase(); if (c) this.scene.start('Game', {mode: 'join', code: c}); });
    this.add.text(w / 2, h * .82, 'WASD / arrows / touch stick = move   Shift or Space = dash   Q = swap magic', {fontFamily: 'sans-serif', fontSize: '13px', color: '#8a7a88', align: 'center', wordWrap: {width: w - 30}}).setOrigin(.5);
  }
}

// ------------------------------------------------------------------ GAME
class Game extends Phaser.Scene {
  constructor() { super('Game'); }
  init(d) { this.cfg = d; }

  create() {
    window.__scene = this; const cfg = this.cfg; this.mode = cfg.mode; this.isHost = cfg.mode !== 'join';
    this.myName = NAMES[(Math.random() * NAMES.length) | 0];
    this.V = {players: new Map(), enemies: new Map(), shots: new Map(), gems: new Map(), puddles: [], t: 0, k: 0, w: 1, n: 0, over: 0};
    this.pid = this.isHost ? 'H' : null; this.snapAcc = 0; this.inAcc = 0; this.acc = 0; this.time0 = 0;
    this.cam = this.cameras.main; this.cam.setBackgroundColor(0x0a0710);
    this.ui = this.cameras.add(0, 0, this.scale.width, this.scale.height); this.ui.setName('ui');
    this.world = this.add.layer(); this.uil = this.add.layer(); this.cam.ignore(this.uil); this.ui.ignore(this.world);
    this.world.setDepth(0);

    this.ground = this.add.tileSprite(0, 0, 100, 100, 'ground4').setOrigin(0).setTint(0x7a7a88); this.world.add(this.ground); this.ground.depth = -1e6;
    this.fxG = this.add.graphics(); this.world.add(this.fxG); this.fxG.depth = 1e7;
    this.barG = this.add.graphics(); this.world.add(this.barG); this.barG.depth = 9e6;
    this.decals = []; this.pops = []; this.lines = []; this.rings = []; this.hooks = []; this.ghosts = [];
    this.makeEmitters(); this.makeHud(); this.makeInput();
    this.dmgText = []; for (let i = 0; i < 40; i++) { const t = this.add.text(0, 0, '', {fontFamily: 'Impact, sans-serif', fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 4}).setOrigin(.5).setVisible(false); this.world.add(t); t.depth = 9.5e6; this.dmgText.push(t); }
    this.vig = this.cam.filters.external.addVignette(.5, .5, .9, .35);
    this.scale.on('resize', () => this.relayout()); this.relayout();

    if (this.isHost) {
      this.sim = new Sim({diff: cfg.diff || 1}); this.sim.addPlayer('H', this.myName); this.pid = 'H';
      if (this.mode === 'host') this.startNet();
    } else this.startNet();
    this.banner(this.mode === 'single' ? 'SURVIVE' : this.mode === 'host' ? 'ROOM CODE  ' + cfg.code : 'CONNECTING...', 3000);
  }

  startNet() {
    const net = this.net = openRoom(this.cfg.code, NETMODE); this.peers = new Map();
    if (this.isHost) {
      net.on('m', (d, from) => {
        if (d.k === 'hi') { let pid = this.peers.get(from); if (!pid) { pid = 'P' + from.slice(0, 5); this.peers.set(from, pid); this.sim.addPlayer(pid, d.n); this.toast(d.n + ' joined'); } net.send('m', {k: 'wel', pid, code: this.cfg.code}, from); }
        else if (d.k === 'in') { const pid = this.peers.get(from); if (pid) this.sim.setInput(pid, d.x, d.y); }
        else if (d.k === 'cmd') { const pid = this.peers.get(from); if (pid) this.sim.cmd(pid, d.c, d.a); }
      });
      net.onLeave(from => { const pid = this.peers.get(from); if (pid) { this.sim.removePlayer(pid); this.peers.delete(from); this.toast('A friend left'); } });
    } else {
      net.on('m', (d) => {
        if (d.k === 'wel') { if (!this.pid) { this.pid = d.pid; this.banner('CONNECTED', 1500); } }
        else if (d.k === 'st') this.applySnap(d.s);
      });
      const hi = () => { if (!this.pid) { net.send('m', {k: 'hi', n: this.myName}); this.time.delayedCall(900, hi); } }; hi();
      this.time.delayedCall(20000, () => { if (!this.pid) this.banner("COULD NOT CONNECT - CHECK THE CODE", 6000); });
    }
  }

  // ---------------- effects setup
  makeEmitters() {
    const E = (tex, cfg) => { const e = this.add.particles(0, 0, tex, Object.assign({emitting: false}, cfg)); this.world.add(e); e.depth = 8e6; return e; };
    this.pBlood = E('dot', {lifespan: {min: 300, max: 800}, speed: {min: 80, max: 330}, scale: {start: .55, end: .1}, gravityY: 600, tint: [0xa01020, 0x7a0a14, 0xc0222f]});
    this.pGoo = E('dot', {lifespan: {min: 400, max: 900}, speed: {min: 60, max: 260}, scale: {start: .6, end: .1}, gravityY: 500, tint: [0x7dff9b, 0x4ac96b]});
    this.pSpark = E('star', {lifespan: {min: 200, max: 450}, speed: {min: 100, max: 380}, scale: {start: .9, end: 0}, blendMode: 'ADD', tint: [0xffffff, 0xfff27a, 0x8fd8ff]});
    this.pFire = E('glow', {lifespan: {min: 300, max: 700}, speed: {min: 30, max: 220}, scale: {start: 1, end: 0}, alpha: {start: .9, end: 0}, blendMode: 'ADD', tint: [0xff8a3d, 0xffd040, 0xff4a20]});
    this.pSmoke = E('glow', {lifespan: {min: 500, max: 1100}, speed: {min: 10, max: 90}, scale: {start: 1.1, end: 2.2}, alpha: {start: .35, end: 0}, tint: 0x222030});
    this.pMagic = E('glow', {lifespan: {min: 200, max: 500}, speed: {min: 20, max: 130}, scale: {start: .5, end: 0}, alpha: {start: .9, end: 0}, blendMode: 'ADD', tint: [0xb58cff, 0x8fd8ff, 0xffffff]});
    this.pBone = E('dot', {lifespan: {min: 300, max: 700}, speed: {min: 60, max: 240}, scale: {start: .3, end: .05}, gravityY: 500, tint: 0xe8dcc8});
  }
  puff(e, x, y, n, cfg) { e.explode(n, x, y); }

  makeHud() {
    const L = this.uil, T = (s, sz = 16, col = '#fff') => { const t = this.add.text(0, 0, s, {fontFamily: 'sans-serif', fontSize: sz + 'px', color: col, stroke: '#000', strokeThickness: 3}); L.add(t); return t; };
    this.hudG = this.add.graphics(); L.add(this.hudG);
    this.tTime = T('0:00', 24).setOrigin(.5, 0); this.tInfo = T('', 14, '#ffd9d9').setOrigin(.5, 0); this.tLv = T('LV 1', 16, '#9fe0ff');
    this.tAtk = T('', 15, '#fff').setOrigin(.5, 1); this.tBan = T('', 34, '#ffe9a8').setOrigin(.5).setAlpha(0); this.tBan.setFontFamily('Georgia, serif').setStroke('#6a0d1a', 6);
    this.tToast = T('', 16, '#fff').setOrigin(.5, 0).setAlpha(0); this.tDash = T('DASH', 15).setOrigin(.5); this.tSwap = T('SWAP', 13).setOrigin(.5);
    this.tAt = ATTACK_ORDER.map(k => T(ATTACKS[k].name.split(' ').pop().slice(0, 4).toUpperCase(), 10).setOrigin(.5, 0));
    this.tOver = T('', 30, '#ff8080').setOrigin(.5).setVisible(false); this.tOver.setAlign('center');
    this.flashR = this.add.rectangle(0, 0, 10, 10, 0xff0000, 0).setOrigin(0); L.add(this.flashR);
  }
  relayout() {
    const w = this.scale.width, h = this.scale.height; this.W = w; this.H = h;
    this.zoom = Phaser.Math.Clamp(Math.min(w, h) / 560, .62, 1.5); this.cam.setZoom(this.zoom);
    this.ui.setSize(w, h); this.ui.setPosition(0, 0); this.flashR.setSize(w, h);
    this.tTime.setPosition(w / 2, 8); this.tInfo.setPosition(w / 2, 38); this.tLv.setPosition(14, 36);
    this.tBan.setPosition(w / 2, h * .3); this.tToast.setPosition(w / 2, 62); this.tOver.setPosition(w / 2, h / 2);
    const touch = this.sys.game.device.input.touch; this.touch = touch;
    this.btnDash = {x: w - 78, y: h - 92, r: 46}; this.btnSwap = {x: w - 160, y: h - 54, r: 30};
    this.tDash.setPosition(this.btnDash.x, this.btnDash.y); this.tSwap.setPosition(this.btnSwap.x, this.btnSwap.y);
    this.tDash.setVisible(touch); this.tSwap.setVisible(touch);
    this.atkY = h - 22; this.tAtk.setPosition(w / 2, h - 54);
    this.tAt.forEach((t, i) => t.setPosition(w / 2 + (i - 2.5) * 52, this.atkY + 6));
  }

  // ---------------- input
  makeInput() {
    const kb = this.input.keyboard; this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT,Q,E,ONE,TWO,THREE,FOUR,FIVE,SIX,G');
    this.stick = null; this.input.addPointer(3);
    kb.on('keydown-SPACE', () => this.doCmd('dash')); kb.on('keydown-SHIFT', () => this.doCmd('dash'));
    kb.on('keydown-Q', () => this.doCmd('swap', -1)); kb.on('keydown-E', () => this.doCmd('swap', 1));
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'].forEach((k, i) => kb.on('keydown-' + k, () => this.doCmd('pick', ATTACK_ORDER[i])));
    kb.on('keydown-G', () => { localStorage.setItem('vh_gore', GORE() ? '0' : '1'); this.toast('Gore ' + (GORE() ? 'ON' : 'OFF')); });
    this.input.on('pointerdown', p => {
      const hit = (b) => Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) < b.r + 10;
      if (this.V.over && this.isHost && p.y > this.H * .6) return this.restart();
      if (this.touch && hit(this.btnDash)) return this.doCmd('dash');
      if (this.touch && hit(this.btnSwap)) return this.doCmd('swap', 1);
      if (p.y > this.H - 50) { const i = Math.round((p.x - this.W / 2) / 52 + 2.5); if (i >= 0 && i < 6) return this.doCmd('pick', ATTACK_ORDER[i]); }
      if (p.x < this.W * .6 && !this.stick) this.stick = {id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y};
    });
    this.input.on('pointermove', p => { if (this.stick && this.stick.id === p.id) { this.stick.x = p.x; this.stick.y = p.y; } });
    const up = p => { if (this.stick && this.stick.id === p.id) this.stick = null; };
    this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
    this.padPrev = {};
  }
  readMove() {
    const k = this.keys; let x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0), y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if (this.stick) { const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, l = Math.hypot(dx, dy); if (l > 8) { const m = Math.min(1, l / 55); x = dx / l * m; y = dy / l * m; } }
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(g => g);
    if (gp) {
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if (Math.hypot(ax, ay) > .2) { x = ax; y = ay; }
      const bt = i => gp.buttons[i] && gp.buttons[i].pressed, pv = this.padPrev;
      if (bt(0) && !pv[0]) this.doCmd('dash'); if (bt(5) && !pv[5]) this.doCmd('swap', 1); if (bt(4) && !pv[4]) this.doCmd('swap', -1); if (bt(3) && !pv[3]) this.doCmd('swap', 1);
      pv[0] = bt(0); pv[5] = bt(5); pv[4] = bt(4); pv[3] = bt(3);
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y];
  }
  doCmd(c, a) {
    if (this.V.over) return;
    if (this.isHost) this.sim.cmd(this.pid, c, a);
    else { if (this.net && this.pid) this.net.send('m', {k: 'cmd', c, a}); this.predictCmd(c, a); }
  }
  predictCmd(c, a) { const me = this.V.players.get(this.pid); if (!me) return; if (c === 'dash' && !me.dashCd) { me.pdash = .2; me.pdashCd = 1.1; } else if (c === 'swap') me.atk = (me.atk + (a || 1) + 6) % 6; else if (c === 'pick') me.atk = ATTACK_ORDER.indexOf(a); }

  restart() { if (!this.isHost) return; const old = this.sim; this.sim = new Sim({diff: old.diff}); this.sim.addPlayer('H', this.myName); this.peers && this.peers.forEach((pid, from) => this.sim.addPlayer(pid, 'Hunter')); for (const m of ['players', 'enemies', 'shots', 'gems']) this.V[m].forEach(o => o.spr && o.spr.destroy()); this.V.players.clear(); this.V.enemies.clear(); this.V.shots.clear(); this.V.gems.clear(); this.tOver.setVisible(false); this.V.over = 0; this.banner('AGAIN', 1200); }

  // ---------------- snapshot -> view
  applySnap(s) {
    const V = this.V; V.t = s.t; V.k = s.k; V.w = s.w; V.n = s.n; V.over = s.o; V.snapAt = this.time.now;
    const seen = new Set();
    for (const a of s.p) { const [id, x, y, hp, max, face, dash, cast, atk, lvl, xp, xpn, dead, dcd, grab, name] = a; seen.add(id); let p = V.players.get(id); if (!p) { p = {id, x, y, tx: x, ty: y, kind: 'p'}; V.players.set(id, p); } Object.assign(p, {tx: x, ty: y, hp, max, face, dash, cast, atk, lvl, xp, xpn, dead, dashCd: dcd, grab, name}); }
    for (const [id, p] of V.players) if (!seen.has(id)) { p.spr && p.spr.destroy(); p.sh && p.sh.destroy(); V.players.delete(id); }
    seen.clear();
    for (const a of s.e) { const [id, ti, x, y, hp, face, hit, aux, stn] = a; seen.add(id); let e = V.enemies.get(id); if (!e) { e = {id, x, y, tx: x, ty: y, type: ET_KEYS[ti], kind: 'e', born: this.time.now}; V.enemies.set(id, e); } e.tx = x; e.ty = y; e.hp = hp; e.face = face; if (hit) e.flash = .1; e.aux = aux; e.stn = stn; }
    for (const [id, e] of V.enemies) if (!seen.has(id)) { e.spr && e.spr.destroy(); e.sh && e.sh.destroy(); V.enemies.delete(id); }
    seen.clear();
    for (const a of s.s) { const [id, k, x, y, vx, vy] = a; seen.add(id); let o = V.shots.get(id); if (!o) { o = {id, k, x, y}; V.shots.set(id, o); } o.tx = x; o.ty = y; o.vx = vx; o.vy = vy; }
    for (const [id, o] of V.shots) if (!seen.has(id)) { o.spr && o.spr.destroy(); V.shots.delete(id); }
    seen.clear();
    for (const a of s.g) { const [id, x, y, v] = a; seen.add(id); let o = V.gems.get(id); if (!o) { o = {id, x, y, v}; V.gems.set(id, o); } o.x += (x - o.x) * .5; o.y += (y - o.y) * .5; o.tx = x; o.ty = y; }
    for (const [id, o] of V.gems) if (!seen.has(id)) { o.spr && o.spr.destroy(); V.gems.delete(id); }
    V.puddles = s.u;
    for (const e of s.ev) this.onEvent(e);
  }

  // ---------------- main loop
  update(time, delta) {
    const dt = Math.min(delta / 1000, .05), V = this.V;
    const [mx, my] = this.readMove();
    if (this.isHost) {
      this.sim.setInput(this.pid, mx, my);
      this.acc += dt; let n = 0; while (this.acc >= 1 / 60 && n++ < 5) { this.sim.step(1 / 60); this.acc -= 1 / 60; }
      this.snapAcc += dt;
      if (this.snapAcc >= 1 / 15) { this.snapAcc = 0; const s = this.sim.snapshot(); this.applySnap(s); if (this.net && this.peers && this.peers.size) this.net.send('m', {k: 'st', s}); }
      const me = this.sim.P(this.pid), vp = V.players.get(this.pid); if (me && vp) { vp.x = me.x; vp.y = me.y; vp.tx = me.x; vp.ty = me.y; vp.hp = me.hp; vp.dash = me.dashT > 0 ? 1 : 0; vp.cast = me.castT > 0 ? 1 : 0; vp.face = me.face; vp.dashCd = Math.round(me.dashCd * 10); }
    } else if (this.net && this.pid) {
      this.inAcc += dt; if (this.inAcc >= 1 / 30) { this.inAcc = 0; this.net.send('m', {k: 'in', x: Math.round(mx * 100) / 100, y: Math.round(my * 100) / 100}); }
      const me = V.players.get(this.pid);   // guess my own movement right away so it feels instant, then ease toward the host's truth
      if (me && !me.dead) {
        if (me.pdash > 0) { me.pdash -= dt; me.px = (me.px ?? me.x) + (me.pdx ?? 1) * 640 * dt; me.py = (me.py ?? me.y) + (me.pdy ?? 0) * 640 * dt; } else { me.px = (me.px ?? me.x) + mx * 235 * dt * (me.grab ? .4 : 1); me.py = (me.py ?? me.y) + my * 235 * dt * (me.grab ? .4 : 1); }
        if (me.pdashCd > 0) me.pdashCd -= dt;
        const ex = me.tx - me.px, ey = me.ty - me.py; if (Math.hypot(ex, ey) > 90) { me.px = me.tx; me.py = me.ty; } else { me.px += ex * Math.min(1, dt * 6); me.py += ey * Math.min(1, dt * 6); }
        me.x = me.px; me.y = me.py;
      }
    }
    // glide everything toward its newest position (the host sends ~15 times a second, we draw 60)
    const k = Math.min(1, dt * 14);
    for (const [id, p] of V.players) if (!(this.isHost && id === this.pid) && !(id === this.pid)) { p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; }
    for (const e of V.enemies.values()) { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; if (e.flash > 0) e.flash -= dt; }
    for (const o of V.shots.values()) { o.x += (o.vx || 0) * dt; o.y += (o.vy || 0) * dt; o.x += (o.tx - o.x) * .25; o.y += (o.ty - o.y) * .25; }
    this.render(time, dt);
  }

  // ---------------- drawing
  sprFor(o, key, h, anchorY = 1) { if (!o.spr) { o.spr = this.add.image(0, 0, key).setOrigin(.5, anchorY); this.world.add(o.spr); o.sh = this.add.image(0, 0, 'shadow'); this.world.add(o.sh); o.sh.depth = -9e5; } return o.spr; }
  render(time, dt) {
    const V = this.V, cam = this.cam, me = V.players.get(this.pid), tm = time / 1000;
    if (me) { const tx = me.x - this.W / 2 / this.zoom + 0, ty = me.y - 40 - this.H / 2 / this.zoom; cam.scrollX += (tx - cam.scrollX) * Math.min(1, dt * 9); cam.scrollY += (ty - cam.scrollY) * Math.min(1, dt * 9); }
    // ground follows the camera so it feels endless
    const vw = this.W / this.zoom + 400, vh = this.H / this.zoom + 400, gx = Math.floor(cam.scrollX / 256) * 256 - 200, gy = Math.floor(cam.scrollY / 256) * 256 - 200;
    this.ground.setPosition(gx, gy).setSize(vw + 256, vh + 256).setTilePosition(0, 0);
    this.ground.setTint(Phaser.Display.Color.GetColor(150 - V.n * .75, 150 - V.n * .8, 165 - V.n * .6));
    // players
    for (const p of V.players.values()) {
      const dead = p.dead, dashing = p.dash || p.pdash > 0, casting = p.cast;
      let key = 'hero_cast1', bob = 0, sx = 1, sy = 1;
      if (dashing) key = 'hero_dash' + (1 + ((tm * 22) | 0) % 4); else if (casting) key = 'hero_cast' + (2 + ((tm * 14) | 0) % 4);
      else { const mv = (p.id === this.pid) && (this.stick || this.keys.A.isDown || this.keys.D.isDown || this.keys.W.isDown || this.keys.S.isDown || this.keys.LEFT.isDown || this.keys.RIGHT.isDown || this.keys.UP.isDown || this.keys.DOWN.isDown) || Math.hypot(p.tx - p.x, p.ty - p.y) > 3; if (mv) { bob = -Math.abs(Math.sin(tm * 13)) * 6; sy = 1 + Math.sin(tm * 26) * .025; sx = 1 - Math.sin(tm * 26) * .02; } }
      const s = this.sprFor(p, key, 130); s.setTexture(key); const sc = 130 / 238 * (dashing ? 1.05 : 1);
      s.setScale(sc * (p.face || 1) * sx, sc * sy).setPosition(p.x, p.y + bob + 6); s.depth = p.y; s.setAlpha(dead ? .25 : 1); s.setAngle(dead ? (p.face || 1) * 80 : 0);
      if (p.hurtFlash > 0) { p.hurtFlash -= dt; s.setTint(0xff8080); } else s.clearTint();
      p.sh.setPosition(p.x, p.y + 4).setScale(1.2, .5); p.sh.depth = -9e5;
      if (dashing && Math.random() < .8) this.pMagic.emitParticleAt(p.x - (p.face || 1) * 20, p.y - 40, 1);
      if (!p.nameT) { p.nameT = this.add.text(0, 0, p.name || '', {fontFamily: 'sans-serif', fontSize: '12px', color: '#fff', stroke: '#000', strokeThickness: 3}).setOrigin(.5); this.world.add(p.nameT); p.nameT.depth = 9e6; }
      p.nameT.setPosition(p.x, p.y - 150).setVisible(V.players.size > 1 && !dead);
    }
    // enemies
    const gore = GORE(); this.barG.clear();
    for (const e of V.enemies.values()) {
      const T = ET[e.type]; let key = T.tex, spd = 1;
      if (T.anim) { const near = me && Math.hypot(me.x - e.x, me.y - e.y) < 62; key = 'a_' + T.anim + '_' + (e.aux ? 'a2' : near ? 'a1' : 'w' + (1 + (((tm * 7) + e.id) | 0) % 4)); }
      const s = this.sprFor(e, key, T.h); s.setTexture(key);
      const th = this.textures.get(key).getSourceImage().height, sc = T.h / th, born = Math.min(1, (this.time.now - e.born) / 250);
      const wob = T.anim ? 0 : Math.sin(tm * 8 + e.id) * 4;
      s.setScale(sc * -(e.face || 1) * (T.anim ? -1 : 1) * 1, sc * (T.anim ? 1 : 1 + Math.abs(Math.sin(tm * 8 + e.id)) * .03)).setPosition(e.x, e.y + 4).setAngle(wob).setAlpha(born * (e.type === 'wraith' ? .6 + Math.sin(tm * 6 + e.id) * .25 : 1));
      s.depth = e.y;
      if (e.flash > 0) { s.setTint(0xffffff); s.setTintMode(Phaser.TintModes.FILL); } else { s.clearTint(); s.setTintMode(Phaser.TintModes.MULTIPLY); if (e.stn) s.setTint(0xaab8ff); }
      e.sh.setPosition(e.x, e.y + 2).setScale(T.r / 14, T.r / 30); e.sh.depth = -9e5;
      if (e.hp < 100 && (e.type === 'boss' || T.hp > 200 || e.hp < 60)) { const w = Math.max(30, T.r * 2), y = e.y - T.h - 6; this.barG.fillStyle(0x000000, .7).fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6); this.barG.fillStyle(e.type === 'boss' ? 0xff3050 : 0xd8d8d8, 1).fillRect(e.x - w / 2, y, w * e.hp / 100, 4); }
    }
    // shots
    for (const o of V.shots.values()) {
      const col = o.k === 0 ? 0x8fd8ff : o.k === 1 ? 0xff8a3d : 0x7dff9b, big = o.k === 1 ? 1.6 : 1;
      if (!o.spr) { o.spr = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD); this.world.add(o.spr); }
      o.spr.setPosition(o.x, o.y).setTint(col).setScale(.9 * big + Math.sin(tm * 30) * .08); o.spr.depth = o.y + 100;
      (o.k === 1 ? this.pFire : o.k === 0 ? this.pMagic : this.pGoo).emitParticleAt(o.x, o.y, 1);
    }
    // gems
    for (const g of V.gems.values()) { if (!g.spr) { g.spr = this.add.image(0, 0, 'gemI').setScale(.2); this.world.add(g.spr); } g.spr.setPosition(g.x, g.y - 8 + Math.sin(tm * 5 + g.id) * 3); g.spr.depth = g.y; }
    // puddles
    const fg = this.fxG; fg.clear();
    for (const u of V.puddles) { fg.fillStyle(0x3ecf5a, .35).fillEllipse(u[0], u[1], u[2] * 2, u[2] * 1.1); fg.lineStyle(2, 0x9bff9b, .5).strokeEllipse(u[0], u[1], u[2] * 2 - 6, u[2] * 1.1 - 4); }
    // lightning lines, hooks, rings
    for (let i = this.lines.length - 1; i >= 0; i--) { const L = this.lines[i]; L.t -= dt; if (L.t <= 0) { this.lines.splice(i, 1); continue; } this.bolt(fg, L.pts, L.col, L.t / L.max, L.w || 3); }
    for (let i = this.hooks.length - 1; i >= 0; i--) { const H = this.hooks[i]; H.t -= dt; if (H.t <= 0) { this.hooks.splice(i, 1); continue; } const gr = V.enemies.get(H.id); const x0 = gr ? gr.x : H.x, y0 = gr ? gr.y - 60 : H.y; fg.lineStyle(5, 0xd8c8a0, 1).lineBetween(x0, y0, H.tx, H.ty); fg.fillStyle(0xd8c8a0, 1).fillCircle(H.tx, H.ty, 7); }
    for (const p of V.players.values()) if (p.grab) { const g = V.enemies.get(p.grab); if (g) fg.lineStyle(5, 0xd8c8a0, 1).lineBetween(g.x, g.y - 60, p.x, p.y - 40); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const R = this.rings[i]; R.t += dt; const u = R.t / R.d; if (u >= 1) { R.s.destroy(); this.rings.splice(i, 1); continue; } const sc = R.from + (R.to - R.from) * (R.ease ? 1 - (1 - u) * (1 - u) : u); R.s.setScale(sc).setAlpha((1 - u) * (R.a || 1)); }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const G = this.ghosts[i]; G.t += dt; const u = G.t / 3; if (u >= 1) { G.s.destroy(); this.ghosts.splice(i, 1); continue; } G.s.setAlpha(u < .6 ? 1 : 1 - (u - .6) / .4); }
    this.world.queueDepthSort();
    // vignette: darker at night, red pulse when hurt
    this.vig.strength = .32 + V.n / 100 * .5; this.vig.radius = .95 - V.n / 100 * .25;
    this.drawHud(time, dt);
  }
  bolt(g, pts, col, a, w) {
    for (let pass = 0; pass < 2; pass++) { g.lineStyle(pass ? w : w * 3, pass ? 0xffffff : col, pass ? a : a * .4); g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) { const a0 = pts[i - 1], b = pts[i], n = 5; for (let j = 1; j <= n; j++) { const u = j / n, jx = j < n ? (Math.random() - .5) * 24 : 0, jy = j < n ? (Math.random() - .5) * 24 : 0; g.lineTo(a0.x + (b.x - a0.x) * u + jx, a0.y + (b.y - a0.y) * u + jy); } } g.strokePath(); }
  }

  drawHud(time, dt) {
    const V = this.V, me = V.players.get(this.pid), g = this.hudG, W = this.W, H = this.H; g.clear();
    const mm = Math.floor(V.t / 60), ss = Math.floor(V.t % 60);
    this.tTime.setText(mm + ':' + String(ss).padStart(2, '0'));
    const sec = V.t % 210; this.tInfo.setText('WAVE ' + V.w + '   KILLS ' + V.k + (V.n > 40 ? '   NIGHT' : '') + (this.cfg.code && this.mode !== 'single' ? '   ROOM ' + this.cfg.code : ''));
    if (me) {
      g.fillStyle(0x000000, .6).fillRoundedRect(10, 10, 170, 18, 5); g.fillStyle(0xc0222f, 1).fillRoundedRect(12, 12, 166 * Math.max(0, me.hp) / me.max, 14, 4);
      g.fillStyle(0x000000, .6).fillRoundedRect(10, 30 + 20, 170, 7, 3); g.fillStyle(0x5ad2ff, 1).fillRoundedRect(11, 51, 168 * Math.min(1, me.xp / me.xpn), 5, 2);
      this.tLv.setText('LV ' + me.lvl).setPosition(14, 30);
      // attack bar
      for (let i = 0; i < 6; i++) {
        const x = W / 2 + (i - 2.5) * 52, y = this.atkY - 10, sel = me.atk === i, col = ATK_COL[i];
        g.fillStyle(0x000000, .55).fillRoundedRect(x - 22, y - 14, 44, 28, 6);
        g.lineStyle(sel ? 3 : 1, sel ? col : 0x555555, 1).strokeRoundedRect(x - 22, y - 14, 44, 28, 6);
        g.fillStyle(col, sel ? 1 : .55).fillCircle(x, y, 7);
        this.tAt[i].setAlpha(sel ? 1 : .6);
      }
      this.tAtk.setText(ATTACKS[ATTACK_ORDER[me.atk]].name);
      if (this.touch) {
        const d = this.btnDash, ready = !me.dashCd; g.fillStyle(0xffffff, ready ? .22 : .08).fillCircle(d.x, d.y, d.r); g.lineStyle(3, 0xffffff, ready ? .8 : .3).strokeCircle(d.x, d.y, d.r);
        const s = this.btnSwap; g.fillStyle(0xffffff, .18).fillCircle(s.x, s.y, s.r); g.lineStyle(2, 0xffffff, .6).strokeCircle(s.x, s.y, s.r);
        if (this.stick) { g.lineStyle(3, 0xffffff, .35).strokeCircle(this.stick.ox, this.stick.oy, 55); const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, l = Math.min(55, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); g.fillStyle(0xffffff, .5).fillCircle(this.stick.ox + Math.cos(a) * l, this.stick.oy + Math.sin(a) * l, 22); }
      }
    }
    if (this.tBan.alpha > 0) this.tBan.setAlpha(Math.max(0, this.tBan.alpha - dt * .7));
    if (this.tToast.alpha > 0) this.tToast.setAlpha(Math.max(0, this.tToast.alpha - dt * .5));
    if (this.flashR.alpha > 0) this.flashR.setAlpha(Math.max(0, this.flashR.alpha - dt * 1.8));
    if (V.over) this.tOver.setText('YOU HAVE FALLEN\n' + V.k + ' kills - ' + mm + ':' + String(ss).padStart(2, '0') + '\n\n' + (this.isHost ? 'TAP LOWER HALF TO PLAY AGAIN' : 'WAITING FOR HOST')).setVisible(true);
  }
  banner(s, ms) { this.tBan.setText(s).setAlpha(1); }
  toast(s) { this.tToast.setText(s).setAlpha(1); }

  // ---------------- events from the host -> effects
  popText(x, y, s, col, size) { const t = this.dmgText.find(q => !q.visible); if (!t) return; t.setText(s).setColor(col).setFontSize(size).setPosition(x + (Math.random() - .5) * 20, y).setVisible(true).setAlpha(1).setScale(1.5); this.tweens.add({targets: t, y: y - 50, scale: 1, alpha: 0, duration: 650, ease: 'Cubic.out', onComplete: () => t.setVisible(false)}); }
  ring(x, y, col, from, to, dur, tex = 'ring', blend = true, a = 1, ease = true) { const s = this.add.image(x, y, tex).setTint(col).setScale(from); if (blend) s.setBlendMode(Phaser.BlendModes.ADD); this.world.add(s); s.depth = 7e6; this.rings.push({s, t: 0, d: dur, from, to, a, ease}); }
  decal(x, y, key, tint) { if (this.decals.length > 70) this.decals.shift().destroy(); const d = this.add.image(x, y, key).setScale(.3 + Math.random() * .25).setAngle(Math.random() * 360).setAlpha(.8).setTint(tint || 0xffffff); this.world.add(d); d.depth = -5e5 + this.decals.length; this.decals.push(d); }
  onEvent(e) {
    const V = this.V, gore = GORE();
    switch (e.t) {
      case 'hit': {
        this.popText(e.x, e.y - 30, String(e.d), e.c ? '#ffe45a' : '#ffffff', e.c ? 30 : 20);
        this.pSpark.explode(e.c ? 8 : 4, e.x, e.y); if (gore) this.pBlood.explode(e.c ? 8 : 4, e.x, e.y);
        if (e.c) this.cam.shake(70, .004); break; }
      case 'die': {
        const T = ET[e.ty], pos = [e.x, e.y - T.h * .4];
        if (gore) { this.pBlood.explode(14, pos[0], pos[1]); this.pBone.explode(5, pos[0], pos[1]); this.decal(e.x, e.y, 'splat' + (1 + (Math.random() * 4 | 0)), 0xcc4444); } else this.pSmoke.explode(6, pos[0], pos[1]);
        if (e.ty === 'spitter' || e.ty === 'boomer') this.pGoo.explode(14, pos[0], pos[1]);
        // body falls over and fades
        const key = T.anim ? 'a_' + T.anim + '_w1' : T.tex, g = this.add.image(e.x, e.y + 4, key).setOrigin(.5, 1); const th = this.textures.get(key).getSourceImage().height, sc = T.h / th; g.setScale(sc * -(e.f || 1) * (T.anim ? -1 : 1), sc); g.depth = e.y; this.world.add(g);
        this.tweens.add({targets: g, angle: (e.f || 1) * 88, y: e.y + 10, scaleY: sc * .8, duration: 260, ease: 'Quad.in'}); this.ghosts.push({s: g, t: 0}); break; }
      case 'cast': {
        const col = ATK_COL[ATTACK_ORDER.indexOf(e.a)] || 0xffffff; this.pMagic.setParticleTint && 0; this.pMagic.explode(6, e.x, e.y);
        const s = this.add.image(e.x, e.y, 'glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(.3); this.world.add(s); s.depth = 7e6; this.tweens.add({targets: s, scale: 1.2, alpha: 0, duration: 180, onComplete: () => s.destroy()});
        const p = V.players.get(e.p); if (p) p.cast = 1; break; }
      case 'arc': this.lines.push({pts: e.pts, col: e.col, t: .2, max: .2, w: 3}); for (const q of e.pts.slice(1)) this.pSpark.explode(3, q.x, q.y); this.cam.shake(60, .003); break;
      case 'strike': { const y0 = e.y - 900, pts = [{x: e.x + 40, y: y0}, {x: e.x - 30, y: y0 + 300}, {x: e.x + 20, y: y0 + 600}, {x: e.x, y: e.y}]; this.lines.push({pts, col: 0xbfd6ff, t: .3, max: .3, w: 5}); this.flashR.setFillStyle(0xdde8ff, 1).setAlpha(.35); break; }
      case 'strikehit': this.ring(e.x, e.y, 0xbfd6ff, .2, 1, .35); this.pSpark.explode(18, e.x, e.y); this.cam.shake(160, .008); break;
      case 'implo': this.ring(e.x, e.y, 0xb58cff, 2.6, .2, .6, 'ring', true, 1, false); this.pMagic.explode(20, e.x, e.y); break;
      case 'boom': {
        const col = e.col || 0xff8a3d, sc = (e.r || 100) / 55; this.ring(e.x, e.y, col, .2, sc, .4); this.ring(e.x, e.y, 0xffffff, .1, sc * .7, .25);
        this.pFire.explode(24, e.x, e.y); this.pSmoke.explode(8, e.x, e.y); if (gore) this.decal(e.x, e.y, 'pool', 0x333333); this.cam.shake(180, Math.min(.02, .004 + e.r / 12000)); break; }
      case 'hurt': { const p = V.players.get(e.p); if (p) p.hurtFlash = .2; if (e.p === this.pid) { this.flashR.setFillStyle(0xff0000, 1).setAlpha(.32); this.cam.shake(140, .008); } this.popText(e.x, e.y - 100, '-' + e.d, '#ff6060', 22); break; }
      case 'pdie': this.pBlood.explode(30, e.x, e.y - 40); this.cam.shake(300, .012); this.banner(e.p === this.pid ? 'YOU FELL' : 'A HUNTER FELL', 2000); break;
      case 'lunge': { const q = V.enemies.get(e.id); if (q) this.pSmoke.explode(4, q.x, q.y); break; }
      case 'spit': this.pGoo.explode(6, e.x, e.y); break;
      case 'acid': this.pGoo.explode(12, e.x, e.y); this.decal(e.x, e.y, 'acid' + 'p', 0x88ff88); break;
      case 'hook': this.hooks.push({id: e.id, x: e.x, y: e.y, tx: e.tx, ty: e.ty, t: .4}); break;
      case 'free': this.pSpark.explode(10, e.x, e.y - 40); this.toast('BROKE FREE'); break;
      case 'dash': this.ring(e.x, e.y - 30, 0xb58cff, .3, 1.2, .25); break;
      case 'lvl': this.ring(e.x, e.y - 40, 0x5ad2ff, .3, 2.2, .6); this.pSpark.explode(24, e.x, e.y - 50); if (e.p === this.pid) this.banner('LEVEL ' + e.l, 1200); break;
      case 'boss': this.banner('A VAMPIRE LORD APPROACHES', 3000); this.cam.shake(500, .006); break;
      case 'bossdie': this.pBlood.explode(60, e.x, e.y - 80); this.pFire.explode(40, e.x, e.y - 80); this.banner('THE LORD IS DEAD', 3000); this.cam.shake(600, .02); break;
      case 'over': break;
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#0a0710', scene: [Boot, Menu, Game],
  scale: {mode: Phaser.Scale.RESIZE, width: '100%', height: '100%'},
  render: {antialias: true, powerPreference: 'high-performance'}, input: {gamepad: false, touch: {capture: true}},
  fps: {target: 60, smoothStep: true}
});
window.__VH = {Sim};
