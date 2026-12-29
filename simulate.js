// Usage: node simulate.js [shifts] [crowd] [illness.setting=value ...]   crowd 1.5 = patients arrive 1.5x faster.
//  Reads calibration.js and the engine in index.html.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'calibration.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const m = { exports: {} }; new Function('module', src)(m); const ER = m.exports, { ILL } = ER, KEYS = Object.keys(ILL);
const N = +process.argv[2] || 2000, CROWD = +process.argv[3] || 1;
for (const a of process.argv.slice(4)) { const [k, v] = a.split('='), [i, f] = k.split('.'); ILL[i][f] = +v; } // e.g. panic.home=0.2
ER.CFG.gapStart /= CROWD; ER.CFG.gapEnd /= CROWD;

// --- What an observer can see, as discrete features
const band = a => a < 10 ? 0 : a < 15 ? 1 : a < 38 ? 2 : a < 56 ? 3 : 4;
const free = p => ({ complaint: p.complaint, age: band(p.age), pain: ER.stepOf(p, 'pain'), sweat: ER.stepOf(p, 'sweat'), pale: ER.stepOf(p, 'pale') });
const vit = p => ({ temp: ER.stepOf(p, 'temp'), pulse: ER.stepOf(p, 'pulse'), bp: ER.stepOf(p, 'bp') });
// --- Learn P(feature | illness) by sampling the generator
const T = {}, S = 20000, g0 = ER.newGame(1);
for (const k of KEYS) { T[k] = {}; for (let i = 0; i < S; i++) { const p = ER.makePatient(g0, k); if (ILL[k].decay) p.hp = 50 + 50 * (i / S); const f = { ...free(p), ...vit(p), clue: p.clue }; for (const s in f) { const q = s + f[s]; T[k][q] = (T[k][q] || 0) + 1 / S; } } }
function odds(f, ruled = []) { const o = {}; let z = 0; for (const k of KEYS) { let v = ruled.includes(k) ? 0 : ILL[k].weight; for (const s in f) v *= (T[k][s + f[s]] || 1e-4); o[k] = v; z += v; } for (const k of KEYS) o[k] /= z || 1; return o; }
const best = o => KEYS.reduce((a, b) => o[b] > o[a] ? b : a);

// --- 1. Can the illnesses be told apart?
const g1 = ER.newGame(99);
for (const [label, see] of [['Looking only', p => free(p)], ['Looking + ask', p => ({ ...free(p), clue: p.clue })], ['Looking + vitals', p => ({ ...free(p), ...vit(p) })], ['Everything but a scan', p => ({ ...free(p), ...vit(p), clue: p.clue })]]) {
  let ok = 0, tot = 0; const per = KEYS.map(k => { let r = 0; const conf = {}; for (let i = 0; i < 3000; i++) { const b = best(odds(see(ER.makePatient(g1, k)))); if (b === k) r++; else conf[b] = (conf[b] || 0) + 1; } ok += r / 3000 * ILL[k].weight; tot += ILL[k].weight; const c = Object.entries(conf).sort((a, b) => b[1] - a[1])[0]; return `${k} ${Math.round(r / 30)}%` + (c ? ` (mostly mistaken for ${c[0]})` : ''); });
  console.log(`\n${label}: ${Math.round(ok / tot * 100)}% right overall\n  ` + per.join('\n  '));
}

// --- 2. Do different playing styles score differently?
const see = p => ({ ...free(p), ...(p.vitals || {}), ...(p.ask ? { clue: p.ask } : {}) });
const BOTS = {
  'Gambler: never investigates': { info: false, need: () => 0, home: .5 },
  'Perfectionist: scans everyone': { info: false, need: () => 2, home: 2 },
  'Fixed: asks, checks, 85% sure': { info: true, need: () => .85, home: .85 },
  'Judgment: stops when sure enough': { info: true, skip: true, need: q => q <= 2 ? .85 : q <= 4 ? .65 : .5, home: .85 },
};
function play(bot, seed, slow) {
  const G = ER.newGame(seed); let wait = 0;
  while (!G.over) {
    ER.step(G, .25); if ((wait -= .25) > 0) continue;
    const w = G.pts.filter(p => p.state === 'waiting' && !(G.you && G.you.id === p.id)); if (!w.length) continue;
    const info = w.map(p => { const o = p.scan ? Object.fromEntries(KEYS.map(k => [k, +(k === p.scan)])) : odds(see(p), p.ruled); const b = best(o);
      return { p, o, b, sure: o[b], safe: p.back ? 0 : KEYS.reduce((a, k) => a + o[k] * ILL[k].home, 0), urgent: KEYS.reduce((a, k) => a + o[k] * ILL[k].decay, 0) * (1 + 2 * ER.condition(p)) }; }).sort((a, b) => b.urgent - a.urgent);
    let did = false; const act = (...a) => did = ER.act(G, ...a);
    const done = x => bot.skip && (x.p.ask || x.p.vitals) && (x.sure >= bot.need(w.length) || x.safe >= bot.home);
    const ready = x => !bot.info || (x.p.ask && x.p.vitals) || x.p.scan || done(x);
    const h = info.find(x => ready(x) && x.safe >= Math.min(bot.home, x.p.scan && ILL[x.p.ill].home >= .5 ? 1 : 9)); if (h) act(h.p.id, 'home');
    if (!did && !G.you && bot.info) { const x = info.find(x => !x.p.scan && !x.p.vitals && !done(x)) || info.find(x => !x.p.scan && !x.p.ask && !done(x)); if (x) act(x.p.id, x.p.vitals ? 'ask' : 'vitals'); }
    if (!did && !G.room) { const x = info.find(x => ready(x)); if (x) { if (x.p.scan || x.sure >= bot.need(w.length)) act(x.p.id, 'treat', x.b); else act(x.p.id, 'scan'); } }
    if (did) wait = slow;
  }
  return G;
}
for (const slow of [1, 2.5]) {
  console.log(`\n${N} shifts each, crowd x${CROWD}, ${slow}s of thinking per action`);
  for (const b in BOTS) { let r = 0, lost = 0, n = 0, clean = 0, back = 0, left = 0; for (let i = 0; i < N; i++) { const G = play(BOTS[b], 1000 + i, slow); r += G.rep; n += G.pts.length; const l = G.pts.filter(p => p.out === 'lost').length; lost += l; clean += !l; back += G.pts.reduce((a, p) => a + p.back, 0); left += G.pts.filter(p => p.out === 'left').length; }
    console.log(`  ${b.padEnd(32)} reputation ${(r / N).toFixed(1)}  patients ${(n / N).toFixed(1)}  lost ${(lost / N).toFixed(2)}  no deaths ${Math.round(clean / N * 100)}%  came back ${(back / N).toFixed(2)}  left waiting ${(left / N).toFixed(1)}`); }
}
