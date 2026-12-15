# Phosphate and potash fertilizer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-02-phosphate-potash-fertilizer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The soil test says your ground is running out of phosphorus and potash. You can build the bank back up this fall or just replace what the crop took - and next harvest tells you which choice was right. When the field borders the creek, a storm right after spreading teaches you why buffer strips exist.

## Goals

- Let the player buy and apply P and K as real, priced inputs with inventory.
- Show the soil bank and the crop's removal side by side, so build-up vs maintenance is a visible choice.
- Make runoff a real risk: near water or before heavy rain, applied P and K can leave the field and the money leaves with them.
- Tie soil sufficiency to yield and to the harvest report.
- Keep best and worst use observable, never hidden.

## Where it appears

- **Guided Farm:** `Soil bank` card in the field drawer with P and K bars; `Spread P/K before planting` suggestion; `Runoff watch` alert on fields near a watercourse; harvest `Nutrient removal` line.
- **Manual:** `More tools` -> `Nutrients` -> `Apply fertilizer`; product picker showing P2O5 / K2O content; field soil panel.
- **AI cockpit:** a nutrient timeline with product, rate, runoff risk, cost and the model's reason.

## Core loop

1. **Notice** - the soil test card says `P low - 9 kg/ha; K medium - 120 kg/ha`.
2. **Read** - the bank card shows sufficiency bands, last season's removal and the price per kg.
3. **Plan** - the player chooses a build-up rate or the maintenance rate and reads the runoff risk from slope, buffer distance and the forecast.
4. **Confirm** - the review shows cost, the bank after spreading, and the runoff risk band.
5. **See** - the bank rises on the soil card, and the harvest removal receipt shows what the crop took back out, ready for next year's decision.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy P/K | Shop > Inputs | Product, quantity | Debits cash once, adds inventory |
| Apply P/K | Field -> Nutrients | Field, product, rate | Queues the application, consumes inventory |
| Choose build-up rate | Application wizard | Rate | Shows the bank target and the cost per kg |
| Choose maintenance rate | Application wizard | Rate | Prefills last year's crop removal |
| View runoff risk | Wizard preview | Slope, buffer, forecast | Predicts how much may leave the field |
| View removal receipt | Harvest report | Season | Shows P/K removed by the crop |
| Open soil test | Field -> Soil | - | Full soil panel with P, K, pH, N, organic matter |

- The rate is a bounded stepper (unit chip `kg/ha` or `lb/ac`, default at maintenance or the build-up target the player picked), clamped on blur; the product picker names `P2O5` / `K2O` content and price, and the field is a picker showing its P and K bands rather than an id.

## Screens and panels

- **Soil bank card:** two horizontal bars for P and K with the current value, the sufficiency band and a word (`low`, `target`, `high`), plus `Last removal: -18 kg P, -24 kg K`.
- **Runoff risk panel:** a small field-to-water diagram with buffer distance, slope, the next rain, and a risk band. When risk is high the `Apply` button stays available but the warning is unmissable and the expected loss is shown.
- **Application wizard:** Field -> Product and rate -> Review. The rate input prefills with maintenance or build-up; the review shows the bank before and after.
- **Inventory card:** P2O5 and K2O on hand, average price and expiry.
- **History:** applications by field and season with the bank trend.
- **Empty state:** `No phosphate in the shed` with a `Buy` shortcut.

## Feedback and consequences

- **Before commitment:** cost, bank after application, runoff risk band and expected loss in high risk, and the crop removal estimate.
- **On application:** inventory down, cash down once, a journal line and a plan-queue card.
- **After spreading:** the bank rises by the applied amount; the field delta card shows it.
- **At harvest:** the removal receipt closes the loop and offers `Use last removal` for next season's rate.
- **Warnings:** `Heavy rain within 48h - up to 30% may run off`, `This field is within 10 m of the creek - buffer recommended`, `Rate above the crop's one-season need - the surplus stays banked`.
- **In-dialog receipt:** spreading ends on a receipt with the field, product, rate, bank before -> after in kg, runoff band, cost and the plan-queue day, with `Spread another field` beside `Done`.
- **The deal before the commitment:** the review shows the bank before and after, the removal estimate, the runoff band and the expected loss in high risk, the cost and the cash after together, with the runoff number labelled an estimate.

## Progression and unlocks

- Unlocks with the first soil test or the `Feed the soil` objective.
- Tutorial 1: read the bank card. Tutorial 2: apply a maintenance rate. Tutorial 3: compare removal with the bank after harvest.
- Later layers: variable rate by zone, a two-year build-up plan, and a `Bank keeper` badge for reaching target P and K without runoff.

## Failure and recovery

- `No phosphate in inventory.` Offers `Buy` and keeps the form filled.
- `This field is frozen - spreading is not possible today.` Offers the next window.
- `The application would wash into the creek.` Shows the buffer gap and suggests a dry window or a different field; it does not silently apply.
- `That product does not contain K2O.` Suggests the correct product.
- A rejected application consumes nothing and changes no soil.

## Workers and automation

- Spreading runs as a work order with a machine and crew; the plan queue shows hours and fuel.
- The player can save a `maintenance` template that prefills last season's removal.
- Automation may suggest the best window, but spreading stays a confirmed action.
- The AI cockpit shows the model's product, rate and window choice with the runoff risk it read.

## Accessibility and comfort

- P and K are written as `P2O5` and `K2O` with a plain-language gloss on first use.
- Rates follow the unit setting (kg/ha or lb/ac) and always show the unit.
- Risk bands carry words as well as colour; the field-to-water diagram has a text summary.
- The wizard is keyboard-complete; focus returns to the field card on close.
- Reduced motion keeps the bank bars instant.
- At 360 px the bank card, the runoff diagram (as its text summary) and the wizard stack in one column with no horizontal overflow, and rate steppers keep 44 px targets.
- Axe is clean with the wizard open (no serious/critical); `P2O5` and `K2O` are expanded in the label's accessible name, and the risk band is announced as its word.

## Player mental model and learnability

- **Prerequisites:** the student can read a soil test and knows a crop removes nutrients at harvest.
- **Likely misconception:** any P/K application is a gain. Near water or before heavy rain it can run off, so the runoff panel must price the expected loss next to the bank change.
- **First success:** apply the maintenance rate and see last season's removal prefilled and the bank held at target.
- **Teaching order:** read the bank card, choose maintenance vs build-up, read the runoff risk, apply, read the harvest removal receipt.
- **Safe practice:** a flat, dry field away from the creek for the first application.

## Usability risks

- **Spreading right before heavy rain** - prevention: the runoff band is unmissable and shows expected loss when risk is high; recovery: the wizard offers a dry window or another field without discarding the rate.
- **Treating build-up as always better** - prevention: the bank card shows the cost per kg and the crop's one-season need; recovery: the history trend shows the banked surplus and lets the player drop to maintenance.
- **Losing the removal number for next year** - prevention: the harvest receipt offers `Use last removal`; recovery: it is also stored in History by field and season.
- **A runoff percentage read as a settled loss** - prevention: the panel labels it an estimate driven by slope, buffer and forecast, and shows the band as a range; recovery: the harvest report shows the actual bank change.
- **A missing soil-test value read as sufficient** - prevention: an untested field shows `P not tested` / `K not tested` and the card offers a soil test instead of drawing a mid-band bar; recovery: the bank card fills with the sourced value after the test.

## Emotional experience and pacing

- **Before:** a diagnosis - the ground is running down.
- **During:** an investment decision with a visible environmental stake.
- **After:** quiet confidence if the bank rose without runoff; a lesson if the creek took some.
- **Peak and ending:** the harvest removal receipt is the ending - it closes the loop from spread to crop to next year's plan.

## Juice and feedback moments

- **Bank bars rise after spreading** (level 2): the P and K bars step up with the sufficiency word; reduced motion: instant values; sound: none.
- **Runoff risk high** (level 1): the field-to-water diagram shows the buffer gap and the expected loss; reduced motion: same diagram, text summary; sound: none.
- **Removal receipt at harvest** (level 2): the removed kilograms count out beside the bank; reduced motion: final values; sound: none.

## Open questions

- Should runoff risk be shown in kilograms, dollars or both?
- Is a five-year build-up plan too long for a student to feel, and should the bank card show a one-season goal instead?
- How close to the creek should "near water" be for the warning to bite without feeling arbitrary?

## Acceptance criteria

- [ ] A student can explain the difference between build-up and maintenance after one application.
- [ ] Runoff risk and its expected cost are visible before spreading, especially near water.
- [ ] The harvest removal receipt can be reused as next season's rate.
- [ ] Soil P and K visibly rise and the crop responds in the season report.
- [ ] Cash and inventory move exactly once per action.
- [ ] Rejections are specific, non-destructive and leave a next step.
- [ ] No raw tool name, JSON or product id appears on the P/K surface; products are chosen by name with their P2O5 / K2O content.
- [ ] Rates are bounded, unit-labelled and defaulted, and the runoff figure is labelled an estimate, not a settled loss.
- [ ] The review shows the bank before and after, runoff band and expected loss, cost and cash after together, and spreading ends in a receipt.
- [ ] An untested field shows `P not tested` / `K not tested`, never a mid-band bar; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The soil bank, uptake and removal maths, runoff thresholds, yield response and expiry rules are engine-owned.
- Whether a watercourse buffer is a hard block or a priced risk is an engine rule; the UI must show whichever is true.
- Per-bushel removal ratios come from the catalog.
