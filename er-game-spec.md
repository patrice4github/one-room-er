# One room ER: prototype spec

Handoff for Claude Code. "One room ER" is a working title.

Files that go with this spec:

- `index.html`: playable text prototype. The engine is the `<script id="engine">` block and has no DOM code.
- `calibration.js`: every number that sets the balance (`CFG` and `ILL`). Tune here, never in the engine. Its `label` shows at the bottom of the page.
- `simulate.js`: balance simulator. Reads `calibration.js` and the engine in `index.html`, so there is only one copy of the rules.

## 1. The game

You are the only doctor in an ER with one treatment room. Patients arrive with similar complaints that hide different problems, and they get worse while they wait. A shift lasts five minutes.

**Core question for the player:** do I spend time being sure about this patient, or act on a good guess because someone else can't wait?

Three skills, all used at once:

1. **Reading:** which illness fits these symptoms?
2. **Juggling:** keep the room busy, and use every wait to question someone else.
3. **Judgment:** when is a guess good enough?

### Design rules

1. **No hidden dice after a decision.** The illness is fixed when the patient walks in. Symptoms are generated from it, never the reverse.
2. **Losing must feel fair.** Bad outcomes come after a warning, and the end-of-shift report shows the truth and the hint.
3. **A wrong guess is a new problem, not a verdict.** Usually the patient comes back worse. Death is possible but rare.
4. **Thinking shortens a wait. Paying never does.** No timers to buy out.
5. **Words, not numbers.** The engine uses 0-10; the player sees "wincing" or "doubled over".
6. **Variety comes from combinations,** not from an ever longer list of illnesses.

## 2. Rules

| Action | Uses | Time | Result |
|---|---|---|---|
| Ask | You | 3 s | One hint about what happened |
| Vitals | You | 5 s | Temperature, pulse, blood pressure at that moment; can be repeated |
| Scan | Room | 14 s | The illness, always right |
| Treat | Room | 10 s | Cures if the diagnosis is right; if wrong, rules it out and costs health |
| Send home | Nothing | Instant | Works with a chance set per illness (`home`, 0 to 1), rolled when the patient walks in so no dice follow the decision; otherwise they return 25 s later, worse |
| Wait and see | Nothing | - | Harmless illnesses ease (`ease`, points per second), then the patient leaves better. Serious ones do not |

- You and the room work in parallel, on different patients.
- "Went home" reads the same whether it was right or wrong. The player finds out later.
- Health goes from 100 to 0 and is never shown. The player sees Stable (above 60), Getting worse (above 30), Critical (30 or less).
- The page has a Calibration panel: copy all the numbers as JSON, or edit and try them in a new shift. Edits are in memory only, so `calibration.js` always wins on reload.
- `home` is 1 for indigestion, 0.7 for panic attack (Patrice's choice), 0 for the rest.
- The hospital map shows each patient as a box in a room: Waiting room, With you, Treatment room, or Sent home (outside the walls). Boxes move between rooms, change with condition, and open the patient when tapped.
- The patient log shows each patient's history: bars for condition over time (one every 5 s), and every observation with its time. It shows only what the player could have seen, never health or the illness. Side by side on wide screens, a tab on phones.
- Patients arrive about every 45 s at first and every 12 s at the end, plus ambulance bursts of two and then three patients. That gives about 2 patients in the first minute and 15 in the shift. The slow start comes from Patrice's first playtest: three more patients had arrived before the first was treated.

**Reputation** starts at 50 and stays between 0 and 100:

| Event | Change |
|---|---|
| Cured | +3 (+1 more if critical) |
| Rightly sent home, or left better on their own | +1 |
| Wrong treatment | -4 |
| Came back, or wrongly sent home at the end | -6 |
| Patient lost | -12 |
| Serious patient still waiting at the end | -3 |

## 3. The first six illnesses

Severity ranges, 0 to 10. For blood pressure, about 4 to 8 is normal; both low and high are abnormal.

| Illness | Complaint | Pain | Sweat | Pale | Temp | Pulse | Pressure | Age | Health lost per second |
|---|---|---|---|---|---|---|---|---|---|
| Indigestion | belly 65%, chest 35% | 2-8 | 0-7 | 0-6 | 0-4 | 1-6 | 3.5-7 | 3-80 | 0, harmless |
| Panic attack | chest 85%, belly 15% | 2-8 | 2-9 | 0-7 | 0-3 | 5-10 | 4-9 | 15-70 | 0, harmless |
| Appendicitis | belly | 2-8 | 0-7 | 0-6 | 2-6 | 3-7 | 4-7 | 4-60 | 0.7 |
| Internal bleeding | belly 75%, chest 25% | 2-8 | 0-7 | 2-8 | 0-3 | 4-9 | 1-5 | 5-80 | 1.0 |
| Heart attack | chest 80%, belly 20% | 2-9 | 2-9 | 1-8 | 0-3 | 3-9 | 2-6 | 30-85 | 1.2 |
| Swallowed coin | belly 80%, chest 20% | 2-8 | 0-6 | 0-6 | 0-3 | 2-6 | 4-6 | 2-9 | 0, but needs treatment |

Why these six:

- **Indigestion** is the great impostor: common, harmless, and close to everything.
- **Panic attack and heart attack** are the cruel pair. Low blood pressure and age are the tells.
- **Appendicitis** starts out looking like indigestion, and its fever climbs. Checking vitals twice pays off.
- **Internal bleeding** hides until you take the blood pressure.
- **Swallowed coin** is stable but never goes away. It tempts you to send the child home.

These are game simplifications, not medical facts.

The code is the source of truth. If a number here differs from `calibration.js`, that file wins; update this file.

## 4. Simulator

`node simulate.js [shifts] [crowd]`, for example `node simulate.js 300 2.2` for patients arriving 2.2 times faster. Add `illness.setting=value` to try a number without saving it: `node simulate.js 300 1 panic.home=0.2`.

**Part 1: can the illnesses be told apart?** An ideal observer guesses using only what the player could see.

| Information | Right |
|---|---|
| Looking only | 52% |
| Looking + ask | 78% |
| Looking + vitals | 76% |
| Everything but a scan | 88% |

Target shape: about half by looking, clearly better with each action, never certain without a scan. Flag any illness below 60% or above 98% with everything but a scan. Panic attack (98%) and swallowed coin (99%) are already at that upper edge.

**Part 2: do playing styles score differently?** Average final reputation, with 2.5 s of thinking per action:

| Style | Normal shift | Crowded shift (2.2x) |
|---|---|---|
| Gambler: never investigates | 36 | 23 |
| Perfectionist: scans everyone | 68 | 64 |
| Thorough: always asks and checks vitals | 77 | 80 |
| Judgment: stops when sure enough | 76 | 85 |

**What this says:** being thorough is slightly better on a normal shift, and judgment is better on a crowded one. At 1.6x they were tied before easing was added, so the current normal shift is a gentle one and later shifts need more crowding. That crossover is the game. Protect it: after any balance change, rerun both and check that it is still there.

**What it does not say:** whether the game is fun, or how hard it is for a person. The bots read instantly and know every probability by heart. People will score lower. Only playtests answer that.

## 5. Next steps, in order

1. **Playtest** `index.html` with 3 to 5 people. Patrice's first session: fun as it is, but the start was too fast (since slowed). Watch in silence. Do they ask for another shift? Do they blame themselves or the game?
2. **Extract the engine** into its own module with unit tests. Keep it free of UI code, seeded, and with plain JSON state. Same seed and same actions must give the same shift.
3. **Turn the simulator into a test** that fails if the section 4 targets break.
4. **Campaign skeleton:** a few shifts, each adding one thing. Shift 1 has two illnesses and no bursts.
5. **More illnesses,** up to about 20 over about 8 symptoms. Run the simulator after each one.

Not in this prototype: money, upgrades, more rooms, staff, graphics, sound, accounts, ads, purchases.

## 6. Open questions

Ask Patrice; do not decide these alone.

- **Humour:** serious, light, or absurd? The coin is the only silly case so far.
- **Pace:** real time, or pausing whenever a patient is open? Reading under pressure may be stressful in the wrong way.
- **Pause:** it currently blocks actions. Should planning while paused be allowed?
- **Money:** proposed as the tool between shifts (second bed, faster scan, a nurse), with reputation as the score.
- **Ending:** proposed as a finite campaign, then an endless night mode.
- **Late game:** patients who cannot be cured, where the question becomes "what is the best I can do?"
- **Technology for the mobile version:** not chosen.
