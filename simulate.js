// Usage: node simulate.js [shifts] [crowd] [illness.setting=value ...]   crowd 1.5 = patients arrive 1.5x faster.
//  Reads calibration.js and the engine in index.html.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'calibration.js'), 'utf8') + fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const m = { exports: {} }; new Function('module', src)(m); const ER = m.exports, { ILL } = ER, KEYS = Object.keys(ILL).filter(k => !ILL[k].minor);
const N = +process.argv[2] || 2000, CROWD = +process.argv[3] || 1;
for (const a of process.argv.slice(4)) { const [k, v] = a.split('='), [i, f] = k.split('.'); ILL[i][f] = +v; } // e.g. panic.home=0.2
for (const l of ER.LEVELS) { l.gapStart /= CROWD; l.gapEnd /= CROWD; }

// --- What an observer can see, as discrete features
const band = a => a < 10 ? 0 : a < 15 ? 1 : a < 38 ? 2 : a < 56 ? 3 : 4;
const free = p => ({ complaint: p.complaint, age: band(p.age), pain: ER.stepOf(p, 'pain'), sweat: ER.stepOf(p, 'sweat'), pale: ER.stepOf(p, 'pale') });
const vit = p => ({ temp: ER.stepOf(p, 'temp'), pulse: ER.stepOf(p, 'pulse'), bp: ER.stepOf(p, 'bp') });
// --- Learn P(feature | illness) by sampling the generator
const T = {}, S = 20000, g0 = ER.newGame(1);
for (const k of KEYS) { T[k] = {}; for (let i = 0; i < S; i++) { const p = ER.makePatient(g0, k); if (ILL[k].decay) p.hp = 50 + 50 * (i / S); const f = { ...free(p), ...vit(p), clue: p.clue }; for (const s in f) { const q = s + f[s]; T[k][q] = (T[k][q] || 0) + 1 / S; } } }
function odds(f, ruled = [], mix = ER.LEVELS[1].mix) { const o = {}; let z = 0; for (const k of KEYS) { let v = ruled.includes(k) ? 0 : mix[k]; for (const s in f) v *= (T[k][s + f[s]] || 1e-4); o[k] = v; z += v; } for (const k of KEYS) o[k] /= z || 1; return o; }
const best = o => KEYS.reduce((a, b) => o[b] > o[a] ? b : a);

// --- 1. Can the illnesses be told apart?
const g1 = ER.newGame(99);
for (const [label, see] of [['Looking only', p => free(p)], ['Looking + ask', p => ({ ...free(p), clue: p.clue })], ['Looking + vitals', p => ({ ...free(p), ...vit(p) })], ['Everything but a scan', p => ({ ...free(p), ...vit(p), clue: p.clue })]]) {
  let ok = 0, tot = 0; const per = KEYS.map(k => { let r = 0; const conf = {}; for (let i = 0; i < 3000; i++) { const b = best(odds(see(ER.makePatient(g1, k)))); if (b === k) r++; else conf[b] = (conf[b] || 0) + 1; } ok += r / 3000 * ER.LEVELS[1].mix[k]; tot += ER.LEVELS[1].mix[k]; const c = Object.entries(conf).sort((a, b) => b[1] - a[1])[0]; return `${k} ${Math.round(r / 30)}%` + (c ? ` (mostly mistaken for ${c[0]})` : ''); });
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
// Ankles: chance of a fracture from pain and hint
const ankle = {}; for (const k of ['sprain', 'fracture']) { ankle[k] = {}; for (let i = 0; i < S; i++) { const p = ER.makePatient(g0, k); for (const q of ['p' + ER.stepOf(p, 'pain'), 'c' + p.clue]) ankle[k][q] = (ankle[k][q] || 0) + 1 / S; } }
const broken = (p, G) => { if (p.scan) return +(p.scan === 'fracture'); if (p.back) return 1; const v = k => ER.lv(G).mix[k] * (ankle[k]['p' + ER.stepOf(p, 'pain')] || 1e-4) * (p.ask ? ankle[k]['c' + p.ask] || 1e-4 : 1); return v('fracture') / (v('fracture') + v('sprain')); };
function minorMove(G, p, bot, plan) { const n = G.nurse.hired ? 'triage' : 'patch';
  if (p.complaint !== 'ankle') return ER.act(G, p.id, n);
  if (plan === 'bandage' && !p.back) return ER.act(G, p.id, n);
  if (plan === 'xray' && ER.has(G, 'xray') && !p.scan && !p.back) return ER.act(G, p.id, 'scan');
  if (plan === 'homeAnkles' && !p.back) return ER.act(G, p.id, 'home');
  const f = broken(p, G); if (bot.info && !p.ask && !p.back && !p.scan) return ER.act(G, p.id, 'ask');
  if (!ER.has(G, 'xray')) return f > (plan === 'careful' ? .15 : .45) ? ER.act(G, p.id, 'transfer') : ER.act(G, p.id, n) || ER.act(G, p.id, 'home');
  return f > .5 ? ER.act(G, p.id, 'treat', 'fracture') || (p.ruled.includes('fracture') && ER.act(G, p.id, n)) : ER.act(G, p.id, n) || ER.act(G, p.id, 'home'); }
function play(bot, seed, slow, o, plan = 'mixed') {
  const G = ER.newGame(seed, o); let wait = 0;
  while (!G.over && !(G.stage && (G.t > (o.until || 7200)))) {
    ER.step(G, .25); if (G.stage) { G.at = G.at || {}; for (const k in ER.DISCOVER) if (!G.at[k] && ER.has(G, k)) G.at[k] = G.t; if (G.level > 1 && !G.at['stage' + G.level]) G.at['stage' + G.level] = G.t; for (const h of [1, 2]) if (!G.at['k' + h] && G.t >= h * 3600) G.at['k' + h] = ER.overall(G.know); } if ((wait -= .25) > 0) continue;
    const minor = G.pts.find(p => p.state === 'waiting' && ILL[p.ill].minor && !p.triaged && !(G.you && G.you.id === p.id));
    const w = G.pts.filter(p => p.state === 'waiting' && !ILL[p.ill].minor && !(G.you && G.you.id === p.id)); if (!w.length) { if (minor && minorMove(G, minor, bot, plan)) wait = slow; continue; }
    const info = w.map(p => { const o = p.scan ? Object.fromEntries(KEYS.map(k => [k, +(k === p.scan)])) : odds(see(p), p.ruled, ER.lv(G).mix); const b = best(o);
      return { p, o, b, sure: o[b], safe: p.back || p.tried ? 0 : KEYS.reduce((a, k) => a + o[k] * ILL[k].home, 0), urgent: KEYS.reduce((a, k) => a + o[k] * ILL[k].decay, 0) * (1 + 2 * ER.condition(p)) }; }).sort((a, b) => b.urgent - a.urgent);
    let did = false; const act = (...a) => did = ER.act(G, ...a);
    const done = x => bot.skip && (x.p.ask || x.p.vitals) && (x.sure >= bot.need(w.length) || x.safe >= bot.home);
    const ready = x => !bot.info || (x.p.ask && x.p.vitals) || x.p.scan || done(x);
    const dying = info.filter(x => ER.condition(x.p) === 2 && !x.p.rescued).sort((a, b) => (a.p.crash || 99) - (b.p.crash || 99))[0]; if (dying && !G.you) act(dying.p.id, 'stabilize');
    const h = !did && info.find(x => x.p.complaint !== 'head' && ready(x) && x.safe >= Math.min(bot.home, x.p.scan && ILL[x.p.ill].home >= .5 ? 1 : 9)); if (h) act(h.p.id, 'home');
    if (!did && !G.you && bot.info) { const x = info.find(x => !x.p.scan && !x.p.vitals && !done(x)) || info.find(x => !x.p.scan && !x.p.ask && !done(x)); if (x) act(x.p.id, x.p.vitals ? 'ask' : 'vitals'); }
    // Headaches: no scan, so painkiller or transfer
    if (!did) for (const x of info) { if (did || x.p.complaint !== 'head' || !ready(x)) continue; if (ER.has(G, 'brain') && !x.p.scan && !x.p.tried && x.o.brain > .05) { act(x.p.id, 'scan'); continue; } if (plan === 'pill' || (plan !== 'moveHeads' && x.o.brain < .25 && !x.p.tried)) act(x.p.id, 'pill'); else act(x.p.id, 'transfer'); }
    // Serious and sure enough: medicine or transfer, depending on the plan
    const operate = info.find(x => ER.has(G, 'surgery') && !G.you && !G.room && x.p.complaint !== 'head' && ILL[x.b].surgery && ILL[x.b].sys === 'G' && ready(x) && x.sure >= .8); if (!did && operate) act(operate.p.id, 'surgery', operate.b);
    const cut = x => x.p.complaint !== 'head' && ILL[x.b].surgery && ready(x) && (x.p.scan || x.sure >= bot.need(w.length));
    for (const x of info) { if (did || !cut(x)) continue; const meds = ER.medsOk(x.p, x.b), early = ER.condition(x.p) === 0;
      const drug = meds && (plan === 'medicine' || (plan !== 'transfer' && early));
      if (drug) { if (!G.room) act(x.p.id, 'treat', x.b); } else if (!act(x.p.id, 'transfer') && meds && plan !== 'transfer' && !G.room) act(x.p.id, 'treat', x.b); }
    if (!did && !G.room) { const x = info.find(x => x.p.complaint !== 'head' && ready(x) && !cut(x)); if (x) { if (x.p.scan || x.sure >= bot.need(w.length)) act(x.p.id, 'treat', x.b); else act(x.p.id, 'scan'); } }
    if (!did && minor) did = minorMove(G, minor, bot, plan);
    if (did) wait = slow;
  }
  return G;
}
const know0 = b => { const k = ER.freshKnow(); Object.assign(k.base, b); return k; };
const slow = 4, line = (name, bot, o, plan) => { const a = { learn: 0, rep: 0, xp: 0, n: 0, lost: 0, clean: 0, walked: 0, tried: 0, saved: 0, moved: 0, left: 0 };
  for (let i = 0; i < N; i++) { const G = play(bot, 1000 + i, slow, o, plan), c = f => G.pts.filter(f).length; a.rep += G.rep; a.xp += G.xp; a.learn += ER.overall(G.know) - ER.overall(o.know || ER.freshKnow()); a.n += G.pts.length; const l = c(p => p.out === 'lost'); a.lost += l; a.clean += !l; a.walked += c(p => p.out === 'walked'); a.tried += c(p => p.tried); a.saved += c(p => p.tried && p.out !== 'lost'); a.moved += c(p => p.out === 'transferred'); a.left += c(p => p.out === 'left'); }
  const f = (k, d = 1) => (a[k] / N).toFixed(d); console.log(`  ${name.padEnd(34)} rep ${f('rep').padStart(5)}  xp ${f('xp')}  knowledge +${f('learn')}%  patients ${f('n')}  lost ${f('lost', 2)}  no deaths ${Math.round(a.clean / N * 100)}%  walked out ${f('walked')}  transferred ${f('moved')}  gamble failed ${f('tried', 2)} (saved ${f('saved', 2)})  left ${f('left')}`); };
console.log(`\n${N} shifts each, crowd x${CROWD}, ${slow}s of thinking per action`);
for (const [name, o] of [['Level 1', { level: 1 }], ['Level 2, no nurse', { level: 2 }], ['Level 2, nurse', { level: 2, nurse: true }]]) { console.log(name); for (const b in BOTS) line(b, BOTS[b], o); }
console.log('Appendicitis plans (judgment style, level 1)');
for (const p of ['medicine', 'transfer', 'mixed']) line({ medicine: 'Always medicine', transfer: 'Always transfer', mixed: 'Medicine early, else transfer' }[p], BOTS['Judgment: stops when sure enough'], { level: 1 }, p);
console.log('Headache plans (judgment style, level 1)');
for (const p of ['pill', 'moveHeads', 'mixed']) line({ pill: 'Always painkiller', moveHeads: 'Always transfer', mixed: 'Read the signs first' }[p], BOTS['Judgment: stops when sure enough'], { level: 1 }, p);
for (const learn of [0, 99]) { console.log(`Ankle plans (judgment style, level 2 with nurse, ${learn ? 'X-ray discovered' : 'no X-ray yet'})`);
  for (const p of learn ? ['homeAnkles', 'bandage', 'xray', 'mixed'] : ['homeAnkles', 'bandage', 'careful', 'mixed']) line({ homeAnkles: 'Send every ankle home', bandage: 'Bandage every ankle', xray: 'X-ray every ankle', careful: 'Transfer at the slightest doubt', mixed: 'Read pain, ask, then decide' }[p], BOTS['Judgment: stops when sure enough'], { level: 2, nurse: true, know: know0({ I: learn ? 20 : 5 }) }, p); }

console.log('Brain scan (judgment style, level 2 with nurse)');
for (const brain of [0, 99]) line(brain ? 'Discovered' : 'Not yet', BOTS['Judgment: stops when sure enough'], { level: 2, nurse: true, know: know0({ H: brain ? 25 : 5 }) });
console.log('Surgery (judgment style, level 2 with nurse)');
for (const g of [5, 40]) line(g > 5 ? 'Discovered' : 'Not yet', BOTS['Judgment: stops when sure enough'], { level: 2, nurse: true, know: know0({ G: g }) });
console.log('Stages mode, two hours of play: minutes to reach each step');
for (const b in BOTS) { const K = Math.min(N, 30), sum = {}, cnt = {}; let lost = 0, gone = 0;
  for (let i = 0; i < K; i++) { const G = play(BOTS[b], 5000 + i, slow, { stage: true }); for (const k in G.at) { sum[k] = (sum[k] || 0) + G.at[k]; cnt[k] = (cnt[k] || 0) + 1; } lost += (G.tally.lost || 0) / G.next * 100; gone += G.tally.turned || 0; }
  const f = k => cnt[k] ? Math.round(sum[k] / cnt[k] / 60) + (cnt[k] < K ? ` (${cnt[k]}/${K})` : '') : 'never', pct = k => cnt[k] ? (sum[k] / cnt[k]).toFixed(0) + '%' : '-';
  console.log(`  ${b.padEnd(34)} stage2 ${f('stage2')}  stage3 ${f('stage3')}  X-ray ${f('xray')}  brain scan ${f('brain')}  surgery ${f('surgery')}  knowledge after 1h ${pct('k1')}, 2h ${pct('k2')}  lost ${(lost / K).toFixed(1)}%  turned away ${(gone / K).toFixed(1)}`); }
