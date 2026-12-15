# Dry bean sclerotinia - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your dry beans are closing canopy in cool, damp weather, and you know white mould is waiting. You are the grower walking the rows, weighing a $32/acre spray that only works about 60% of the time against a disease that can cost a quarter of the crop - and that you may only fully see at harvest.

## Goals

- Make wet, cool canopy conditions the visible driver on dry beans and sunflowers.
- Show that sclerotinia is also settled at crop completion/harvest, so the story does not end at scouting.
- Set honest expectations for 60% efficacy and a 25% maximum loss.
- Respect the spray window and PHI.
- Let resistance accumulate.
- Keep the 380 degree-day band advisory.

## Where it appears

- **Guided Farm:** dry bean / sunflower field card "Sclerotinia" chip; damp-canopy banner; Inbox "Cool wet spell - white mould risk"; Plan-queue "Scout beans" / "Fungicide pass"; harvest card "Sclerotinia at completion"; suggestion "Inspect before you sell"; journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; harvest inspection; pest encyclopedia; field history.
- **AI cockpit:** wetness/canopy chart, pressure curve, threshold, treatment trace, harvest-time attribution, resistance state.

## Core loop

1. **Notice** damp weather or a scout note.
2. **Inspect** canopy, wetness, stage, pressure and threshold.
3. **Choose** spray at $32/acre, rotate mode, or wait.
4. **Confirm** with cost, window, PHI, efficacy and resistance.
5. **See** the in-season response.
6. **Harvest** and read the completion-time disease level and grade loss.
7. **Review** the economics with the honest 60% number.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Pressure, canopy, stage, stem signs |
| Read profile | Disease chip -> Details | - | Hosts, wetness, $32/acre, 60% efficacy, 25% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $32/acre charged |
| Inspect at harvest | Harvest card -> Inspect | Lot | Completion-time disease level |
| Set alert | Drawer -> Bell | Wetness or stage | Inbox alert |
| Sell | Market -> Sell | Lot, quantity | Settled grade at every outlet |
| Set acres | Spray form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $32 x acres and the resistance delta preview live |
- **Picker over id:** the host field and mode come from labelled pickers with the last-used mode and resistance shown; the harvest inspection lot is picked, never typed.

## Screens and panels

- **Canopy risk card:** canopy density, wetness hours, temperature, plain risk sentence.
- **Pressure gauge** with threshold and advisory forecast ghost.
- **Efficacy honesty panel:** "About 60 of 100 pressure points are controlled - residual risk remains."
- **Treatment compare:** Spray ($32/acre, 60%, resistance +), Rotate, Wait (up to 25% loss).
- **Harvest inspection card:** stem symptoms, sclerotia found, grade deduction.
- **Resistance meter.**

## Feedback and consequences

- **Before:** $32 x acres, window, PHI, resistance and loss-avoided range.
- **After:** pressure delta, ledger, journal.
- **At harvest:** "Sclerotinia reduced grade on this lot" with the settled number.
- **No overclaim:** treated does not mean safe.
- **Advisory band** never money.
- **Sale:** loss follows the lot everywhere.
- **Receipt:** the spray ends in-dialog with the honest line - "Treated - about 60 of 100 controlled; the harvest inspection still decides" - then $32 x acres, pressure delta and resistance, with "Do another field" and "Done".
- **Deal line:** Review pairs the price with the residual-risk sentence - "Spray 40 acres - $1,280 - expect about 6 in 10 pressure points controlled" - so the player buys a range, not a guarantee.

## Progression and unlocks

- Basic scouting/spray from the first dry bean or sunflower season.
- Harvest-inspection detail after the first affected lot.
- Resistance management after a repeated spray.
- Mastery: a profitable season with low resistance and a documented treated-versus-untreated comparison where supported.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "The crop is past the vulnerable stage." | Plan earlier next season |
| No cash | "The spray needs $1,280; you have $500." | Sell, borrow, spray fewer acres |
| PHI blocked | "Too close to harvest." | Harvest and inspect |
| Weather-washed | "Rain reduced the protectant." | Re-apply inside the window |
| Harvest outbreak | "Sclerotinia found at completion." | Sell at settled grade; plan next year |
| Duplicate | "Already treated - no double charge." | Field history |
| Forged efficacy | No efficacy field | Read-only profile |

## Workers and automation

- Scouting crew; agronomist canopy-risk summary.
- Automation: wetness alert, "queue spray for approval", harvest-inspection reminder.
- No auto-spray.

## Accessibility and comfort

- Keyboard path through canopy card, gauge and confirm.
- Status uses icon + word + color.
- Units: hours, $, acres, bu, days.
- Reduced motion; screen-reader chart summaries.
- Harvest result announced as text.
- At 360 px the canopy card, compare and harvest inspection stack without horizontal overflow, and the efficacy panel stays a sentence.
- 44 px targets on the mode chips and confirm; axe clean with the drawer open; the harvest card's accessible name includes "found" or "not found".

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop and seen a canopy risk card.
- **Likely misconception:** a spray ends the disease. The efficacy honesty panel says about 60 of 100 pressure points are controlled, and the harvest card settles what remained.
- **First success:** scout a damp canopy, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness, the pressure gauge, the 60% efficacy, the window and PHI, then harvest inspection.
- **Safe practice:** a refused spray changes nothing, and the harvest inspection happens before any sale.

## Usability risks

- **Believing treated means safe** - prevention: "treated does not mean safe" plus residual-risk language; recovery: the harvest inspection shows the settled level.
- **Being surprised at completion** - prevention: the harvest card announces sclerotinia at completion; recovery: the grade deduction is explained beside the season history.
- **Spraying past PHI** - prevention: the PHI is shown in the window strip; recovery: harvest and inspect is offered instead.
- **Repeating one mode** - prevention: the resistance meter; recovery: rotate is offered in the compare.
- **An uninspected harvest lot read as disease-free** - prevention: the lot says "inspection pending" and the sell control waits; recovery: Inspect at harvest runs first.
- **A disabled spray with an invisible PHI reason** - prevention: the control states "PHI - 5 days to harvest"; recovery: Harvest and inspect is offered beside it.

## Emotional experience and pacing

- **Before:** watchfulness as the bean canopy closes in cool damp weather.
- **During:** sober hedging - a decent but imperfect tool.
- **After:** honest acceptance; no false safety.
- **Peak and ending:** the harvest inspection is the ending; the spray decision is the peak.

## Juice and feedback moments

- **Spray work order** (level 2): ledger and journal post once with the efficacy note; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): stem symptoms and grade deduction in plain text; reduced motion: static; sound: none.
- **Canopy risk card** (level 1): wetness and canopy update with a sentence; reduced motion: same; sound: none.

## Open questions

- Should dry beans and sunflowers share one tutorial, given the same disease story?
- Does the completion-time reveal teach more than a mid-season gauge?
- Is 60% efficacy better taught as a number or as a worked example?

## Acceptance criteria

- [ ] A student understands the 60% efficacy and 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes completion-time loss correctly.
- [ ] No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or harvest card; efficacy reads as words.
- [ ] Acres is bounded and defaults to the field; hours, $ and days carry units at every step.
- [ ] The Review step shows cost, window and PHI before commitment, and the receipt repeats the residual-risk line.
- [ ] An uninspected lot is "inspection pending", not clean; a disabled spray states its PHI block.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the completion-time harvest message.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path, wetness thresholds.
- Degree-day band (advisory-only today), threshold formula, resistance constants.
- Grade-loss settlement at each outlet.
