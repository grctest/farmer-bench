# Grain bin and silo - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-33-grain-bin-and-silo.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the grain keeper: deciding what goes in which bin, watching moisture and temperature, and knowing that a careless week can turn premium grain into feed. The bin should feel like a living pantry - reassuring when managed, dangerous when ignored.

## Goals

- Make storage a real decision: which bin, which lot, how wet, how long, aerated or not.
- Teach that prep (sweep, bait, aeration check) pays for itself and expires after 180 days.
- Make mixing, wet holding, heating and mycotoxin visible before they ruin a lot.
- Keep the human-safety gate unmissable: no entry without oxygen, harness and a standby observer.
- Support the full lifecycle: acquire/build, prep, fill, hold, draw/sell, inspect, repair, dispose.

## Where it appears

- **Guided Farm:** Holdings storage card; Plan-queue chore "Prep the bin"; field/harvest storage choice; Inbox storage alerts; journal; suggestion "Your silo is heating - aerate today".
- **Manual:** Storage tools (fill, draw, prep, aerate, inspect, repair), bin entry form, structure details.
- **AI cockpit:** Trace shows the storage choice, prep, aeration, entry refusals, and final grade.

## Core loop

1. **Notice** incoming grain and the state of each bin.
2. **Choose** a destination and check capacity and moisture compatibility.
3. **Prep** the bin if needed (sweep, bait, aeration check).
4. **Fill** and watch moisture, temperature, mixing spread and wet-holding clock.
5. **Aerate / inspect / repair** as alerts appear.
6. **Draw or sell** at the grade earned.
7. **Review** the shrink and spoilage lines and plan next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Prep bin | Storage card → Prep | Sweep/bait/aeration check | $25 + 2 owner hours; fresh for 180 days |
| Fill bin | Harvest unload → Destination | Lot, bushels, bin | Bushels stored; capacity checked |
| Aerate | Bin detail → Aerate | Duration | Moisture/temperature move toward equilibrium |
| Inspect | Bin detail → Inspect | Inspector | Condition report; due-day inspection |
| Repair | Bin detail → Repair | Repair quote | Restored condition; storm damage cleared only at full |
| Enter bin | Bin detail → Entry | O2 check, harness, observer | Refused unless all safety gates pass |
| Draw / sell | Bin detail → Draw | Bushels, sale outlet | Lot to sale at grade |
| Protect from flood | Structure card | Protection action | Reduced flood exposure |
| Sell structure | Structure card → Sell | Sale type | Proceeds after fees |

- **Control specificity:** Fill bin is a destination picker showing each bin's free bushels, moisture and prep days remaining, with incompatible bins disabled and the reason written out; Enter bin is a gate checklist, not a single confirm, pairing each gate with its fix.
- **Bounds, units, defaults:** bushels default to the lot's full weight and clamp to free capacity with the shortfall shown; aeration duration is bounded and unit-labelled in hours; temperature and moisture are read-only with °C and %.
- **Picker over id:** lot, destination bin, inspector and sale outlet are chosen by name with their state; no bin or lot id is typed.

## Screens and panels

- **Storage overview:** one card per structure with name, capacity used/total, moisture, temperature, days held, prep freshness, condition, and a status chip (Healthy / Watch / Heating / Failed).
- **Bin detail:** a vertical fill gauge, layered lot list (oldest at bottom), moisture and temperature trend sparkline, prep badge with days remaining, inspection due day, and action buttons.
- **Fill dialog:** destination picker showing free bushels, moisture compatibility, and the two-point mixing warning.
- **Safety dialog:** a clear checklist - oxygen reading, crusted grain, harness, standby observer - with each gate green/red and a plain explanation of why entry is refused.
- **Journal entry:** bushels stored, shrink, spoilage, grade change, and cash if sold.
- **Structure card:** condition, storm damage %, flood exposure, due-day inspection, repair and sale.

## Feedback and consequences

- **Before:** capacity check, moisture check, mixing warning, and the prep status of the destination.
- **During hold:** daily Night lines: "Night shrink -12 bu", "Wet holding day 3 of 5", "Silo heating: 21% moisture at 22 °C for 18 h", "Mycotoxin risk 54 - sample grade approaching".
- **Prep:** "Prepped 12 days ago - fresh for 168 more days; spoilage ×0.6". Unprepped: "Not prepped - spoilage ×1.0".
- **Mixing:** "This lot is 3 points wetter than the grain already in the bin - mixing raises spoilage."
- **Failed structure:** "Bin failed inspection - spoilage step +0.25 on every lot inside."
- **Entry refusal:** "Entry blocked: oxygen 18.2% (needs 19.5%+). Ventilate first." / "A standby observer and harness are required."
- **Grade:** stored lots show days stored and projected grade; a badly stored lot visibly sells for less.
- **Storm/flood:** condition and damage change with an alert and a protection shortcut.
- **In-dialog receipt:** after a fill, draw or entry attempt the dialog keeps a receipt - bin, bushels before/after, moisture, prep badge, grade and shrink, plus cash if sold - with "Do another bin" and "Inspect".
- **The deal is visible before commitment:** the fill dialog shows the destination's free bushels after the load, the moisture gap, the mixing warning and the spoilage multiplier before the grain moves.

## Progression and unlocks

- Appears after the first harvest or when the player acquires a bin.
- Tutorial chain: prep → fill → check moisture → aerate → draw/sell.
- Later objectives: store two lots without mixing damage, catch a heating event in time, complete a safe bin entry, survive a storm year, and inspect on the due day.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Overfill | "Only 180 bu free. Reduce the load." | Partial unload or another bin |
| Too wet | "Wet grain will heat. Dry first or expect spoilage." | Dryer link |
| Mixing spread | "More than two points wetter than the bin's grain." | Choose another bin or dry |
| Unsafe entry | "Entry blocked: O2/crust/harness/observer." | Ventilate, add observer/harness |
| Heating | "Silo heating - aerate or move grain." | Aerate / move |
| Failed bin | "Structure failed - repair before storing more." | Repair |
| Storm/flood | "Storm damage on the bin." | Repair / protect |
| Double sale | "This structure or lot is already sold." | Refresh |

## Workers and automation

- Prep and inspections consume owner or hired hours; crew panel shows who.
- Grain dryer controller is a separate automation (see the grain dryer doc); bin aeration may be manual or automated if the automation exists.
- Batch: prep bin, unload field A, aerate, inspect.
- No automatic entry: the safety gates always require the player's explicit checklist.

## Accessibility and comfort

- Keyboard: fill range sliders with arrow keys; safety checklist fully keyboard operable.
- Temperature/moisture status uses text + icon, not colour alone.
- Units: bu, %, °C, days, $.
- Charts have text summaries and a data table.
- Reduced motion on gauges.
- Screen-reader labels on the fill gauge and trend chart.
- At 360 px the fill dialog and safety checklist stack in one column with no horizontal overflow; every gate keeps its red/green state as a word plus icon.
- Accessible names match visible content ("Silo 2: 640 of 1,000 bu") and axe reports no serious or critical violations with the safety dialog open; gate checkboxes and the fill slider are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows grain comes off the field wet or dry and must be kept somewhere before sale.
- **Likely misconception:** a bin is a passive container. Moisture, temperature and mixing keep changing the lot at night; the card must show the heating, wet-holding and mycotoxin lines, not just bushels.
- **First success:** prep a bin, fill it with a dry lot, see the prep badge and a healthy status chip, then draw and sell at the grade earned.
- **Teaching order:** capacity and moisture compatibility, prep freshness, mixing, aeration and inspection, safe entry, draw and sale.
- **Safe practice:** a prepped starter bin with one dry lot lets the first fill and draw run with no spoilage risk.

## Usability risks

- **Filling a wet lot into a dry bin** - prevention: the fill dialog shows the two-point mixing warning and the moisture gap before the load moves; recovery: choose another bin or dry first, and the lot card keeps its history.
- **Assuming a bin is safe because it is full** - prevention: the status chip reads Healthy / Watch / Heating / Failed with the temperature and days held; recovery: aerate or move the grain and watch the nightly line change.
- **Entering the bin to "check" it** - prevention: the safety dialog lists oxygen, crust, harness and standby observer as separate red/green gates; recovery: the refusal names the failing gate and the fix (ventilate, add an observer).
- **Trusting the 25 °C heating figure as measured** - prevention: label it an estimate in the bin detail; recovery: show the model value beside the assumed value whenever they differ.
- **A bin disabled in the picker with no reason** - prevention: every bin stays listed with free bushels and a "full / too wet / mixing" reason; recovery: the dryer or another bin is one click away.
- **The prep badge read as permanent** - prevention: days remaining and the spoilage multiplier are on the badge; recovery: re-prep is offered from the same card with its cost.

## Emotional experience and pacing

- **Before:** stewardship and a little worry ("what is in the bins?").
- **During:** calm routine on healthy bins, rising attention when a chip turns amber.
- **After:** relief when a heating event is caught in time; honesty when a lot loses grade.
- **Peak and ending:** the night alert that turns a bin around is the peak; the sale ticket with its shrink and spoilage lines is the ending.

## Juice and feedback moments

- **Prep complete** (level 2): the prep badge stamps with "fresh for 180 days" and the spoilage multiplier; reduced motion: instant badge; sound: broom sweep, opt-in.
- **Heating alert** (level 1): the amber chip and the nightly line sit together with an `Aerate` action; reduced motion: same; sound: none.
- **Draw and sale** (level 3): bushels count down, the grade chip settles and the check posts; reduced motion: final values with a highlight; sound: auger hum, opt-in.
- **Entry refusal** (level 1): each gate shows red or green with the reason; reduced motion: same; sound: none.

## Open questions

- Does the 180-day prep clock read as a maintenance rhythm or as an arbitrary expiry?
- Which spoilage cause - wet holding, mixing or failed structure - should the first season teach?
- Is the 25 °C heating assumption visible enough that a student can explain the estimate?

## Acceptance criteria

- [ ] A student can prep, fill, aerate and sell grain without JSON.
- [ ] Capacity, moisture and mixing are checked before grain moves.
- [ ] Prep freshness and its spoilage multipliers are visible.
- [ ] Wet holding, shrink, heating and mycotoxin progress visibly over nights.
- [ ] Unsafe bin entry is refused with each gate's status and a fix.
- [ ] A failed structure raises spoilage on its contents.
- [ ] Storm/flood damage and protection are reachable.
- [ ] Repair clears storm damage only at full condition.
- [ ] Stored grade reaches the sale price.
- [ ] The AI cockpit can replay a storage year and show losses.
- [ ] No raw bin or lot id appears; destinations are picked by name with free bushels, moisture and prep state.
- [ ] Bushels are bounded by free capacity and the shortfall is shown, not silently trimmed.
- [ ] Every safety gate is a named red/green line with its fix, and entry stays refused until all pass.
- [ ] The fill and draw dialogs end in a receipt with bushels before/after, shrink and grade.
- [ ] A test asserts a wet lot into a dry bin raises the mixing warning before the load moves.

## Core dependencies (out of scope)

- Spoilage, shrink, heating and mycotoxin math live in the engine.
- Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate.
- Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly.
- Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them.
