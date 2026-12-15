# Spray hand - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-09-spray-hand.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are trusted with crop protection, which means you are trusted with a hundred ways to hurt something. You hire and certify a careful applicator, wait for the right weather, respect the label and the neighbours, keep the sprayer clean and calibrated, and walk away with a healthier crop and no complaints.

## Goals

- Make certification a visible, earned milestone: both credentials before any spray order.
- Turn the label into an understandable card: rate, pre-harvest interval, re-entry interval, plant-back and buffers.
- Make conditions part of the decision: wind, humidity, rain, flowering crops, hives and downwind neighbours.
- Make drift and residue consequences real and repairable.
- Teach good practice: calibration, rinsate, changeover, PPE and filings.

## Where it appears

- **Guided Farm:** the Spray day planner, the worker card with certification badges, the weather and hive cards, neighbour buffer warnings, and the spray journal.
- **Manual:** workforce certification and duty tools, work-order creation for spray, and compliance/PPE records in the tool browser.
- **AI cockpit:** a spray job view with the certification gate, label checks, conditions, drift decision and outcome.

## Core loop

1. **Notice.** A field shows pest, weed or disease pressure, and the spray window card says "Wind 6 mph, window open 4 h".
2. **Choose.** Pick the field, the product and the spray hand. The planner immediately checks certifications, stock, calibration and conditions.
3. **Confirm.** Review the label gate, buffer and neighbour check, PPE, and the estimated cost and quality benefit.
4. **See.** The spray applies, the journal records it, crop pressure drops, and any drift or residue consequence is posted.
5. **Next.** Re-calibrate, rinse, notify a neighbour, treat a complaint, or book the next window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign the spray specialty | Crew panel → Worker → Specialties | specialty, skill floor | Hand can be scheduled for spray work |
| Send to certification | Worker card → Certify | exam (applicator or handler), fee, cooldown | Attempt resolves with pass or fail, cost and cooldown posted |
| Set a spray duty | Crew panel → Roster → Spray duty | hand, days | Certified hand is placed on spray rotation |
| Plan a spray | Field card → Spray, or Spray day planner | field, product, rate, hand, buffer | Work order with a full label and conditions preview |
| Calibrate | Sprayer card → Calibrate | sprayer | Calibration state updates and the rate becomes trusted |
| Rinse or change product | Sprayer card → Cleanout | previous product | Cleanout record saved; carryover risk reduced |
| Notify a neighbour | Neighbour card → Notify | neighbour, window | Notification recorded before spraying near sensitive ground |
| Treat a complaint | Neighbour card → Complaint | response | Standing can be repaired or further lost |

- **Planner controls:** field, product and hand are searchable pickers with the reason on unavailable rows (uncertified, fatigued, busy); `rate` is a bounded number defaulting to the label rate with the allowed max shown, and `buffer` carries the player's distance unit with the metric value beside it.
- **Defaults and bounds:** the window defaults to the next open one, PPE rows are explicit required checkboxes (44 px) and `Confirm` stays disabled until each is confirmed, with the unchecked item named.

## Screens and panels

- **Spray day planner:** a three-column layout: field and target on the left, product and label card in the middle, conditions and gate summary on the right.
- **Label card:** product name, allowed rate, pre-harvest interval, re-entry interval, plant-back restriction, buffer distance and pollinator warning, each as an icon plus plain words.
- **Conditions card:** wind speed and direction arrow, humidity, rain chance, leaf wetness, and a window countdown.
- **Neighbour and pollinator card:** nearest sensitive neighbours with distance and bearing, a downwind warning, hive markers and a Notify button.
- **Certification badges:** "Applicator certificate" and "WPS handler certificate" as earned or locked badges with exam details, attempts left and cooldown.
- **Sprayer readiness:** calibration status, last cleanout, product compatibility and any out-of-tolerance warning.
- **PPE checklist:** required gear with checkboxes that must be confirmed.
- **Empty state:** "No certified spray hand. Spray orders will wait." Buttons: Hire, Certify an existing hand.

## Feedback and consequences

- **Before commitment:** the label gate result, wind and buffer check, re-entry time, cost, and expected benefit. A blocked spray shows the exact gate and the fix.
- **Warnings:** "Wind is toward Orchard Ridge (1.2 km). Notify them or wait." "This crop is flowering and hives are within range." "Sprayer is out of calibration: the rate will be wrong." "Both certificates are required."
- **After commitment:** a journal line with field, product, rate and hand; a crop pressure delta; a re-entry chip on the field ("Re-entry in 8 h"); and, if it happens, a drift complaint with its standing loss and a Repair path.
- Exam attempts always show the fee, the chance, the attempts left and the cooldown afterwards, win or lose.
- **Deal visible before commitment:** the confirm block keeps the label gate result, wind and buffer check, re-entry time, cost and expected benefit together; benefit is labelled `estimate` until the crop pressure settles.
- **In-dialog receipt:** a confirmed spray stays on screen - field, product, rate, hand, cost, re-entry until - with `Spray another` and `Done`; the journal line duplicates it, and an exam shows its result, fee and cooldown in the same place.

## Progression and unlocks

- **First pest pressure:** the spray tutorial opens with the label card in simplified form.
- **First spray hand:** certification badges and exam CTA appear.
- **After both certificates:** spray orders can bind and the planner adds buffers and drift risk.
- **After the first complaint:** the neighbour notification and repair flow is taught.
- **Later:** calibration and cleanout discipline, pollinator coordination, and multi-field windows.

## Failure and recovery

- **Uncertified hand:** "This hand still needs the applicator certificate and the WPS handler certificate." Buttons: Book exam, Choose another hand.
- **Failed exam:** "Not this time. The fee is spent and you can retry in 7 days." Shows attempts left.
- **High wind or rain:** "Conditions are outside the label. Wait for the window." Button: See forecast.
- **Drift complaint:** "Orchard Ridge filed a drift complaint. Standing dropped." Buttons: Respond, Notify next time, Donate as repair.
- **Missed re-entry:** "Someone entered the field during the re-entry interval." Shows the consequence and the prevention tip.
- **Label violation:** the spray is refused with the violated limit named; no chemical is consumed and no quality is minted.

## Workers and automation

- The spray hand is a worker with the spray specialty, a skill floor and two certificates, shown as badges wherever the hand appears.
- A spray duty rotation places the certified hand on the right days; the roster shows attendance and certification expiry.
- Delegation: routine spray orders can be prepared by a foreman, but the label gate and conditions check cannot be waived.
- AI mode shows the pre-spray decision (proceed, hold, notify), the gate values that produced it, and the post-spray outcome.

## Accessibility and comfort

- The planner is keyboard-operable, with field, product and hand selectable from searchable lists.
- Wind direction is shown as both an arrow and words ("from the west, toward the orchard").
- Gate rows use icon plus text (pass, warning, blocked).
- Buffer distances appear in the player's chosen units with the metric value available.
- Timers (re-entry, window countdown) are readable as text and announced at meaningful thresholds.
- Reduced motion disables the wind arrow animation; the direction label remains.
- Dialogs trap focus and return it; the confirm button is reachable before any destructive step.
- At 360 px the three-column planner becomes one column with no horizontal overflow, and the PPE checkboxes meet 44 px.
- Axe serious/critical clean on the planner; each gate row and badge's accessible name is its visible text ("Applicator certificate", "Wind toward Orchard Ridge"), not a code.

## Player mental model and learnability

- **Prerequisites:** the student knows pests damage crops and that spraying has rules.
- **Likely misconception:** a certified hand and a calm day are enough. The label sets the rate and the intervals, wind and hives decide the buffer, and an uncalibrated sprayer applies the wrong rate.
- **First success:** certify a hand and send one compliant spray with the label gate, buffer and PPE all green.
- **Teaching order:** the label card, the conditions card, certification, the neighbour check, then cleanout and calibration.
- **Safe practice:** the first spray is a small field in a light wind with no sensitive neighbour, and the tutorial label card is simplified.

## Usability risks

- **Spraying with one certificate** - prevention: the badges show earned or locked and the order will not bind; recovery: `Book exam` or choose another hand.
- **Ignoring wind toward a neighbour** - prevention: the conditions card shows the arrow and the downwind neighbour with distance; recovery: `Notify` or wait for the window.
- **Spraying out of calibration** - prevention: the sprayer readiness card warns that the rate will be wrong; recovery: calibrate before confirm.
- **Losing a drift complaint in a log** - prevention: the complaint appears on the neighbour card with the standing loss; recovery: Respond or Donate as repair.
- **A disabled `Spray` whose only reason is in a title tooltip** - prevention: the gate summary states the first blocker in text with its fix link; recovery: the fix link jumps to the failing card.
- **The expected quality benefit dressed as settled** - prevention: benefit is labelled `estimate` and kept separate from the settled post-spray delta; recovery: the receipt shows the settled pressure change.

## Emotional experience and pacing

- **Before:** responsibility with the sprayer loaded.
- **During:** focused gate-checking, with a real choice about the window.
- **After:** satisfaction at a clean pass; accountability when drift happens.
- **Peak and ending:** applying the spray with no complaint is the peak; the neighbour standing history is the ending. Remove the feeling that exams are a coin toss.

## Juice and feedback moments

- **Certification earned** (level 2): the badge fills on the worker card with the exam result; reduced motion: instant badge; sound: none.
- **Spray applied** (level 2): the field pressure drops and the re-entry chip starts; reduced motion: instant values; sound: sprayer hum, opt-in.
- **Window opens** (level 1): the spray day card shows the open window and the countdown; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between the applicator and handler certificates?
- Is the wind arrow enough to plan, or do they need a wind forecast for tomorrow?
- Should a drift complaint be repairable with a donation, or does that feel like buying forgiveness?

## Acceptance criteria

- [ ] A student can certify a hand and send a compliant spray without reading JSON.
- [ ] Both certificates are required and the missing one is named before the order can bind.
- [ ] The label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language.
- [ ] Wind, neighbours, hives and calibration are visible before the player confirms.
- [ ] A drift event produces a visible complaint and a repair path, not a log line.
- [ ] A refused spray consumes no chemical and mints no crop quality.
- [ ] Exam cost, attempts, cooldown and result are all shown.
- [ ] Rate and buffer are bounded, unit-labelled and defaulted from the label; PPE must be confirmed before `Confirm`, with the unchecked item named.
- [ ] The expected benefit is labelled `estimate`, and the spray receipt shows the settled pressure delta and the re-entry chip.
- [ ] A blocked spray never sits behind a disabled button without its reason and fix link on the face.
- [ ] The planner is axe clean, keyboard-complete with focus trapped and returned, and overflow-free at 360 px.
- [ ] A test names the behaviour: one certificate blocks the order, wind toward a neighbour requires notify or wait, and a refused spray consumes no chemical.

## Core dependencies (out of scope)

- Exam odds, drift risk math, weather windows, label enforcement points, calibration effects and standing deltas live in the engine. The UX presents the gates and outcomes.
- The exact certification catalog and which operations require each certificate are engine data. The UX reads and explains them.
- Off-duty life is not simulated; there is no housing or family screen for the spray hand.
