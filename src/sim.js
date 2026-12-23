// VAMPIRE HUNTER - game simulation. No graphics in here, so the same code can run on the host's
// phone/PC while friends only draw what the host sends. Single player = host with one local player.

export const ATTACKS = {
  bolt:      {name: 'Magic Bolt', cd: .42, col: 0x8fd8ff},
  voltage:   {name: 'Voltage',    cd: 1.0, col: 0xfff27a},
  lightning: {name: 'Lightning',  cd: 1.5, col: 0xbfd6ff},
  fireball:  {name: 'Fireball',   cd: 1.3, col: 0xff8a3d},
  implosion: {name: 'Implosion',  cd: 4.2, col: 0xb58cff},
  explosion: {name: 'Explosion',  cd: 2.6, col: 0xff5a3a}
};
export const ATTACK_ORDER = ['bolt', 'voltage', 'lightning', 'fireball', 'implosion', 'explosion'];

// type table. tex = picture key, h = drawn height, hp/spd/dmg/r = health, speed, touch damage, body radius
export const ET = {
  zombie:   {hp: 34,  spd: 52,  dmg: 8,  r: 17, h: 96,  xp: 1, tex: 'z_nurse'},
  runner:   {hp: 22,  spd: 105, dmg: 6,  r: 15, h: 90,  xp: 1, tex: 'z_runner'},
  riot:     {hp: 120, spd: 40,  dmg: 12, r: 22, h: 108, xp: 3, tex: 'z_riot'},
  brute:    {hp: 260, spd: 46,  dmg: 18, r: 28, h: 130, xp: 6, tex: 'z_brute'},
  vampire:  {hp: 70,  spd: 70,  dmg: 11, r: 16, h: 104, xp: 3, anim: 'vampire'},
  vlord:    {hp: 340, spd: 60,  dmg: 18, r: 22, h: 130, xp: 12, anim: 'vlord'},
  werewolf: {hp: 220, spd: 85,  dmg: 16, r: 24, h: 128, xp: 9, anim: 'werewolf'},
  wraith:   {hp: 60,  spd: 78,  dmg: 9,  r: 16, h: 108, xp: 3, anim: 'wraith'},
  ghoul:    {hp: 40,  spd: 120, dmg: 7,  r: 14, h: 92,  xp: 2, anim: 'ghoul'},
  boomer:   {hp: 70,  spd: 38,  dmg: 0,  r: 24, h: 104, xp: 3, tex: 'z_bloater'},
  grabber:  {hp: 90,  spd: 46,  dmg: 6,  r: 18, h: 100, xp: 4, tex: 'z_fireman'},
  spitter:  {hp: 48,  spd: 44,  dmg: 5,  r: 16, h: 98,  xp: 3, tex: 'z_spitter'},
  boss:     {hp: 2600, spd: 52, dmg: 28, r: 44, h: 190, xp: 60, tex: 'z_boss'}
};
export const ET_KEYS = Object.keys(ET);

const D2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const rnd = (a, b) => a + Math.random() * (b - a);

export class Sim {
  constructor(opts = {}) {
    this.diff = opts.diff || 1;          // 0.7 easy .. 1 normal .. 1.5 hard (host picks)
    this.players = [];                    // {id,x,y,...}
    this.enemies = []; this.shots = []; this.gems = []; this.puddles = []; this.timers = [];
    this.ev = [];                         // things that happened this tick (hits, casts, deaths) for effects
    this.t = 0; this.nextId = 1; this.kills = 0; this.over = false; this.wave = 1;
    this.spawnAcc = 0; this.bossAt = 180;
    this.grid = new Map();
  }
  id() { return this.nextId++; }

  addPlayer(pid, name) {
    const p = {id: pid, name: name || 'Hunter', x: rnd(-40, 40), y: rnd(-40, 40), vx: 0, vy: 0, hp: 100, max: 100, face: 1,
      mx: 0, my: 0, dashT: 0, dashCd: 0, dashX: 1, dashY: 0, atk: 'bolt', cds: {}, castT: 0, xp: 0, lvl: 1, xpNext: 6,
      dead: false, hurtT: 0, grabbedBy: 0, dmgMul: 1, speed: 235, mag: 110, kills: 0};
    this.players.push(p); return p;
  }
  removePlayer(pid) { this.players = this.players.filter(p => p.id !== pid); }
  P(pid) { return this.players.find(p => p.id === pid); }
  setInput(pid, mx, my) { const p = this.P(pid); if (p) { const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } p.mx = mx; p.my = my; } }
  cmd(pid, c, arg) {
    const p = this.P(pid); if (!p || p.dead) return;
    if (c === 'dash' && p.dashCd <= 0) {
      let dx = p.mx, dy = p.my; if (!dx && !dy) { dx = p.face; dy = 0; }
      const l = Math.hypot(dx, dy) || 1; p.dashX = dx / l; p.dashY = dy / l; p.dashT = .2; p.dashCd = 1.1;
      if (p.grabbedBy) { p.grabbedBy = 0; this.ev.push({t: 'free', x: p.x, y: p.y}); }
      this.ev.push({t: 'dash', x: p.x, y: p.y, p: p.id});
    } else if (c === 'swap') {
      const i = ATTACK_ORDER.indexOf(p.atk); p.atk = ATTACK_ORDER[(i + (arg || 1) + ATTACK_ORDER.length) % ATTACK_ORDER.length];
    } else if (c === 'pick' && ATTACK_ORDER.includes(arg)) p.atk = arg;
  }

  // ---------- spawning ----------
  night() { const c = (this.t % 210); return c > 120 ? Math.min(1, (c - 120) / 12, (210 - c) / 12) : 0; }
  pickType() {
    const m = this.t / 60, r = Math.random();
    const w = [['zombie', 10], ['runner', m > .4 ? 4 : 0], ['vampire', m > 1 ? 5 : 0], ['spitter', m > 1.2 ? 2.5 : 0], ['boomer', m > 1.5 ? 2 : 0],
      ['ghoul', m > 2 ? 3 : 0], ['grabber', m > 2.2 ? 2 : 0], ['riot', m > 2.5 ? 2.5 : 0], ['wraith', m > 3 ? 2.5 : 0], ['brute', m > 3.5 ? 2 : 0],
      ['werewolf', m > 4.5 ? 2 : 0], ['vlord', m > 5.5 ? 1.5 : 0]];
    if (this.night() > .3) { w[2][1] *= 2; w[0][1] *= .7; }
    let tot = 0; for (const x of w) tot += x[1]; let a = r * tot;
    for (const x of w) { a -= x[1]; if (a <= 0) return x[0]; } return 'zombie';
  }
  spawn(type, x, y, hpMul = 1) {
    const T = ET[type], m = this.t / 60;
    const e = {id: this.id(), type, x, y, vx: 0, vy: 0, hp: 0, max: 0, spd: T.spd * (1 + m * .012) * rnd(.92, 1.08), cd: rnd(1, 3), st: 0, stT: 0, burn: 0, hitT: 0, face: 1, kx: 0, ky: 0, aux: 0};
    e.max = e.hp = Math.round(T.hp * hpMul * this.diff * (1 + m * .22));
    this.enemies.push(e); return e;
  }
  alive() { return this.players.filter(p => !p.dead); }

  // ---------- main tick ----------
  step(dt) {
    if (this.over) return;
    this.t += dt;
    const al = this.alive();
    if (!al.length) { this.over = true; this.ev.push({t: 'over'}); return; }
    this.wave = 1 + Math.floor(this.t / 60);
    // spawn: calm start, climbing, more at night. Max count keeps phones smooth.
    const cap = 170 + al.length * 40, m = this.t / 60;
    const calm = this.t < 12 ? 0 : 1;
    const rate = calm * (.9 + m * .55) * (1 + this.night() * .9) * (.8 + al.length * .35) * (this.diff > 1 ? 1.15 : 1); // per second
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1 && this.enemies.length < cap) {
      this.spawnAcc -= 1; const p = al[(Math.random() * al.length) | 0], a = Math.random() * 6.283, d = rnd(640, 820);
      const ty = this.pickType();
      this.spawn(ty, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      if (ty === 'runner' && Math.random() < .5) this.spawn('runner', p.x + Math.cos(a) * d + 30, p.y + Math.sin(a) * d);
    }
    if (this.spawnAcc > 4) this.spawnAcc = 4;
    if (this.t > this.bossAt) { this.bossAt += 240; const p = al[0], a = Math.random() * 6.283; this.spawn('boss', p.x + Math.cos(a) * 760, p.y + Math.sin(a) * 760, 1 + this.players.length * .5); this.ev.push({t: 'boss'}); }

    this.buildGrid();
    for (const p of this.players) this.stepPlayer(p, dt);
    this.stepEnemies(dt, al);
    this.stepShots(dt);
    this.stepTimers(dt);
    this.stepGems(dt, al);
    this.stepPuddles(dt, al);
  }

  buildGrid() {
    this.grid.clear();
    for (const e of this.enemies) { const k = ((e.x / 80) | 0) * 100003 + ((e.y / 80) | 0); let c = this.grid.get(k); if (!c) this.grid.set(k, c = []); c.push(e); }
  }
  near(x, y, r, fn) {
    const x0 = Math.floor((x - r) / 80), x1 = Math.floor((x + r) / 80), y0 = Math.floor((y - r) / 80), y1 = Math.floor((y + r) / 80), r2 = r * r;
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const c = this.grid.get(gx * 100003 + gy); if (!c) continue; for (const e of c) if (e.hp > 0 && D2(e.x, e.y, x, y) <= (r + ET[e.type].r) ** 2) fn(e); }
  }
  closest(x, y, maxR, skip) {
    let best = null, bd = maxR * maxR;
    for (const e of this.enemies) { if (e.hp <= 0 || (skip && skip.has(e.id))) continue; const d = D2(e.x, e.y, x, y); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  stepPlayer(p, dt) {
    if (p.dead) return;
    p.hurtT = Math.max(0, p.hurtT - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.castT = Math.max(0, p.castT - dt);
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
    if (p.dashT > 0) { p.dashT -= dt; p.x += p.dashX * 640 * dt; p.y += p.dashY * 640 * dt; }
    else {
      let sp = p.speed * (p.grabbedBy ? .4 : 1);
      p.x += p.mx * sp * dt; p.y += p.my * sp * dt;
      if (Math.abs(p.mx) > .1) p.face = p.mx > 0 ? 1 : -1;
    }
    const g = p.grabbedBy && this.enemies.find(e => e.id === p.grabbedBy && e.hp > 0);
    if (p.grabbedBy && !g) p.grabbedBy = 0;
    if (g) { const dx = g.x - p.x, dy = g.y - p.y, l = Math.hypot(dx, dy) || 1; if (l > 46) { p.x += dx / l * 170 * dt; p.y += dy / l * 170 * dt; } else this.hurt(p, 6 * dt, g); }
    // auto-cast the chosen main attack at the closest enemy
    const A = p.atk;
    if (!(p.cds[A] > 0)) {
      const tg = this.closest(p.x, p.y, 640);
      if (tg) { p.cds[A] = ATTACKS[A].cd * (p.cdMul || 1); this.cast(p, A, tg); }
    }
  }

  dmgOf(p, base) { const crit = Math.random() < .08; return [Math.round(base * p.dmgMul * (crit ? 2 : 1)), crit]; }
  hitEnemy(e, dmg, crit, from, kind, kb = 0, kx = 0, ky = 0) {
    if (e.hp <= 0) return;
    e.hp -= dmg; e.hitT = .12; this.ev.push({t: 'hit', x: e.x, y: e.y - ET[e.type].h * .5, d: dmg, c: crit ? 1 : 0, k: kind});
    if (kb) { e.kx += kx * kb; e.ky += ky * kb; }
    if (e.hp <= 0) this.kill(e, from);
  }
  kill(e, from) {
    const T = ET[e.type]; this.kills++; if (from) from.kills++;
    this.ev.push({t: 'die', x: e.x, y: e.y, ty: e.type, f: e.face});
    this.gems.push({id: this.id(), x: e.x + rnd(-10, 10), y: e.y + rnd(-10, 10), v: T.xp});
    if (e.type === 'boomer') this.boom(e.x, e.y, 120, 26, e);
    if (e.type === 'spitter') this.puddles.push({x: e.x, y: e.y, r: 46, life: 3});
    if (e.type === 'boss') { for (let i = 0; i < 12; i++) this.gems.push({id: this.id(), x: e.x + rnd(-80, 80), y: e.y + rnd(-80, 80), v: 8}); this.ev.push({t: 'bossdie', x: e.x, y: e.y}); }
  }
  boom(x, y, r, dmg, src) {
    this.ev.push({t: 'boom', x, y, r});
    for (const p of this.alive()) if (D2(p.x, p.y, x, y) < (r + 14) ** 2) this.hurt(p, dmg, src);
    // goo from a boomer also chain-blasts neighbours
    this.near(x, y, r, e => { if (e !== src) this.hitEnemy(e, 24, false, null, 'boom', 260, (e.x - x) / (Math.hypot(e.x - x, e.y - y) || 1), (e.y - y) / (Math.hypot(e.x - x, e.y - y) || 1)); });
  }
  hurt(p, d, src) {
    if (p.dead || p.dashT > 0) return;
    if (d < 1 && !p.grabbedBy) { p.hp -= d; } else {
      if (p.hurtT > 0 && d >= 1 && !(src && src.type === 'boomer')) return;
      p.hp -= d; if (d >= 1) { p.hurtT = .5; this.ev.push({t: 'hurt', p: p.id, x: p.x, y: p.y, d: Math.round(d)}); }
    }
    if (p.hp <= 0) { p.hp = 0; p.dead = true; this.ev.push({t: 'pdie', p: p.id, x: p.x, y: p.y}); }
  }

  // ---------- main attacks ----------
  cast(p, A, tg) {
    p.castT = .3; p.face = tg.x >= p.x ? 1 : -1;
    const ang = Math.atan2(tg.y - p.y, tg.x - p.x), ox = p.x + p.face * 22, oy = p.y - 54;
    this.ev.push({t: 'cast', p: p.id, a: A, x: ox, y: oy, ang});
    if (A === 'bolt') {
      const [d, c] = this.dmgOf(p, 15); const a2 = Math.atan2(tg.y - oy, tg.x - ox);
      this.shots.push({id: this.id(), k: 'bolt', x: ox, y: oy, vx: Math.cos(a2) * 640, vy: Math.sin(a2) * 640, d, c, life: 1.3, own: p.id, pierce: 0, tgt: tg.id, hit: new Set()});
    } else if (A === 'fireball') {
      const [d, c] = this.dmgOf(p, 30); const a2 = Math.atan2(tg.y - oy, tg.x - ox);
      this.shots.push({id: this.id(), k: 'fire', x: ox, y: oy, vx: Math.cos(a2) * 340, vy: Math.sin(a2) * 340, d, c, life: 1.8, own: p.id, pierce: 0, hit: new Set()});
    } else if (A === 'voltage') {
      const seen = new Set(), pts = [{x: ox, y: oy}]; let cur = tg, dmg = 20;
      for (let i = 0; i < 5 && cur; i++) {
        seen.add(cur.id); const [d, c] = this.dmgOf(p, dmg); this.hitEnemy(cur, d, c, p, 'volt'); pts.push({x: cur.x, y: cur.y - ET[cur.type].h * .45});
        dmg *= .85; let nx = null, bd = 230 * 230; for (const e of this.enemies) { if (e.hp <= 0 || seen.has(e.id)) continue; const q = D2(e.x, e.y, cur.x, cur.y); if (q < bd) { bd = q; nx = e; } } cur = nx;
      }
      this.ev.push({t: 'arc', pts, col: ATTACKS.voltage.col});
    } else if (A === 'lightning') {
      this.ev.push({t: 'strike', x: tg.x, y: tg.y});
      this.timers.push({t: .18, f: () => { this.ev.push({t: 'strikehit', x: tg.x, y: tg.y}); this.near(tg.x, tg.y, 74, e => { const [d, c] = this.dmgOf(p, 36); this.hitEnemy(e, d, c, p, 'light'); e.st = 1; e.stT = .7; }); }});
    } else if (A === 'implosion') {
      const x = tg.x, y = tg.y; this.ev.push({t: 'implo', x, y});
      this.timers.push({t: .15, dur: .55, f: (k) => { this.near(x, y, 300, e => { const dx = x - e.x, dy = y - e.y, l = Math.hypot(dx, dy) || 1; if (l > 18) { e.x += dx / l * 520 * k; e.y += dy / l * 520 * k; } }); }, tick: true});
      this.timers.push({t: .75, f: () => { this.ev.push({t: 'boom', x, y, r: 100, col: 0xb58cff}); this.near(x, y, 100, e => { const [d, c] = this.dmgOf(p, 46); this.hitEnemy(e, d, c, p, 'implo'); }); }});
    } else if (A === 'explosion') {
      this.ev.push({t: 'boom', x: p.x, y: p.y - 30, r: 180, col: 0xff5a3a});
      this.near(p.x, p.y, 180, e => { const dx = e.x - p.x, dy = e.y - p.y, l = Math.hypot(dx, dy) || 1; const [d, c] = this.dmgOf(p, 42); this.hitEnemy(e, d, c, p, 'boom', 360, dx / l, dy / l); });
    }
  }
  explodeFire(s, x, y) {
    const p = this.P(s.own) || {dmgMul: 1, kills: 0};
    this.ev.push({t: 'boom', x, y, r: 100, col: 0xff8a3d});
    this.near(x, y, 100, e => { this.hitEnemy(e, s.d, s.c, p, 'fire'); e.burn = 3; });
  }

  stepShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.life -= dt;
      if (s.k === 'acid') { // enemy glob
        s.x += s.vx * dt; s.y += s.vy * dt;
        let hitP = false; for (const p of this.alive()) if (D2(p.x, p.y - 40, s.x, s.y) < 28 * 28) { this.hurt(p, 9, null); hitP = true; }
        if (hitP || s.life <= 0) { this.puddles.push({x: s.x, y: s.y, r: 50, life: 3.5}); this.ev.push({t: 'acid', x: s.x, y: s.y}); this.shots.splice(i, 1); }
        continue;
      }
      if (s.k === 'bolt' && s.tgt) { const t = this.enemies.find(e => e.id === s.tgt && e.hp > 0); if (t) { const a = Math.atan2(t.y - ET[t.type].h * .45 - s.y, t.x - s.x), sp = Math.hypot(s.vx, s.vy), ca = Math.atan2(s.vy, s.vx); let da = a - ca; while (da > 3.14) da -= 6.283; while (da < -3.14) da += 6.283; const na = ca + Math.max(-6 * dt, Math.min(6 * dt, da)); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; } }
      s.x += s.vx * dt; s.y += s.vy * dt;
      let hit = null;
      this.near(s.x, s.y + 40, 14, e => { if (!hit && !s.hit.has(e.id)) hit = e; });
      if (hit) {
        s.hit.add(hit.id);
        if (s.k === 'fire') { this.explodeFire(s, s.x, s.y); s.life = 0; }
        else { const dx = s.vx, dy = s.vy, l = Math.hypot(dx, dy) || 1; this.hitEnemy(hit, s.d, s.c, this.P(s.own), 'bolt', 90, dx / l, dy / l); if (s.pierce-- <= 0) s.life = 0; }
      }
      if (s.life <= 0) { if (s.k === 'fire' && !hit) this.explodeFire(s, s.x, s.y); this.shots.splice(i, 1); }
    }
  }
  stepTimers(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const T = this.timers[i]; T.t -= dt;
      if (T.t <= 0) {
        if (T.tick) { T.dur -= dt; T.f(dt); if (T.dur <= 0) this.timers.splice(i, 1); }
        else { T.f(); this.timers.splice(i, 1); }
      }
    }
  }
  stepGems(dt, al) {
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i]; let took = null;
      for (const p of al) { const d = D2(p.x, p.y, g.x, g.y); if (d < (p.mag * (g.pull ? 3 : 1)) ** 2) { g.pull = 1; const l = Math.sqrt(d) || 1; g.x += (p.x - g.x) / l * 420 * dt; g.y += (p.y - g.y) / l * 420 * dt; if (l < 22) { took = p; break; } } }
      if (took) { this.gems.splice(i, 1); this.addXp(took, g.v); }
    }
  }
  addXp(p, v) {
    p.xp += v; this.ev.push({t: 'gem', p: p.id});
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext; p.lvl++; p.xpNext = Math.round(p.xpNext * 1.32 + 4);
      p.dmgMul += .07; p.max += 6; p.hp = Math.min(p.max, p.hp + 18);   // simple level bonus until the card choices arrive in step 3
      this.ev.push({t: 'lvl', p: p.id, x: p.x, y: p.y, l: p.lvl});
    }
  }
  stepPuddles(dt, al) {
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const u = this.puddles[i]; u.life -= dt; if (u.life <= 0) { this.puddles.splice(i, 1); continue; }
      for (const p of al) if (D2(p.x, p.y, u.x, u.y) < u.r * u.r) this.hurt(p, 7 * dt, null);
    }
  }

  // ---------- enemies ----------
  stepEnemies(dt, al) {
    const E = this.enemies;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i];
      if (e.hp <= 0) { E.splice(i, 1); continue; }
      const T = ET[e.type];
      e.hitT = Math.max(0, e.hitT - dt); e.cd -= dt;
      if (e.burn > 0) { e.burn -= dt; if (((e.burn * 4) | 0) !== (((e.burn + dt) * 4) | 0)) this.hitEnemy(e, 5, false, null, 'burn'); if (e.hp <= 0) continue; }
      // nearest living player
      let tp = null, bd = 1e12; for (const p of al) { const d = D2(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; tp = p; } }
      // cull enemies far from everyone so they don't pile up off screen
      if (bd > 1500 * 1500) { E.splice(i, 1); continue; }
      const dx = tp.x - e.x, dy = tp.y - e.y, dist = Math.sqrt(bd) || 1;
      let sp = e.spd; if (e.stT > 0) { e.stT -= dt; sp = 0; }
      if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      let mvx = dx / dist, mvy = dy / dist;
      const ty = e.type;
      if (ty === 'vampire' || ty === 'vlord' || ty === 'werewolf') {   // lunge
        if (e.aux > 0) { e.aux -= dt; sp = 430; if (dist < 28) e.aux = 0; }
        else if (e.cd <= 0 && dist > 120 && dist < 420) { e.aux = .45; e.cd = rnd(2.6, 4.2); this.ev.push({t: 'lunge', id: e.id}); }
      } else if (ty === 'spitter') {
        if (dist < 300) { mvx = -mvx * .6; mvy = -mvy * .6; } else if (dist < 360) { sp = 0; }
        if (e.cd <= 0 && dist < 520) { e.cd = rnd(2.4, 3.4); const a = Math.atan2(dy - 30, dx); this.shots.push({id: this.id(), k: 'acid', x: e.x, y: e.y - 60, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: dist / 230, hit: new Set()}); this.ev.push({t: 'spit', x: e.x, y: e.y - 60}); }
      } else if (ty === 'grabber') {
        if (e.cd <= 0 && dist < 400 && !tp.grabbedBy && tp.dashT <= 0) { e.cd = rnd(4, 6); e.aux = .45; this.ev.push({t: 'hook', id: e.id, x: e.x, y: e.y - 60, tx: tp.x, ty: tp.y - 40}); }
        if (e.aux > 0) { e.aux -= dt; sp = 0; if (e.aux <= 0 && !tp.grabbedBy && tp.dashT <= 0 && D2(tp.x, tp.y, e.x, e.y) < 430 * 430) tp.grabbedBy = e.id; }
      } else if (ty === 'boomer') {
        if (dist < 40) { e.hp = 0; this.kill(e, null); continue; }
      }
      if (ty === 'wraith') sp *= 1 + Math.sin(this.t * 3 + e.id) * .25;
      // knockback + separation
      e.x += (mvx * sp + e.kx) * dt; e.y += (mvy * sp + e.ky) * dt; e.kx *= Math.pow(.02, dt); e.ky *= Math.pow(.02, dt);
      let sx = 0, sy = 0, n = 0;
      this.near(e.x, e.y, T.r * 1.1, o => { if (o !== e && n < 6) { const ox = e.x - o.x, oy = e.y - o.y, l = Math.hypot(ox, oy) || 1; sx += ox / l; sy += oy / l; n++; } });
      e.x += sx * 38 * dt; e.y += sy * 38 * dt;
      // touch damage
      if (T.dmg > 0 && dist < T.r + 20) this.hurt(tp, T.dmg * (e.type === 'boss' ? 1 : 1) * Math.min(1.5, this.diff), e);
    }
  }

  // ---------- network snapshot ----------
  snapshot() {
    const r = Math.round;
    const px = this.players;
    const near = e => { for (const p of px) if (!p.dead && D2(p.x, p.y, e.x, e.y) < 1100 * 1100) return true; return false; };
    const en = []; for (const e of this.enemies) if (e.hp > 0 && near(e)) en.push([e.id, ET_KEYS.indexOf(e.type), r(e.x), r(e.y), Math.max(1, r(e.hp / e.max * 100)), e.face, e.hitT > 0 ? 1 : 0, e.aux > 0 ? 1 : 0, e.stT > 0 ? 1 : 0]);
    return {
      t: Math.round(this.t * 10) / 10, k: this.kills, w: this.wave, n: Math.round(this.night() * 100), o: this.over ? 1 : 0,
      p: px.map(p => [p.id, r(p.x), r(p.y), r(p.hp), r(p.max), p.face, p.dashT > 0 ? 1 : 0, p.castT > 0 ? 1 : 0, ATTACK_ORDER.indexOf(p.atk), p.lvl, r(p.xp), p.xpNext, p.dead ? 1 : 0, r(p.dashCd * 10), p.grabbedBy, p.name]),
      e: en,
      s: this.shots.map(s => [s.id, s.k === 'bolt' ? 0 : s.k === 'fire' ? 1 : 2, r(s.x), r(s.y), r(s.vx), r(s.vy)]),
      g: this.gems.filter(g => px.some(p => D2(p.x, p.y, g.x, g.y) < 1000 * 1000)).map(g => [g.id, r(g.x), r(g.y), g.v]),
      u: this.puddles.map(u => [r(u.x), r(u.y), u.r]),
      ev: this.ev.splice(0, 80)
    };
  }
}
