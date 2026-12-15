# Root storage cellar - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-34-root-storage-cellar.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the keeper of the winter root cellar, turning a pile of potatoes and beets into a stored crop you can sell months later. Cure them right, keep the temperature and humidity in their bands, protect the beets from frost, and the cellar pays. Miss a step and the lot quietly rots.

## Goals

- Make the cellar a place, not a number: build it, name it, load it, cure it, hold it, empty it.
- Teach the two different rhythms: potatoes (cure then cool hold) and sugar beets (clamp with frost protection).
- Keep weight honest: cwt, tonnes and short tons are convertible and never invented.
- Make loss real and gradual (1-12% per 30 days) and visible as it happens.
- Make frost, warm spells, storms and floods concrete hazards with recovery paths.
- Support repair, grade-based sale and resale of the structure.

## Where it appears

- **Guided Farm:** Holdings "Root cellar" card; Plan-queue chore "Build root storage"; storage choice at harvest; Inbox cure/frost alerts; journal; suggestion "Cure is done - cool the cellar to 4-10 °C".
- **Manual:** Storage tools (`build_root_storage`, load, draw), structure detail, repair, sale.
- **AI cockpit:** Trace shows build, fill, cure, hold, protect, draw and sale with the losses booked.

## Core loop

1. **Notice** incoming roots and the cellar's state.
2. **Choose** to build or use an existing cellar and check capacity.
3. **Load** roots and start the cure (potatoes) or clamp (beets).
4. **Set** temperature, humidity and ventilation; watch the daily lines.
5. **Protect** from frost, storms and floods; repair failures.
6. **Draw** and sell at the grade earned.
7. **Review** the weight loss and dollars, then plan next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build cellar | Storage card → Build | Site, size, cash/owner hours | New `ROOT-STORAGE-n` with unique ID |
| Load roots | Storage card → Load | Lot, weight (cwt), cellar | Roots stored; occupancy updated |
| Set cure | Cellar detail → Climate | Temperature, humidity, ventilation | Cure stage with timers |
| Set hold | Cellar detail → Climate | Temperature band, RH | Hold stage |
| Clamp beets | Cellar detail → Beet clamp | Days, frost protection | Clamp with a 10-30 day window |
| Protect | Cellar detail → Protect | Frost/storm/flood protection | Exposure reduced |
| Repair | Structure card → Repair | Quote | Condition restored; damage cleared only at full |
| Draw / sell | Cellar detail → Draw | Weight, outlet | Lot to sale at grade |
| Sell cellar | Structure card → Sell | Sale type | Proceeds after fees |

- **Control specificity:** Load roots pairs a lot picker with a unit select (cwt / t / short ton) that converts in the same field; climate controls are temperature and RH sliders with the target band drawn on the track; Clamp beets is a days stepper bounded to 10-30.
- **Bounds, units, defaults:** weight defaults to the lot's full weight and clamps to free capacity; temperature defaults to the current stage band (13-16 °C cure, 4-10 °C hold) and RH to 90-95%; every weight shows its unit with a hover conversion.
- **Picker over id:** the cellar, lot and outlet are chosen by name with stage and weight; the cellar shows the player's name while the generated store id stays in a details disclosure, never in the card title.

## Screens and panels

- **Cellar card:** ID, capacity in cwt (with t and short-ton equivalents), occupancy, current stage (Empty / Curing / Holding / Clamping / Failed), temperature, humidity, days in stage, condition, frost protection status.
- **Cellar detail:** a two-zone layout for potato lots and beet clamps; each lot shows crop, weight, stage, grade, loss-to-date and projected value.
- **Cure panel:** target bands as a thermometer strip (13-16 °C cure; 4-10 °C hold; 90-95% RH), a day counter (10-14 cure, 7-14 hold), and a "next step" hint.
- **Clamp panel:** beet weight, days held against 10-30 days, frost forecast, protection toggle.
- **Load dialog:** unit converter (cwt / t / short ton), available capacity, and a refusal when full.
- **Journal:** daily loss lines and stage transitions.

## Feedback and consequences

- **Before:** capacity, unit confirmation, and the cure/clamp plan preview.
- **During:** "Day 4 of cure - 14 °C, 92% RH - on target", "Day 12 - cure complete - cool to 4-10 °C", "Beet clamp day 22 - frost tonight - protect?", "Lost 0.8% this 30 days (about 42 cwt)".
- **Warnings:** warm cellar, dry cellar, interrupted cure, clamp over 30 days, frost without protection, storm damage, failed store.
- **Grade:** stored lot grade and projected sale value update with real days and conditions.
- **Unit clarity:** every weight appears with its unit and a hover conversion; the UI never mixes bu and cwt silently.
- **In-dialog receipt:** after a load, stage change or draw the dialog keeps a receipt - cellar, lot, weight in all three units, stage, grade, projected value and days in stage - with "Load another lot" and "Draw".
- **The deal is visible before commitment:** the load dialog shows free capacity after the load, the chosen unit, and the cure or clamp plan preview (stage and day window) before confirming; the draw preview shows grade and dollars.

## Progression and unlocks

- Appears when the player first harvests potatoes or beets.
- Tutorial chain: build → load → cure → hold → sell one lot.
- Later objectives: complete a beet clamp without frost loss, keep potato loss under a target, survive a storm, repair a failed cellar, and run a second storage year.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Overfill | "Cellar full - only 60 cwt free." | Draw, sell or expand |
| Grain in root store | "This store holds roots, not grain." | Choose a grain bin |
| Interrupted cure | "Cure interrupted - quality falling." | Restart cure if window allows |
| Frost | "Frost risk - protect the clamp/cellar." | One-click protection |
| Warm spell | "Cellar too warm - loss accelerating." | Ventilate/cool |
| Failed cellar | "Structure failed - spoilage increasing." | Repair |
| Duplicate build | "A build is already pending." | Wait or inspect |
| Double sale | "Already sold." | Refresh |

## Workers and automation

- Building and loading consume owner or hired hours; the crew panel shows them.
- Batch: build, load lot A, set cure, protect, draw.
- No automatic cure decisions; the player sets the bands and reads the results.
- If a ventilation automation exists, it can be linked from the cellar card.

## Accessibility and comfort

- Keyboard: unit selector, temperature sliders, stage buttons.
- Bands shown with text labels, not just colour zones.
- Units always visible; conversions available without leaving the screen.
- Charts have text summaries.
- Reduced motion on the thermometer animation.
- Screen-reader labels for stage and days remaining.
- At 360 px the two cellar zones stack and the unit converter stays inline with no horizontal overflow; the thermometer strip keeps its bands as text ("cure 13-16 °C").
- Accessible names match visible content ("Potato lot: 420 cwt curing, day 4") and axe reports no serious or critical violations with the load dialog open; the unit selector and stage buttons are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows roots are harvested by weight and that cool, humid storage slows rot.
- **Likely misconception:** a cellar is a cold room. Potatoes first need a warm, humid cure (13-16 °C) before the cool hold (4-10 °C), and beets need a clamp with frost protection; the cure panel must show both stages.
- **First success:** build a cellar, load one potato lot, complete the cure, cool to the hold band and sell one lot at grade.
- **Teaching order:** capacity and units, cure versus hold, beet clamp and frost, daily loss lines, protection, draw and sale.
- **Safe practice:** a small starter cellar or practice mode holds the first lot with a forgiving loss band.

## Usability risks

- **Leaving potatoes in the cure band** - prevention: the day counter shows "10-14 cure" and a next-step hint at the end; recovery: the warning says "Cure complete - cool to 4-10 °C" and the climate control stays one click away.
- **Mixing units on a load** - prevention: the load dialog shows cwt, t and short tons together with the chosen unit highlighted; recovery: every weight line keeps its unit and a hover conversion.
- **Missing a frost night on a beet clamp** - prevention: the clamp panel pairs the 10-30 day window with the frost forecast and a protection toggle; recovery: one-click protection and a receipt that shows what was saved.
- **Reading projected value as a promise** - prevention: label the lot value as projected from grade and real days; recovery: the journal shows the actual weight and dollars lost per 30 days.
- **A weight entered in the wrong unit** - prevention: the unit is a visible chip on the field and the converted value appears beside it before confirm; recovery: the receipt repeats all three units and the lot keeps its unit.
- **The stage chip read as a timer that runs itself** - prevention: the next step is a named action ("Cool to 4-10 °C") and the counter says what it counts; recovery: the warning plus a one-click climate action.

## Emotional experience and pacing

- **Before:** custodial pride ("this pile will feed the winter market").
- **During:** a daily rhythm of small readings - temperature, humidity, day counters.
- **After:** reward when a lot comes out firm and graded; a fair explanation when it rots.
- **Peak and ending:** the first successful cure completion is the peak; the sale at grade is the ending.

## Juice and feedback moments

- **Cellar build** (level 2): the cellar card appears with its ID and the two-zone layout draws in; reduced motion: instant card; sound: door latch, opt-in.
- **Cure milestone** (level 2): the stage chip moves from Curing to Holding with the band highlighted; reduced motion: instant chip; sound: none.
- **Daily loss line** (level 0): the journal prints "Lost 0.8% this 30 days (about 42 cwt)" with no flourish; reduced motion: same; sound: none.
- **Clamp frost warning** (level 1): a frost chip with the protect toggle beside it; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between cure and hold after one lot, or does it need two?
- Are cwt, tonnes and short tons three units too many, and which one should lead?
- What loss band makes the cellar feel worth managing rather than merely punishing?

## Acceptance criteria

- [ ] A student can build a cellar, load roots, cure, hold and sell without JSON.
- [ ] cwt / t / short ton are consistent and always labelled.
- [ ] Capacity is enforced before loading.
- [ ] Cure and hold bands and day counters are visible and change the outcome.
- [ ] Beet clamp days and frost protection are real and consequential.
- [ ] Loss per 30 days is shown in weight and dollars.
- [ ] Frost, storm and flood are observable with a recovery action.
- [ ] A failed cellar raises spoilage and can be repaired.
- [ ] Grade reaches the sale price at every outlet.
- [ ] The AI cockpit can replay a storage season and show the loss.
- [ ] The generated store id never appears on a player surface; the cellar reads as the player's name, with the id only in a details disclosure.
- [ ] Weight is bounded by free capacity, unit-labelled, and convertible between cwt, t and short ton in one field.
- [ ] Cure and hold bands and day counters carry a next-step hint, and the stage changes the loss.
- [ ] The load and draw dialogs end in a receipt with weight, stage, grade and projected value.
- [ ] A test asserts that crossing the 30-day clamp window raises the loss line.

## Core dependencies (out of scope)

- Cure/hold timers are currently lot-day arithmetic in the engine; exact stage transitions are engine-side.
- Failed-structure spoilage may not yet reach root stores; the UI must show the real multiplier it receives, not a promised one.
- Root-store capacity and overflow signals are engine fields; unit conversion and exact overflow behaviour are core.
