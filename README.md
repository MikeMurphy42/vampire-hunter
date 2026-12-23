# Vampire Hunter (MAJIK GAMES)
Phaser 4 rebuild of Left for Food. Side-view magic survivors game with peer-to-peer co-op.
- `src/sim.js` pure game logic (no graphics), host-authoritative. `src/net.js` Trystero room codes. `src/main.js` Phaser view, input, effects.
- Build: `npm install && node build.mjs` then open `index.html` (any static server). Test offline co-op with `?net=local`.
Started 2026-12-23 12:10:52 CST. Step 1 playable + co-op sync tested locally ~12:19 CST.
