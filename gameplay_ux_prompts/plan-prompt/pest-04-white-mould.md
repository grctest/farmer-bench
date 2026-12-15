# White mould - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-04-white-mould.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A cool, foggy stretch settles over your soybeans while the canopy closes. Weeks later you pull a stem and find the white fuzzy mould and hard black sclerotia. You are the grower who has to respect how hard this disease is to stop: a $28/acre spray that only works 55% of the time, and a harvest that reveals what you missed.

## Goals

- Make cool, wet canopy conditions the visible driver of white mould risk.
- Set honest expectations for a **55% efficacy** treatment: it helps, it does not guarantee.
- Show that the disease can be settled at harvest/crop completion, so scouting alone does not tell the whole story.
- Let the player see the 22% maximum loss on grade and yield.
- Make resistance from repeated same-mode sprays visible.
- Keep the 380 degree-day band advisory, not a promise.

## Where it appears

- **Guided Farm:** soybean field health card "White mould" chip; canopy-closure and humidity banner; Inbox "Cool wet spell - white mould risk"; Plan-queue "Scout soybeans" / "Fungicide pass"; harvest card "White mould found at harvest"; suggestion "This canopy is dense - consider a pass"; journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; harvest inspection; pest encyclopedia; field history.
- **AI cockpit:** wetness/canopy chart, pressure curve, threshold, treatment trace, harvest-time disease attribution, resistance state.

## Core loop

1. **Notice** a cool wet spell or a scouting note.
2. **Inspect** canopy, wetness hours, stage, pressure and threshold.
3. **Choose** a $28/acre fungicide, a different mode, or wait.
4. **Confirm** with cost, window, PHI, efficacy and resistance warnings.
5. **See** pressure change now, and a harvest inspection later.
6. **Harvest** and read the white-mould grade/yield hit.
7. **Review** whether the pass paid at only 55% efficacy.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Pressure, canopy, stage, lesion/stem signs |
| Read profile | Disease chip -> Details | - | Host, wetness threshold, $28/acre, 55% efficacy, 22% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $28/acre charged |
| Inspect at harvest | Harvest card -> Inspect | Lot | Reveals harvest-time disease level |
| Set alert | Drawer -> Bell | Wetness or stage | Inbox alert |
| Sell | Market -> Sell | Lot, quantity | Settled grade priced at every outlet |
| Set acres | Spray form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $28 x acres and the resistance delta preview live |
- **Picker over id:** the field and mode come from labelled pickers with the last-used date and resistance level beside each; the harvest lot is picked in the inspection, never typed.

## Screens and panels

- **Canopy risk card:** canopy density, wetness hours, temperature band, and a plain risk sentence.
- **Pressure gauge** with threshold and an advisory forecast ghost.
- **Efficacy honesty panel:** "A spray controls about 55 out of 100 pressure points - expect some loss even after treatment."
- **Treatment compare:** Spray ($28/acre, 55%, resistance +), Rotate mode, Wait (up to 22% loss).
- **Harvest inspection card:** stem symptoms, grade deduction and a plain "found / not found" result.
- **Resistance meter** and mode history.

## Feedback and consequences

- **Before:** $28 x acres, window, PHI, resistance delta and a realistic loss-avoided range.
- **After:** pressure delta, ledger line and journal.
- **At harvest:** "White mould reduced this lot's grade - X bu equivalent" with the settled number.
- **No overclaim:** the UI never says "treated, so safe"; it says "treated - residual risk remains".
- **Advisory band** never rendered as dollars.
- **Sale:** loss follows the lot to every buyer.
- **Receipt:** the spray ends in-dialog with the honesty line first - "Treated - about 55 of 100 pressure points controlled; residual risk remains" - then $28 x acres, pressure delta and resistance, with "Do another field" and "Done".
- **Deal line:** Review repeats the efficacy caveat beside the price - "Spray 40 acres - $1,120 - expect about half of the pressure controlled" - so the player commits to a range, not a promise.

## Progression and unlocks

- Basic scouting/spray from first soybean season.
- Harvest inspection detail after the first moldy lot.
- Resistance management after a repeated spray.
- Mastery: profitable white mould year, low resistance, and a documented comparison of treated versus untreated strips if the player sim supports it.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "The crop is past the vulnerable stage." | Plan earlier next season |
| No cash | "The spray needs $1,120; you have $400." | Sell, borrow, treat fewer acres |
| PHI blocked | "Too close to harvest." | Harvest and inspect |
| Weather-washed | "Rain reduced the protectant." | Re-apply inside the window or accept |
| Harvest outbreak | "White mould found at harvest." | Sell at settled grade; learn for next year |
| Duplicate | "Already treated - no double charge." | Field history |
| Caller-forged efficacy | No efficacy field | Read-only profile |

## Workers and automation

- Scouting crew; agronomist explains canopy risk and the 55% efficacy.
- Automation: wetness alerts, "queue spray for approval", harvest-inspection reminder.
- No auto-spray; player confirms cost and window.

## Accessibility and comfort

- Keyboard path through canopy card, gauge and confirm.
- Wetness and pressure have text values; status is icon + word.
- Units: hours, $, acres, bu, days.
- Reduced motion; screen-reader summaries for charts.
- The harvest inspection result is announced as text, not color alone.
- At 360 px the compare, honesty panel and harvest inspection stack with no horizontal overflow; the efficacy panel stays a sentence, not a chart.
- 44 px targets on the mode chips and confirm; axe clean with the drawer open; the harvest result's accessible name says "found" or "not found" in words.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a soybean field and knows a canopy can trap moisture.
- **Likely misconception:** a treated field is safe. The efficacy honesty panel says a spray controls about 55 of 100 pressure points, and the post-spray copy reads "treated - residual risk remains".
- **First success:** scout in a cool wet spell, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness, the pressure gauge, the 55% efficacy reality, the window and PHI, then the harvest inspection.
- **Safe practice:** every rejection is recoverable, and a refused spray leaves the field and cash untouched.

## Usability risks

- **Over-trusting the spray** - prevention: the honesty panel and the residual-risk language appear before and after; recovery: the harvest inspection shows what remained.
- **Being surprised by disease at harvest** - prevention: the harvest card announces "White mould found at harvest"; recovery: the settled grade deduction is explained beside the scouting history.
- **Treating the advisory band as a loss estimate** - prevention: the ghost forecast is tagged Advisory and never money; recovery: only the settled harvest attribution shows dollars.
- **Repeating one mode** - prevention: the resistance meter with mode history; recovery: the rotate-mode option is in the treatment compare.
- **An uninspected harvest lot read as clean** - prevention: it reads "not inspected" with the grade marked provisional, never a green check; recovery: Inspect at harvest runs before the sale control enables.
- **A disabled Rotate mode with no reason** - prevention: each mode chip shows its block ("PHI - 9 days to harvest") in text; recovery: the compare keeps Wait and Harvest visible.

## Emotional experience and pacing

- **Before:** unease - fog, closed canopy, a disease that hides.
- **During:** sober calculation - a modest tool against a stubborn disease.
- **After:** acceptance with an honest number; no false safety.
- **Peak and ending:** the harvest inspection card is the ending; the decision to spend $28/acre knowing it is 55% effective is the peak.

## Juice and feedback moments

- **Spray work order** (level 2): ledger line and journal post once with the efficacy reminder; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): the card reads found or not found with the grade deduction; reduced motion: static text; sound: none.
- **Canopy risk card** (level 1): humidity and canopy values update with a plain sentence; reduced motion: same; sound: none.

## Open questions

- Is a 55% efficacy spray worth offering in a student's first season, or should wait be the default lesson?
- Does the harvest inspection teach more than the in-season gauge?
- How should the game explain sclerotia without a pathology lecture?

## Acceptance criteria

- [ ] A student understands that a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes loss to white mould at harvest.
- [ ] No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or receipt; efficacy is stated in words ("about 55 of 100").
- [ ] Acres is bounded and defaults to the field; cost, PHI and day units are labelled at every step.
- [ ] The Review step shows the price beside the honest control range, and the receipt repeats it rather than claiming safety.
- [ ] An uninspected lot is "not inspected", not clean; a disabled mode names its block in text.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the "treated - residual risk remains" copy.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time sclerotinia path, wetness thresholds.
- Degree-day band (advisory-only today), threshold formula, resistance constants.
- How grade loss and mycotoxin-style quality settle at each outlet.
