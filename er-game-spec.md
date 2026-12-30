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

### Two modes

- **Stages, no clock** (default, and Patrice's preference: a countdown is stressful, and stress is not the point). The game never ends. Reputation is points times 10 with no ceiling, and reaching a target opens the next stage: 500, then 1500. A stage is never lost. The waiting room has limited seats. When it is full, new patients leave at once and reputation drops by 10. Whoever is with the doctor or in the treatment room does not take a seat. Minor patients are twice as patient as in shifts. Pause freezes everything, orders included: care is timely. Serious patients who are ignored die. The whole game is saved in the browser. The nurse joins at stage 2.
- **Five-minute shifts.** The original mode, with levels, experience and an end-of-shift report.

Both use the same engine; `G.stage` tells them apart. Knowledge is kept separately in each mode.

### Actions

`calibration.js` holds every number. This section explains the intent.

| Action | Uses | Result |
|---|---|---|
| Ask / Vitals | You | One hint / temperature, pulse, pressure |
| Patch up | You | Fixes a cut. On an ankle it is a bandage: right for a sprain, wrong for a fracture |
| Run tests | Room | The illness, always right. Belly and chest, and heads once the brain scan is discovered. (`scan` in the code) |
| X-ray, Cast | Room | Ankles only, once discovered |
| Treat | Room | Cures if right; a wrong treatment costs health |
| Medicine (appendicitis) | Room | A gamble, see below |
| Painkiller, send home (headache) | Nothing | Fixes a tension headache; only hides a brain bleed |
| Stabilize | You | Critical patients only. Buys time to transfer or treat |
| Transfer | The one ambulance, away 45 s | Safe for serious cases, little reward. Penalty if it was nothing. Refused for critical patients |
| Send home | Nothing | Works by a chance per illness (`home`) |
| Wait and see | Nothing | Harmless illnesses ease; serious ones do not |

**The gamble.** Appendicitis can be treated with medicine: 85% when stable, 35% when getting worse, never when critical. The button says "likely", "long shot" or "too late". One roll at walk-in decides it (`luck`), so no dice follow the decision. If medicine or a painkiller fails, the patient comes back critical with 20 seconds to live. Starting to **stabilize** (8 s, you only) stops that clock and leaves them just strong enough for the ambulance, for about 15 s. It works once per patient, on any critical patient. Patrice's intent: you can still save them, if you are not too tied up.

**Pain matters.** Ankles look alike, and pain is the main clue: a fracture usually hurts more, and hurts more still when it comes back. Asking or an X-ray settles doubt. A patient who comes back costs reputation (4 for an ankle, 6 otherwise), multiplied by how many times that patient has come back, and the message shows the hit. The hit is the same for a sprain and a fracture, so the number never gives the answer away. The nurse only bandages, so sending her an ankle is a small gamble. Do not show a pain label where it means nothing (a cut shows none).

**Knowledge and reputation. No money, ever:** Patrice finds it too common, and it brings nothing new.

- **Knowledge is what you can do.** One percentage per field (G belly, C chest, H head, I injury), starting at 5%. The overall figure is their average.
- **You learn when you find out the truth:** a cure, a safe trip home, or word from the other hospital. Each illness can teach a fixed amount (`teach`), and each case gives a share of what is left, so new illnesses teach most and routine teaches almost nothing. Half as much if the patient had to come back.
- **Discoveries** (`DISCOVER`): X-ray at injury 20%, brain scan at head 25%, surgery at belly 40%. They unlock at once, mid-game. To add one, add an entry and check `has(G, key)`.
- **Distant goals** (`SOMEDAY`): heart surgery, brain surgery, and brain transplant at head 100%. Today's illnesses top out around 44% overall. Every new illness raises the ceiling. Do not stretch the numbers to fill time.
- **Reputation is what others give you.** It opens stages and grants waiting room seats (`GRANTS`: 4 seats, then +2 at 250, 1000 and 2500), for good. Next candidates: a second ambulance, a second room, a doctor, a surgeon.
- **The notebook gives hints:** what you can do, what needs more knowledge, and one line per illness that grows into the full note once you have learned 30% of it.

**Surgery** (belly only) ties up both the doctor and the room for 25 s and cures appendicitis, obstruction and bleeding at any point. Operating for the wrong illness costs a lot of health and 9 reputation (90 in stages).

**Minor cases** get impatient at 35 s and walk out at 60 s.

**Levels.** Experience and reputation carry over between shifts, saved in the browser only.

- Level 1, On your own: minor cases, harmless illnesses, appendicitis, headaches. Move up at 20 experience and 55 reputation, about two good shifts.
- Level 2, Word gets around: more patients, plus heart attacks and internal bleeding. A nurse can be hired. She patches up minor cases, but only after you have talked to them (3 s instead of 9). The player is a do-it-all: triage clerk now, surgeon later.

**Badges.** A circled letter on every patient: H head, G belly, C chest, I injury. Belly and chest start as **?** until the player asks or checks vitals, because either can be anything. Tests make the badge solid, and can change it (belly pain that is a heart attack becomes C).

**Screen.** Patients on the left, the boxy hospital and patient log on the right; tabs on phones. The log shows only what the player could have noticed. The Calibration panel can copy, edit and try the numbers in memory.

## 3. Illnesses

| Illness | Complaint | Serious? | Answer today |
|---|---|---|---|
| Cut | visible | No | Patch up |
| Sprained ankle | ankle | No | Bandage (you or the nurse); sent home bare, 30% come back |
| Broken ankle | ankle | Not deadly | Transfer, or a cast once X-ray is discovered. Sent home or bandaged, it comes back with more pain |
| Indigestion | belly, chest | No | Send home, wait, treat |
| Panic attack | chest, belly | No | Send home (70%), wait, treat |
| Tension headache | head | No | Painkiller |
| Swallowed coin | belly, chest | Stable | Treat |
| Appendicitis | belly | Yes | Medicine early, or transfer |
| Stomach flu | belly | Slowly | Treat (fluids). Looks like appendicitis: fever and belly pain |
| Bowel obstruction | belly | Yes | Starts like indigestion, then degenerates. Medicine early (70%, then 25%), or transfer |
| Internal bleeding | belly, chest | Yes | Transfer |
| Brain bleed | head | Yes | Transfer |
| Heart attack | chest, belly | Yes | Treat, fast |

Game simplifications, not medical facts.

## 4. Simulator

`node simulate.js [shifts] [crowd] [illness.setting=value ...]`

Results at 150 shifts, 4 s of thinking per action, average final reputation, X-ray not discovered yet:

| Style | Level 1 | Level 2 alone | Level 2 with nurse |
|---|---|---|---|
| Gambler | 48 | 35 | 35 |
| Perfectionist | 69 | 72 | 73 |
| Thorough | 71 | 71 | 73 |
| Judgment | 69 | 74 | 75 |

Balance to protect after any change:

- **Stages:** careful bots reach stage 2 in about 13 minutes, X-ray at 16, surgery at 27, brain scan at 29, stage 3 at 31. Knowledge is about 42% after one hour and 44% after two. The gambler needs an hour for stage 2.
- **Surgery** cuts deaths by more than half (0.08 to 0.03 per shift) for about the same score, and more minor patients walk out meanwhile.
- **Appendicitis:** medicine early (69) beats always transferring (63), at the price of the occasional emergency.
- **Headache:** reading the signs first (69) beats always painkiller (63) and always transfer (63). The brain scan saves lives but does not raise the score, because it ties up the room.
- **Ankles** (level 2 with nurse), before X-ray: all sent home 66, all bandaged 72, transferred at the slightest doubt 73, reading pain and asking 75. After: 68, 75, all X-rayed 78, reading pain and asking 77.
- **Rescue:** at level 2, bots save about 85% of failed gambles, about 80% when crowded (1.6x). If it reaches 100%, the gamble has no teeth.
- **Nurse:** she helps, but only slightly in simulation, because bots never forget a patient. Check with people.

The bots do not show whether the game is fun, or how hard it is for a person.

## 5. Next steps, in order

1. **Playtest** `index.html` with 3 to 5 people. Patrice's first session: fun as it is, but the start was too fast (since slowed). Watch in silence. Do they ask for another shift? Do they blame themselves or the game?
2. **Extract the engine** into its own module with unit tests. Keep it free of UI code, seeded, and with plain JSON state. Same seed and same actions must give the same shift.
3. **Turn the simulator into a test** that fails if the section 4 targets break.
4. **More content:** new illnesses, chest first since it has no discovery yet, then grants beyond seats. Also: an observation bed, and minor cases that turn out not to be minor.
5. **More illnesses,** up to about 20 over about 8 symptoms. Run the simulator after each one.

Not in this prototype: money, more rooms, graphics, sound, accounts, ads, purchases.

## 6. Open questions

Ask Patrice; do not decide these alone.

- **Humour:** serious, light, or absurd? The coin is the only silly case so far.
- **Pace:** real time, or pausing whenever a patient is open? Reading under pressure may be stressful in the wrong way.
- **Pause:** it currently blocks actions. Should planning while paused be allowed?
- **Length:** Patrice finished Builderment in 30 to 40 hours. Suggested target here: 8 to 10 hours, with something new every 10 to 15 minutes at first, then every half hour. Today there is about 45 minutes of new things.
- **Ending:** proposed as a finite campaign, then an endless night mode.
- **Late game:** patients who cannot be cured, where the question becomes "what is the best I can do?"
- **Technology for the mobile version:** not chosen.
