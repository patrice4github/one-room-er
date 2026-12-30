// CALIBRATION: every number that sets the balance. Change this file, not the engine, then run simulate.js.
const CAL = {
label: 'v12, knowledge and surgery',
CFG: { stageScale: 10, stagePatience: 2, keep: 12, // stages mode: points and patience are multiplied by these; finished patients kept in the log
  shift: 300, lastArrival: 275, ask: 3, vitals: 5, scan: 14, treat: 10, returnAfter: 25, returnHit: 20, wrongHit: 25, easeShown: 2, easeLeaves: 5,
  surgery: 25, wrongCut: 40, // surgery ties up you and the room; health lost if the diagnosis was wrong
  patch: 9, triage: 3, nursePatch: 12, impatient: 35, walkOut: 60, // minor cases: seconds to patch up, then patience
  ambulance: 45, transferUntil: 30, medFailHp: 26, crash: 20, stabilize: 8, stableHp: 42, // failed gamble: seconds left to start stabilizing, time it takes, health after
      // no transfer at or below this health (30 = critical)
  xp: { patched: 1, home: 1, eased: 1, cured: 2, transferred: 1 },
  rep: { start: 50, home: 1, treat: 3, operate: 6, critical: 1, wrong: -4, wrongOp: -9, back: -6, backMinor: -4, lost: -12, left: -3, patched: 1, walked: -1, turned: -1, medCure: 6, transferred: 0, needless: -2, medFail: -5, floor: 30 } },
// KNOWLEDGE: one percentage per field (G belly, C chest, H head, I injury). The overall figure is their average.
// Each illness can teach `teach` points of its field (see ILL). Each time you find out the truth, you learn a share
// of what is left to learn about it, so the tenth case teaches far less than the first. late = share kept if they had to come back.
KNOW: { start: 5, late: 0.5, noteAt: 0.3, rate: { cured: 0.25, patched: 0.25, home: 0.2, eased: 0.1, transferred: 0.2, needless: 0.12, lost: 0.1 } },
DISCOVER: {
  xray: { name: 'X-ray', field: 'I', at: 20, unlocks: 'You can now X-ray ankles and put on casts.' },
  brain: { name: 'brain scan', field: 'H', at: 25, unlocks: 'You can now scan headaches instead of guessing.' },
  surgery: { name: 'surgery', field: 'G', at: 40, unlocks: 'You can now operate on bellies. It takes all of you, and the room.' }
},
// Shown in the notebook as distant goals. Nothing behind them yet, and out of reach with today's illnesses.
SOMEDAY: [ { name: 'Heart surgery', field: 'C', at: 60 }, { name: 'Brain surgery', field: 'H', at: 60 }, { name: 'Brain transplant', field: 'H', at: 100 } ],
// GRANTS: what reputation brings, once and for good. Stages mode only.
GRANTS: { seats: 4, list: [ { at: 250, seats: 2 }, { at: 1000, seats: 2 }, { at: 2500, seats: 2 } ] },
// Stages mode has no clock. need = reputation to reach the next stage (0 = last stage).
// gap = average seconds between arrivals. When the waiting room is full, new patients leave at once and reputation drops (rep.turned).
STAGES: [
  { name: 'On your own', need: 500, gap: 24, nurse: false,
    mix: { cut: 4, sprain: 3, fracture: 1.5, indigestion: 3, panic: 2, coin: 1, gastro: 2, obstruction: 1, appendicitis: 2, bleeding: 0, heart: 0, headache: 2.5, brain: 1.2 } },
  { name: 'Word gets around', need: 1500, gap: 18, nurse: true,
    mix: { cut: 6, sprain: 4, fracture: 2, indigestion: 3, panic: 3, coin: 1.5, gastro: 3, obstruction: 1.5, appendicitis: 2.5, bleeding: 1, heart: 1.5, headache: 3, brain: 1.5 } },
  { name: 'The whole town', need: 0, gap: 13, nurse: true,
    mix: { cut: 6, sprain: 4, fracture: 3, indigestion: 3, panic: 3, coin: 1.5, gastro: 3, obstruction: 2, appendicitis: 3, bleeding: 2, heart: 2, headache: 3, brain: 2 } }
],
// needXp / needRep: total experience and reputation required to move up from this level.
// mix = how often each case walks in. nurse = can hire a nurse at this level.
LEVELS: [
  { name: 'On your own', gapStart: 38, gapEnd: 15, bursts: [200], burstSize: [2], nurse: false, needXp: 20, needRep: 55,
    mix: { cut: 5, sprain: 3, fracture: 1.5, indigestion: 3, panic: 2, coin: 1, gastro: 2, obstruction: 1, appendicitis: 2.5, bleeding: 0, heart: 0, headache: 2.5, brain: 1.2 } },
  { name: 'Word gets around', gapStart: 22, gapEnd: 8, bursts: [135, 225], burstSize: [2, 3], nurse: true, needXp: 0, needRep: 0,
    mix: { cut: 8, sprain: 5, fracture: 2.5, indigestion: 4, panic: 3, coin: 1.5, gastro: 3, obstruction: 1.5, appendicitis: 2.5, bleeding: 1, heart: 1.5, headache: 3, brain: 1.2 } }
],
// teach = points of field knowledge this illness can give in total.
// sys = field, and badge once confirmed: G belly, C chest, H head, I injury.
// minor = loses patience and walks out. A cut only needs patching up; an ankle can hide a fracture. surgery = needs an operation you can't do yet.
// meds = chance that medicine works when stable, getting worse, critical. Fixed by one roll when they walk in.
// Severities are 0-10. Blood pressure: 5 is normal, low and high are both abnormal.
// home = chance, 0 to 1, that sending them home works. Rolled when they walk in, never after your decision.
// ease = symptom points lost per second while waiting. At easeShown the player sees Easing, at easeLeaves they walk out better.
// decay = health lost per second. grow = how much symptoms rise as health falls.
ILL: {
  cut: { name: 'Cut', sys: 'I', teach: 3, minor: 1, benign: 1, decay: 0, home: 0, ease: 0, age: [4, 80], complaint: { cut: 1 },
    pain: [0, 2], sweat: [0, 2], pale: [0, 2], temp: [0, 2], pulse: [2, 4], bp: [4, 6], grow: {},
    clue: { none: 1 }, note: 'Just patch it up. Keeps you busy, but not the room. Walks out if ignored.' },
  sprain: { name: 'Sprained ankle', sys: 'I', teach: 8, minor: 1, benign: 1, decay: 0, home: 0.7, ease: 0, age: [6, 80], complaint: { ankle: 1 },
    pain: [1.5, 6], sweat: [0, 2], pale: [0, 2], temp: [0, 2], pulse: [2, 4], bp: [4, 6], grow: {},
    clue: { walk: .4, twist: .6 }, note: 'Usually milder pain. A bandage fixes it. Sent home without one, some come back.' },
  fracture: { name: 'Broken ankle', sys: 'I', teach: 22, minor: 1, decay: 0, home: 0, ease: 0, age: [6, 80], complaint: { ankle: 1 },
    pain: [3.5, 9], sweat: [0, 3], pale: [0, 3], temp: [0, 2], pulse: [2, 5], bp: [4, 6], grow: { pain: 8 },
    clue: { crack: .45, twist: .45, walk: .1 }, note: 'Looks like a sprain, usually with more pain. Sent home or just bandaged, it comes back hurting more. Needs a cast, or a transfer until you discover X-ray.' },
  indigestion: { name: 'Indigestion', sys: 'G', teach: 6, benign: 1, decay: 0, home: 1, ease: 0.04, age: [3, 80], complaint: { belly: .65, chest: .35 },
    pain: [2, 8], sweat: [0, 7], pale: [0, 6], temp: [0, 4], pulse: [1, 6], bp: [3.5, 7], grow: {},
    clue: { meal: .5, before: .3, none: .2 }, note: 'Belly or chest. Often after a big meal. Vitals close to normal. Passes by itself.' },
  panic: { name: 'Panic attack', sys: 'C', teach: 8, benign: 1, decay: 0, home: 0.7, ease: 0.05, age: [15, 70], complaint: { chest: .85, belly: .15 },
    pain: [2, 8], sweat: [2, 9], pale: [0, 7], temp: [0, 3], pulse: [5, 10], bp: [4, 9], grow: {},
    clue: { stress: .5, before: .3, none: .2 }, note: 'Mostly chest. Sweating, fast or racing pulse. Pressure normal or high, never low. Usually passes by itself, but some come back.' },
  appendicitis: { name: 'Appendicitis', sys: 'G', teach: 14, surgery: 1, meds: [0.85, 0.35, 0], decay: .7, home: 0, ease: 0, age: [4, 60], complaint: { belly: 1 },
    pain: [2, 8], sweat: [0, 7], pale: [0, 6], temp: [2, 6], pulse: [3, 7], bp: [4, 7], grow: { pain: 4, temp: 4 },
    clue: { moved: .5, meal: .2, none: .3 }, note: 'Belly pain with a fever that climbs. Pain may move to the lower right. Medicine often works early, rarely later. Otherwise it needs surgery: transfer.' },
  gastro: { name: 'Stomach flu', sys: 'G', teach: 9, decay: 0.35, home: 0.4, ease: 0, age: [2, 85], complaint: { belly: 1 },
    pain: [2, 7], sweat: [1, 7], pale: [1, 7], temp: [2, 6], pulse: [3, 8], bp: [3, 6], grow: { pale: 3, bp: -2 },
    clue: { food: .55, meal: .1, none: .35 }, note: 'Belly pain and fever, like appendicitis, often after bad food. Fluids fix it. Ignored, it slowly dries the patient out.' },
  obstruction: { name: 'Bowel obstruction', sys: 'G', teach: 14, surgery: 1, meds: [0.7, 0.25, 0], decay: 0.55, home: 0, ease: 0, age: [25, 88], complaint: { belly: 1 },
    pain: [2, 8], sweat: [0, 7], pale: [0, 6], temp: [0, 3], pulse: [2, 7], bp: [4, 7], grow: { pain: 4, temp: 4, pale: 3 },
    clue: { blocked: .55, before: .1, none: .35 }, note: 'Starts like indigestion, then the pain climbs and a fever sets in. Medicine sometimes works early. Otherwise it needs surgery: transfer.' },
  bleeding: { name: 'Internal bleeding', sys: 'G', teach: 12, surgery: 1, decay: 1.0, home: 0, ease: 0, age: [5, 80], complaint: { belly: .75, chest: .25 },
    pain: [2, 8], sweat: [0, 7], pale: [2, 8], temp: [0, 3], pulse: [4, 9], bp: [1, 5], grow: { pale: 4, bp: -3 },
    clue: { fall: .55, before: .1, none: .35 }, note: 'Pale, fast pulse, low pressure. Often after a fall. Gets worse quickly. Only surgery helps: transfer.' },
  heart: { name: 'Heart attack', sys: 'C', teach: 22, decay: 1.2, home: 0, ease: 0, age: [30, 85], complaint: { chest: .8, belly: .2 },
    pain: [2, 9], sweat: [2, 9], pale: [1, 8], temp: [0, 3], pulse: [3, 9], bp: [2, 6], grow: { pain: 3, sweat: 3, bp: -2 },
    clue: { arm: .5, meal: .15, stress: .15, none: .2 }, note: 'Usually chest, sometimes belly. Sweating, pale, 30 or older. The one that cannot wait.' },
  headache: { name: 'Tension headache', sys: 'H', teach: 8, benign: 1, decay: 0, home: 0.6, ease: 0.03, age: [10, 80], complaint: { head: 1 },
    pain: [3, 8], sweat: [0, 5], pale: [0, 5], temp: [0, 3], pulse: [2, 7], bp: [4, 9], grow: {},
    clue: { stress: .4, before: .3, none: .3 }, note: 'A painkiller fixes it. Sent home without one, some come back.' },
  brain: { name: 'Brain bleed', sys: 'H', teach: 27, surgery: 1, decay: 0.8, home: 0, ease: 0, age: [15, 85], complaint: { head: 1 },
    pain: [4, 9], sweat: [0, 6], pale: [1, 7], temp: [0, 3], pulse: [1, 5], bp: [6, 10], grow: { pain: 3, pale: 3 },
    clue: { sudden: .45, fall: .25, none: .3 }, note: 'Can look like any headache. High pressure with a calm pulse, or pain that hit all at once. A painkiller only hides it. Transfer. Until you discover the brain scan, it is a guess.' },
  coin: { name: 'Swallowed coin', sys: 'G', teach: 5, decay: 0, home: 0, ease: 0, age: [2, 9], complaint: { belly: .8, chest: .2 },
    pain: [2, 8], sweat: [0, 6], pale: [0, 6], temp: [0, 3], pulse: [2, 6], bp: [4, 6], grow: {},
    clue: { alone: .55, meal: .15, none: .3 }, note: 'Small children. Normal vitals. Stable, but it will not pass by itself tonight.' } }
};
