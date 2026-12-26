// ui.js - menus for Vampire Hunter in the MAJIK GAMES standard: big buttons down the middle, pause, settings, leave, saved best, phone Back button, controller.
(() => {
  const HUB = 'https://majikhub.github.io/', LS = localStorage, $ = id => document.getElementById(id);
  const get = (k, d) => { const v = LS.getItem('vh_' + k); return v === null ? d : v; }, put = (k, v) => { try { LS.setItem('vh_' + k, v); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `
  .ov{position:fixed;inset:0;z-index:10;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:#fff;font-family:system-ui,sans-serif;text-align:center;overflow-y:auto;padding:max(14px,env(safe-area-inset-top)) 16px max(14px,env(safe-area-inset-bottom));box-sizing:border-box;background:rgba(6,3,10,.78);touch-action:pan-y}
  .ov.on{display:flex;justify-content:safe center}.ov h1{margin:0;font:900 clamp(30px,8vmin,54px) Georgia,serif;color:#e8d4d4;letter-spacing:.04em;text-shadow:0 3px 0 #6a0d1a,0 0 26px rgba(192,34,47,.6)}
  .ov h2{margin:0;font:900 30px Georgia,serif;color:#ff6a78;letter-spacing:.06em}.ov p{margin:0;opacity:.85;font-size:15px;line-height:1.4;max-width:440px}
  .ov .col{display:flex;flex-direction:column;gap:12px;width:min(86vw,340px)}
  .ov button{min-height:56px;border:0;border-radius:14px;font:900 19px system-ui,sans-serif;letter-spacing:.08em;color:#fff;background:linear-gradient(180deg,#4a4f66,#2c3042);box-shadow:0 4px 0 rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation}
  .ov button.go{background:linear-gradient(180deg,#ef4458,#b3182c)}.ov button:active{transform:translateY(2px)}.ov button:focus-visible,.ov button.sel{outline:3px solid #ffe27a;outline-offset:2px}
  #vMenu{background:radial-gradient(circle at 50% 12%,#3a0d1c 0,#14081a 45%,#0a0710 100%)}.ov input{height:54px;border-radius:14px;border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.5);color:#fff;font:800 22px system-ui;text-align:center;letter-spacing:.12em;width:100%;box-sizing:border-box;-webkit-user-select:text;user-select:text}
  .stats{display:flex;gap:22px;justify-content:center;font-size:12px;letter-spacing:.12em;opacity:.95}.stats b{display:block;font-size:26px;letter-spacing:0}.chips{font-weight:800;font-size:14px;color:#ffe27a}
  #vPauseB{position:fixed;right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));z-index:5;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.45);background:rgba(14,10,24,.75);color:#fff;font:900 17px system-ui;display:none;touch-action:manipulation}
  @media (max-height:480px){.ov{gap:8px}#vMenu .col{display:grid;grid-template-columns:1fr 1fr;width:min(86vw,560px)}#vMenu .col .go{grid-column:1/3}.ov button{min-height:50px}}`;
  document.head.appendChild(css);
  const mk = (id, html) => { const d = document.createElement('div'); d.id = id; d.className = 'ov'; d.innerHTML = html; document.body.appendChild(d); return d; };
  mk('vMenu', '<h1>VAMPIRE HUNTER</h1><div class="chips" id="vBest"></div><div class="col"><button class="go" id="bPlay">PLAY</button><button id="bHost">HOST CO-OP</button><button id="bJoin">JOIN CO-OP</button><button id="bSet">SETTINGS</button><button id="bExit">EXIT</button></div>');
  mk('vJoin', '<h2>JOIN CO-OP</h2><p>Type the 4-letter room code from your friend\'s screen.</p><div class="col"><input id="iCode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE"><button class="go" id="bJoinGo">JOIN</button><button id="bJoinBack">BACK</button></div>');
  mk('vPause', '<h2 id="vPT">PAUSED</h2><p id="vPN"></p><div class="col"><button class="go" id="bRes">RESUME</button><button id="bPSet">SETTINGS</button><button id="bLeave">LEAVE</button></div>');
  mk('vOver', '<h2>YOU HAVE FALLEN</h2><div class="stats"><div>SURVIVED<b id="oT"></b></div><div>KILLS<b id="oK"></b></div><div>WAVE<b id="oW"></b></div></div><div class="chips" id="oB"></div><p id="oN"></p><div class="col"><button class="go" id="bAgain">AGAIN</button><button id="bMenu">MENU</button></div>');
  mk('vNet', '<h2 id="nT"></h2><p id="nP"></p><div class="col"><button class="go" id="bNRetry">TRY AGAIN</button><button id="bNMenu">MENU</button></div>');
  mk('vSet', '<h2>SETTINGS</h2><div class="col"><button id="sGore"></button><button id="sShake"></button><p>Your name in co-op</p><input id="iName" maxlength="12" autocomplete="off" spellcheck="false"><button class="go" id="bSetBack">BACK</button></div>');
  const pb = document.createElement('button'); pb.id = 'vPauseB'; pb.textContent = 'II'; pb.setAttribute('aria-label', 'Pause'); document.body.appendChild(pb);

  const on = id => $(id).classList.contains('on'), show = (id, v) => { $(id).classList.toggle('on', v); sel = -1; };
  const game = () => window.__game, sc = () => { const s = window.__scene; return s && playing ? s : null; };
  const tm = t => (t / 60 | 0) + ':' + String((t | 0) % 60).padStart(2, '0');
  let playing = false, cfg = null, counted = false, sel = -1, joinT = 0;
  const best = () => { const t = +get('best', 0); $('vBest').textContent = t ? 'BEST  ' + tm(t) + '   ' + get('kills', 0) + ' KILLS' : ''; };
  const code = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.random() * c.length | 0]; return s; };
  function menu() { document.querySelectorAll('.ov').forEach(o => o.classList.remove('on')); pb.style.display = 'none'; best(); show('vMenu', true); }
  function start(c) {
    if (!game()) return; cfg = c; document.activeElement && document.activeElement.blur();
    const m = game().scene; ['Game', 'Menu'].forEach(k => m.stop(k)); m.start('Game', c);
    playing = true; counted = false; joinT = Date.now(); document.querySelectorAll('.ov').forEach(o => o.classList.remove('on')); pb.style.display = 'block';
  }
  // keep the best time and kills, also when leaving halfway
  function record() { const s = window.__scene; if (!s || !s.V || counted) return false; counted = true; const V = s.V, better = V.t > +get('best', 0); if (better) put('best', V.t | 0); if (V.k > +get('kills', 0)) put('kills', V.k); return better && V.t > 1; }
  function leave() { if (playing) record(); playing = false; const m = game().scene; m.stop('Game'); m.start('Menu'); menu(); }
  const solo = () => cfg && cfg.mode === 'single';
  function pause(v) {
    const s = sc(); if (!s || on('vOver') || on('vNet')) return;
    if (v) { $('vPT').textContent = solo() ? 'PAUSED' : 'MENU'; $('vPN').textContent = solo() ? '' : 'Room ' + cfg.code + '. The game keeps going for your friends.'; s.stick = null; if (solo()) game().scene.pause('Game'); }
    else if (solo()) game().scene.resume('Game');
    show('vPause', v);
  }
  const labels = () => { $('sGore').textContent = 'GORE: ' + (get('gore', '1') !== '0' ? 'ON' : 'OFF'); $('sShake').textContent = 'SCREEN SHAKE: ' + (get('shake', '1') !== '0' ? 'ON' : 'OFF'); };
  const settings = v => { if (v) { labels(); $('iName').value = get('name', ''); } else { const n = $('iName').value.trim(); if (n) put('name', n); else LS.removeItem('vh_name'); $('iName').blur(); } show('vSet', v); };
  const join = () => { const c = $('iCode').value.trim().toUpperCase(); if (c.length === 4) start({mode: 'join', code: c}); else $('iCode').focus(); };
  const go = (id, f) => { $(id).onclick = f; };
  go('bPlay', () => start({mode: 'single'})); go('bHost', () => start({mode: 'host', code: code()})); go('bJoin', () => { $('iCode').value = ''; show('vJoin', true); });
  go('bJoinGo', join); go('bJoinBack', () => { $('iCode').blur(); show('vJoin', false); }); $('iCode').onkeydown = e => { if (e.key === 'Enter') join(); };
  go('bSet', () => settings(true)); go('bPSet', () => settings(true)); go('bSetBack', () => settings(false)); go('bExit', () => { location.href = HUB; });
  go('sGore', () => { put('gore', get('gore', '1') !== '0' ? '0' : '1'); labels(); }); go('sShake', () => { put('shake', get('shake', '1') !== '0' ? '0' : '1'); labels(); });
  go('bRes', () => pause(false)); go('bLeave', leave); go('bMenu', leave); go('bNMenu', leave); go('bNRetry', () => start(cfg)); pb.onclick = () => pause(true);
  go('bAgain', () => { const s = sc(); if (!s) return; s.restart(); counted = false; show('vOver', false); });
  ['iName', 'iCode'].forEach(i => ['keydown', 'keyup'].forEach(ev => $(i).addEventListener(ev, e => e.stopPropagation())));

  setInterval(() => {
    const s = sc(); if (!s || !s.V || !s.cam) return; const V = s.V;
    if (!s._sh) { s._sh = s.cam.shake.bind(s.cam); s.cam.shake = (...a) => get('shake', '1') !== '0' ? s._sh(...a) : s.cam; }
    if (V.over && !on('vOver')) {
      const rec = record(); if (on('vPause')) show('vPause', false); if (on('vSet')) settings(false);
      $('oT').textContent = tm(V.t); $('oK').textContent = V.k; $('oW').textContent = V.w; $('oB').textContent = rec ? 'NEW BEST!' : 'BEST  ' + tm(+get('best', 0));
      $('bAgain').style.display = s.isHost ? '' : 'none'; $('oN').textContent = s.isHost ? '' : 'Waiting for the host to start again...'; show('vOver', true);
    } else if (!V.over && on('vOver')) { show('vOver', false); counted = false; }
    if (cfg.mode === 'join') {
      const lost = s.pid ? V.snapAt && s.time.now - V.snapAt > 6000 : Date.now() - joinT > 20000;
      if (lost && !on('vNet')) { $('nT').textContent = s.pid ? 'LOST THE HOST' : 'COULD NOT CONNECT'; $('nP').textContent = s.pid ? 'The host left or their phone went to sleep.' : 'Check the code and make sure your friend is still in the room.'; if (on('vPause')) show('vPause', false); show('vNet', true); }
      else if (!lost && on('vNet')) show('vNet', false);
    }
  }, 200);
  document.addEventListener('visibilitychange', () => { if (document.hidden && sc() && solo() && !on('vPause')) pause(true); });

  // Back button: closes what is on top, pauses a game, and only leaves the page from the main menu
  function back() {
    if (on('vSet')) { settings(false); return true; } if (on('vJoin')) { $('bJoinBack').click(); return true; }
    if (on('vOver') || on('vNet')) { leave(); return true; } if (on('vPause')) { pause(false); return true; } if (sc()) { pause(true); return true; } return false;
  }
  window.__back = back;
  let armed = false; const arm = () => { if (!armed) { armed = true; try { history.pushState({vh: 1}, ''); } catch (e) { armed = false; } } };
  ['pointerup', 'keydown'].forEach(e => addEventListener(e, arm, {passive: true}));
  addEventListener('popstate', () => { armed = false; if (back()) arm(); else history.back(); });
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || (e.code === 'KeyP' && sc())) back(); });

  // controller: up/down picks a button, A presses it, B goes back, Start pauses
  const top = () => ['vSet', 'vJoin', 'vNet', 'vOver', 'vPause', 'vMenu'].find(on); let prev = {};
  setInterval(() => {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(g => g); if (!gp) return; const b = {}, ay = gp.axes[1] || 0;
    b.u = (gp.buttons[12] && gp.buttons[12].pressed) || ay < -.6; b.d = (gp.buttons[13] && gp.buttons[13].pressed) || ay > .6; [0, 1, 9].forEach(i => b[i] = gp.buttons[i] && gp.buttons[i].pressed); const hit = k => b[k] && !prev[k], t = top();
    if (t) { const L = [...$(t).querySelectorAll('button')].filter(x => x.offsetParent); if (hit('u') || hit('d')) { sel = (sel + (hit('d') ? 1 : -1) + L.length + (sel < 0 && hit('u') ? 1 : 0)) % L.length; L.forEach((x, i) => x.classList.toggle('sel', i === sel)); } if (hit(0)) (L[Math.max(0, sel)] || L[0]).click(); if (hit(1)) back(); }
    if (hit(9)) { if (on('vPause')) pause(false); else if (sc() && !t) pause(true); }
    prev = b;
  }, 50);

  addEventListener('vh-menu', () => { if (!playing) menu(); });
  if (window.__menuReady) menu();
})();
