// CALIBRATION: every number that sets the balance. Change this file, not the engine, then run simulate.js.
const CAL = {
label: 'v5, panic attacks 70% at home',
CFG: { shift: 300, lastArrival: 275, ask: 3, vitals: 5, scan: 14, treat: 10, returnAfter: 25, returnHit: 20, wrongHit: 25, easeShown: 2, easeLeaves: 5,
  gapStart: 45, gapEnd: 12, bursts: [135, 225], burstSize: [2, 3],
  rep: { start: 50, home: 1, treat: 3, critical: 1, wrong: -4, back: -6, lost: -12, left: -3 } },
// Severities are 0-10. Blood pressure: 5 is normal, low and high are both abnormal.
// home = chance, 0 to 1, that sending them home works. Rolled when they walk in, never after your decision.
// ease = symptom points lost per second while waiting. At easeShown the player sees Easing, at easeLeaves they walk out better.
// decay = health lost per second. grow = how much symptoms rise as health falls.
ILL: {
  indigestion: { name: 'Indigestion', benign: 1, weight: 5, decay: 0, home: 1, ease: 0.04, age: [3, 80], complaint: { belly: .65, chest: .35 },
    pain: [2, 8], sweat: [0, 7], pale: [0, 6], temp: [0, 4], pulse: [1, 6], bp: [3.5, 7], grow: {},
    clue: { meal: .5, before: .3, none: .2 }, note: 'Belly or chest. Often after a big meal. Vitals close to normal. Passes by itself.' },
  panic: { name: 'Panic attack', benign: 1, weight: 3, decay: 0, home: 0.7, ease: 0.05, age: [15, 70], complaint: { chest: .85, belly: .15 },
    pain: [2, 8], sweat: [2, 9], pale: [0, 7], temp: [0, 3], pulse: [5, 10], bp: [4, 9], grow: {},
    clue: { stress: .5, before: .3, none: .2 }, note: 'Mostly chest. Sweating, fast or racing pulse. Pressure normal or high, never low. Usually passes by itself, but some come back.' },
  appendicitis: { name: 'Appendicitis', weight: 3, decay: .7, home: 0, ease: 0, age: [4, 60], complaint: { belly: 1 },
    pain: [2, 8], sweat: [0, 7], pale: [0, 6], temp: [2, 6], pulse: [3, 7], bp: [4, 7], grow: { pain: 4, temp: 4 },
    clue: { moved: .5, meal: .2, none: .3 }, note: 'Belly pain with a fever that climbs. Pain may move to the lower right.' },
  bleeding: { name: 'Internal bleeding', weight: 2, decay: 1.0, home: 0, ease: 0, age: [5, 80], complaint: { belly: .75, chest: .25 },
    pain: [2, 8], sweat: [0, 7], pale: [2, 8], temp: [0, 3], pulse: [4, 9], bp: [1, 5], grow: { pale: 4, bp: -3 },
    clue: { fall: .55, before: .1, none: .35 }, note: 'Pale, fast pulse, low pressure. Often after a fall. Gets worse quickly.' },
  heart: { name: 'Heart attack', weight: 2, decay: 1.2, home: 0, ease: 0, age: [30, 85], complaint: { chest: .8, belly: .2 },
    pain: [2, 9], sweat: [2, 9], pale: [1, 8], temp: [0, 3], pulse: [3, 9], bp: [2, 6], grow: { pain: 3, sweat: 3, bp: -2 },
    clue: { arm: .5, meal: .15, stress: .15, none: .2 }, note: 'Usually chest, sometimes belly. Sweating, pale, 30 or older. The one that cannot wait.' },
  coin: { name: 'Swallowed coin', weight: 2, decay: 0, home: 0, ease: 0, age: [2, 9], complaint: { belly: .8, chest: .2 },
    pain: [2, 8], sweat: [0, 6], pale: [0, 6], temp: [0, 3], pulse: [2, 6], bp: [4, 6], grow: {},
    clue: { alone: .55, meal: .15, none: .3 }, note: 'Small children. Normal vitals. Stable, but it will not pass by itself tonight.' } }
};
