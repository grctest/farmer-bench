# Dry bean sclerotinia - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sclerotinia is a real engine profile with wetness pressure, a spray window, a harvest-time grade settlement and resistance, but the dashboard shows it as one more profile in the generic Crop protection drawer: there is no canopy-risk card, no harvest inspection card, no efficacy honesty panel and no completion-time attribution in the AI trace.

## What the prompt asks for

- Wet, cool canopy conditions as the visible driver on dry beans and sunflowers.
- The story continuing to crop completion/harvest, not ending at scouting.
- Honest expectations for 60% efficacy and a 25% maximum loss, with residual risk stated.
- Respect for the spray window and PHI.
- Resistance that accumulates and is visible.
- A 380 degree-day band kept advisory.
- A loop from noticing damp weather through scouting, spraying, the in-season response, harvest inspection and an economics review.
- A canopy risk card, pressure gauge with advisory ghost, efficacy honesty panel, treatment compare, harvest inspection card and resistance meter.
- A receipt with the residual-risk line and a deal line that pairs price with "about 6 in 10 pressure points controlled".
- A bounded acres stepper defaulting to the field, labelled pickers for host field and mode.
- Specific recoverable failures (out of stage, no cash, PHI blocked, rain-washed, harvest outbreak, duplicate, forged efficacy).
- Crew scouting and guarded automation (no auto-spray).
- Accessibility: icon + word + colour, units (hours, $, acres, bu, days), reduced motion, chart summaries, 360 px stacking, 44 px targets, axe-clean.
- An AI cockpit with wetness/canopy chart, pressure curve, threshold, treatment trace, harvest-time attribution and resistance state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wet canopy as visible driver | partial | partial | no | Field condition card publishes leaf wetness and WFPS rows (`src/_astro/src/components/game/field-stand-card.tsx:340-360`); head-rot alert fires on a wet stand (`src/farmbench/engine/observe-alerts.ts:1370-1390`); no dedicated canopy-risk card |
| Completion-time settlement | yes | yes | partial | `sclerotiniaHarvestSettlement` runs at crop completion (`src/farmbench/engine/crop-completion-harvest.ts:285-345`), zoned path too (`crop-zone-commit.ts:510-520`); the desk only shows attribution (`pest-desk.tsx:463-591`) |
| 60% efficacy / 25% max loss honesty | partial | partial | no | Profile has `treatmentEfficacy: 0.6`, `maxYieldLossPct: 0.25` (`src/farmbench/engine/pests.ts:480-494`); one generic honesty line renders (`pest-desk.tsx:1579`, `src/_astro/src/game/pest-plan.ts:1445-1450`); no "about 60 of 100 pressure points controlled" panel |
| Spray window and PHI | partial | partial | no | Window strip lists PHI/stage facts (`pest-desk.tsx:1848-1866`); label catalog lists PHI days (`:1976-1977`); engine spray window and PHI gates are in `crop-completion-harvest.ts:317-330` and `field-work.ts:374` |
| Resistance accumulates | partial | partial | partial | Persisted same-mode factor and mode history (`pest-desk.tsx:1595-1642`, `:1749-1942`); resistance alert at >= 0.5 (`observe-alerts.ts:2529-2545`) |
| 380 DD band advisory | partial | partial | no | Degree-day block with "Advisory forecast - not a loss estimate" (`pest-desk.tsx:444-461`); threshold is `degreeDayThreshold: 380` (`pests.ts:487`) |
| Treatment compare (spray / rotate / wait) | partial | partial | no | `protectionCompare` renders three option cards (`pest-desk.tsx:1565-1592`; `pest-plan.ts:1378-1442`); rotate is not an option, and no loss-avoided range is shown |
| Harvest inspection card | no | no | no | No stem-symptom / sclerotia-found / grade-deduction card in the desk |
| Receipt + deal line | partial | partial | partial | Generic preview -> receipt (`action-dialog.tsx:428-520`); no residual-risk sentence or "expect about 6 in 10" line |
| Acres bounded / defaulted | partial | partial | no | Generic action form fields (`action-dialog.tsx:340-520`); no crop-specific stepper |
| Picker over id (field, mode) | partial | partial | no | Field/profile is a chip row (`pest-desk.tsx:1487-1508`); mode is not a picker |
| Specific failures | partial | partial | partial | Engine refusals carry reasons (`field-work.ts:295`, `:374`); desk disables spray outside stage (`pest-desk.tsx:1466-1468`) |
| Crew / no auto-spray | partial | partial | no | Scouting crew and spray work orders exist as tools; no automation guard card for sclerotia |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- No canopy-risk card that joins canopy density, wetness hours and temperature into one plain risk sentence; wetness lives in a generic field-condition grid (`field-stand-card.tsx:340-360`).
- No pressure gauge with a threshold notch and an advisory forecast ghost; the ThresholdMeter is shared and generic (`pest-desk.tsx:1649-1702`).
- No efficacy honesty panel: the one `efficacyHonesty` string is a line of text below the compare cards (`pest-desk.tsx:1579`) and does not say "residual risk remains" with the 60/100 framing.
- No harvest inspection card: `sclerotiniaHarvestSettlement` produces pressure, factor and grade (`crop-completion-harvest.ts:328-345`), and `pest-desk.tsx` only lists lots and loss factors generically.
- No resistance meter as a first-class rung; resistance appears in the Review tab and history table, not beside the spray decision.
- The compare has no Rotate option and no "wait - up to 25% loss" range; `protectionCompare` always returns Spray / Release / Wait (`pest-plan.ts:1387-1440`).
- PHI is a line in a strip, not a disabled-state reason next to the spray control; a disabled button uses the generic stage reason (`pest-desk.tsx:1466-1468`).
- No completion-time attribution in the AI trace; the pest domain card only counts `scout_field` / `spray_field` calls (`decision-trace.ts:61-64`).

## Proposed UX

- Add a "Sclerotinia watch" card at the top of the Pest desk for dry bean and sunflower fields: a three-row risk block (canopy density, wetness hours, temperature) with one plain sentence, "Wet canopy for 14 h at 18 °C - white mould can establish in flowering beans", and a pressure gauge whose notch is the action threshold and whose dashed ghost is the advisory degree-day forecast.
- The treatment compare gets three named cards: Spray ($32/acre, about 60 of 100 pressure points controlled, resistance +), Rotate (different mode, no resistance cost), Wait (up to 25% loss at full pressure). Each card states its residual risk.
- The spray Review shows acres (stepper 1..field acres, default the field), cost `$32 x acres`, the window, PHI days, resistance delta and a loss-avoided range; the receipt repeats "Treated - about 60 of 100 controlled; the harvest inspection still decides."
- Add a Harvest inspection card for each dry bean / sunflower lot: stem symptoms found / not found, sclerotia count, settled grade deduction, and "Sell at settled grade" plus "Inspect before you sell". An uninspected lot reads "inspection pending" and the sell action waits.
- Add a resistance meter with four rungs and a sentence: "Two sprays of the same mode - rotate before the third."
- AI trace: one Sclerotinia row naming the pressure driver (wetness + flowering), the treatment decision, and the completion-time grade result, with the advisory band kept separate from the settled number.
- Primary flow: field card -> Sclerotinia chip -> watch card -> Spray / Rotate / Wait -> Review -> Receipt -> at harvest, inspection card -> settled grade -> sale.

## Data and server needs

- The harvest settlement already publishes disease pressure, factor and grade (`crop-completion-harvest.ts:1224-1232`); the desk needs a per-lot inspection projection with `found` / `not found` and the grade deduction, not just a generic factor chip.
- The spray window and PHI need structured `phiDays`, `windowOpens`, `windowCloses` fields on the action view so a disabled spray can state "PHI - 5 days to harvest".
- A resistance delta per spray needs the persisted same-mode factor before and after; today the desk only reads the current factor (`pest-plan.ts:431-470`).
- An advisory vs settled label for the degree-day forecast needs a `basis` field in the desk projection.

## Accessibility

- Status uses icon + word + colour: a leaf icon with "wet canopy", a shield with "treated", a stamp with "settled grade".
- Units are always shown: wetness hours, °C, $/acre, acres, bu, days, PHI days.
- The gauge has `aria-valuetext` "pressure 0.24 of threshold 0.20 - above" and a text sentence beneath.
- The harvest card's accessible name includes "sclerotinia found" or "sclerotinia not found".
- At 360 px the canopy card, compare and harvest inspection stack with no horizontal overflow; mode chips and confirm are 44 px; reduced motion keeps every value static and readable.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop and seen a canopy risk card.
- **Likely misconception:** a spray ends the disease. The honesty panel says about 60 of 100 pressure points are controlled, and the harvest card settles what remained.
- **First success:** scout a damp canopy, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness, the pressure gauge, the 60% efficacy, the window and PHI, then harvest inspection.
- **Safe practice:** a refused spray changes nothing, and inspection happens before any sale.

## Usability risks

- **Believing treated means safe** - prevention: "treated does not mean safe" plus the residual-risk line; recovery: the harvest inspection shows the settled level.
- **Being surprised at completion** - prevention: the harvest card announces sclerotinia at completion; recovery: the deduction is explained beside the season history.
- **Spraying past PHI** - prevention: PHI in the window strip and on the disabled control; recovery: "Harvest and inspect" is offered instead.
- **Repeating one mode** - prevention: the resistance meter; recovery: Rotate is one card away in the compare.
- **An uninspected lot read as disease-free** - prevention: "inspection pending" and the sell control waits; recovery: Inspect at harvest runs first.
- **A disabled spray with an invisible PHI reason** - prevention: "PHI - 5 days to harvest" in text; recovery: the harvest path sits beside it.

## Emotional experience and pacing

- **Before:** watchfulness as the bean canopy closes in cool damp weather.
- **During:** sober hedging - a decent but imperfect tool.
- **After:** honest acceptance, with no false safety.
- **Peak and ending:** the spray decision is the peak; the harvest inspection is the ending.

## Juice and feedback moments

- **Spray work order** (level 2): the ledger and journal post once with the efficacy note; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): stem symptoms and grade deduction in plain text; reduced motion: static; sound: none.
- **Canopy risk card** (level 1): wetness and canopy update with a sentence; reduced motion: same; sound: none.

## Open questions

- Should dry beans and sunflowers share one tutorial, given the same disease story?
- Does the completion-time reveal teach more than a mid-season gauge?
- Is 60% efficacy better taught as a number or as a worked example?

## Acceptance criteria

- [ ] A student understands the 60% efficacy and the 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible at the spray decision.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes completion-time loss correctly.
- [ ] No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or harvest card; efficacy reads as words.
- [ ] Acres is bounded and defaults to the field; hours, $ and days carry units at every step.
- [ ] Review shows cost, window and PHI before commitment, and the receipt repeats the residual-risk line.
- [ ] An uninspected lot is "inspection pending", not clean; a disabled spray states its PHI block.
- [ ] At 360 px there is no overflow and axe is clean with the drawer open; a test names the completion-time harvest message.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path and wetness thresholds.
- Degree-day band (advisory-only today), threshold formula and resistance constants.
- Grade-loss settlement at each outlet.
- A per-lot harvest inspection record with stem symptoms and sclerotia counts.
