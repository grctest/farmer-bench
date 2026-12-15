# Lime-and-pH farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/58-lime-ph-farmer.md`. Focus: the Guided Farm experience of correcting soil pH so the rest of the fertility budget actually works.

## Player fantasy

You are the soil doctor. The pH number is the gatekeeper: until it is right, every dollar of fertilizer is half wasted. You want to feel the diagnosis - sample, read, decide - and then the slow, satisfying correction as a sour field turns sweet and the crop responds.

## Goals

- **Diagnose honestly**: pH, soil class, nutrient pools, lime history and sufficiency in one read.
- **Test before treating**: a soil test with a real turnaround, a real cost and a result you can read.
- **Recommend with a target**: lime tons per acre per zone against a target pH, not a blind rate.
- **Apply correctly**: order lime, spread it with a machine and operator, and see the soil change.
- **Watch the seasons**: lime ages; a stale application is not a fresh one.
- **Spend wisely**: compare test, lime, spreading and fuel costs with the yield they protect.

## Where it appears

- **Guided Farm:** a Soil desk with a field pH card; a Test drawer; a Lime recommendation panel; a Spreader dialog; a Sufficiency view; suggestion cards ("Field 2 pH 5.4 - lime would pay in 2 seasons"); journal and inbox.
- **Manual:** the field-work, observability, variable-rate and inputs tool groups - field status, soil report, nutrient status, soil test, recommend lime, apply lime, order input - with field, zone and spreader pickers.
- **AI cockpit:** a pH view of calls and deltas - pH before/after, lime applied, sufficiency factor, cost, rejected calls with codes.

## Core loop

1. **Notice** the field pH card: pH, soil class, sufficiency band, lime age, and the next enabling action.
2. **Choose** test, recommend, order or apply.
3. **Confirm** after a preview: test cost and turnaround, tons per acre, spreader and operator, total cost, expected pH change and payback note.
4. **See** the result: the pH value moves, the sufficiency factor updates, the journal records it, and the cost posts.
5. **Plan** the next season's test and the next field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read soil status | Soil desk > Field card | Field | pH, class, nutrients, lime history, sufficiency |
| Sample and test | Test drawer > Soil test | Field, standard or precision grid, optional zone | Posts the test cost; result arrives after 1-3 business days |
| Recommend lime | Lime panel > Recommend | Field, target pH, optional buffer pH | Tons per acre per zone |
| Order lime | Lime panel > Order | Product, tons | Adds lime to inventory at the quote |
| Apply lime | Spreader dialog > Apply | Field, tons per acre, zones, spreader, operator | Creates the lime work order and spreads it |
| Read budget | Soil desk > Budget | Field | Planned versus actual spend for the field |
| Review a lime pass | Spreader dialog > Review | Field or zones, rate, spreader, operator | Reads back t/ac with the lb/ac converter, total tons, hopper capacity and passes needed, machine and operator, cost and the expected pH change; the rate is bounded by the field's buffering clamp and the spreader capacity, and field, zones and spreader are pickers with unavailable reasons |

## Screens and panels

- **Field pH card:** a pH gauge with the sufficiency band shaded, the soil-class ceiling marked separately, lime age in seasons, and the last test date.
- **Test drawer:** cost, sampling mode, field or zone, turnaround, and a results list with completed tests only; pending tests show "result in 2 business days".
- **Lime panel:** target pH input, tons per acre per zone, total tons, cost, spreader capacity, and a "payback beyond this season" note when true.
- **Spreader dialog:** field or zones, rate in t/ac with a lb/ac converter, spreader picker, operator, hopper capacity, and the queued work order.
- **Sufficiency view:** pH factor, nutrient sufficiency per pool, and the one-line explanation of what is limiting.
- **Budget view:** test, lime, spreading, fuel and wear lines against the plan.
- **Empty state:** "No soil test on this field. Test before liming so the rate matches the soil."

## Feedback and consequences

- **Before commitment:** test cost; tons per acre and total cost; the expected pH change; the sufficiency gain; the note that lime ages over seasons.
- **After commitment:** the pH value and sufficiency factor update, a journal line ("Applied 2.2 t/ac lime to Field 6: pH 5.6 -> 6.1; sufficiency +9%"), and the ledger lines.
- **Warnings**: pH below the crop's comfort band, stale lime, a test pending, a spreader too small, lime hopper over capacity.
- **Honest limits:** if a rate is capped by the engine's pH ceiling, the panel says "capped at pH 6.8 - further lime will not raise it".
- **Never hide:** that the soil-class ceiling is separate from pH, or a queued order that has not run.
- **Receipt in the dialog:** after spreading, the dialog keeps the lime receipt - field or zones, t/ac, total tons, cost, pH before -> after (settled, or "settles at the next soil update"), and the sufficiency change - until dismissed; a queued pass's receipt says "queued for day X" and links to the work order.
- **The deal before the commitment:** tons, cost, expected pH change and the payback note share one block above Confirm; the expected pH change is labelled an estimate and the current pH sits next to it.

## Progression and unlocks

- **New player:** one field, one test, one recommendation, one small lime application.
- **Mid game:** precision-grid testing, zones, and the sufficiency view.
- **Later:** multiple fields, a multi-season lime plan, and the budget comparison.
- **Unlock rule:** the lime panel opens after a completed test; zones appear after a precision-grid test.

## Failure and recovery

- "No completed soil test for this field. Test first." -> the test drawer is one tap away with cost and turnaround.
- "Lime spreader capacity 12 t; this job needs 18 t. Two passes will be queued." -> show both passes.
- "pH ceiling reached. More lime will not raise pH further on this soil." -> stop the order.
- "Cash short by $900 for the lime order." -> adjust tons or sell a stored lot.
- Every rejection stays in the journal with the reason and the next valid action; the rate is kept.

## Workers and automation

- Spreading is a work order with a spreader and operator; the queue shows binding, capacity and run day.
- The variable-rate prescription, when available, appears as a zone map the player can review - but lime still settles through the apply action.
- The plan queue stages "test -> recommend -> order -> spread".

## Accessibility and comfort

- Full keyboard path: map -> Soil desk -> field -> panel -> dialog -> confirm; focus is trapped and restored.
- No colour-only sufficiency: each band has a word (low, adequate, high) and a value.
- Units everywhere: pH, t/ac, lb/ac, $, seasons - tabular figures.
- The pH gauge has a numeric alternative readout.
- Reduced motion stops the gauge needle; the value is final.
- 8th-grade copy; "pH", "buffer pH", "CEC" and "sufficiency" are explained on first use.
- At 360 px the lime panel and spreader dialog stack the rate, tons and cost lines without horizontal scroll; Confirm stays a 44 px sticky target.
- Axe serious/critical clean on the soil desk and the spreader dialog; the gauge's accessible name reads "pH 5.6 of 7, adequate band starts at 6.0", matching the visible readout.

## Player mental model and learnability

- **Prerequisites:** soil has a pH; plants like a range; lime raises pH; a test tells you the number.
- **Likely misconception:** lime is a one-time fix. The card must show lime age in seasons, and the panel must say when the next application would pay.
- **First success:** a test result that explains the field, followed by a recommended rate that makes sense.
- **Teaching order:** read pH, test, recommend, apply, watch sufficiency, plan the next season.
- **Safe practice:** practice mode with one field; a test and an application are previewed with cost before they post, and the rate can be changed before spreading.

## Usability risks

- **The recommendation is trusted after an old test** - prevention: a stale test is labelled with its date and the panel asks for a new one before applying; recovery: a one-tap retest.
- **A variable-rate prescription is read as an application** - prevention: lime prescriptions are labelled "plan only - apply lime to spread"; recovery: the apply action takes the zones.
- **pH and the soil-class ceiling are confused** - prevention: the card shows two separate bars with different labels; recovery: the sufficiency view explains which one limits.
- **A queued lime order is counted as applied** - prevention: the field card separates ordered, queued and applied; recovery: the work-order row links to the queue.
- **A missing test result read as pH zero** - prevention: an untested field shows "no test yet" with its last test date greyed, never a 0 gauge; recovery: the test drawer is one tap away with cost and turnaround.
- **A disabled Apply with an invisible reason** - prevention: when cash, hopper capacity or the pH ceiling blocks the pass, the reason is written on the Apply control with the number that blocks it; recovery: the control offers the smallest fix (reduce tons, split passes, stop ordering).

## Emotional experience and pacing

- **Before:** curiosity about a field that has been underperforming.
- **During:** the diagnostic calm of sampling and reading, then the deliberate choice of rate.
- **After:** satisfaction as the number moves and the sufficiency factor rises; patience because lime is slow.
- **Peak and ending:** the peak is a field crossing into the adequate band; the ending is the season budget showing what the correction protected. Remove the feeling of a blind expense: show the payback reasoning.

## Juice and feedback moments

- **Test result arrives** (level 1): the pending row fills with the result and the field card updates; reduced motion: static result; sound: none.
- **Lime applied** (level 2): the pH gauge moves to the settled value and the sufficiency band shifts; reduced motion: final numbers with a 150 ms highlight; sound: a soft spreader rattle, opt-in.
- **Field enters the adequate band** (level 3): the band lights once with the season it took; reduced motion: static band; sound: none.
- **Season budget closes** (level 3): cost and protected yield settle together; reduced motion: final lines; sound: none.

## Open questions

- Should the payback estimate be shown before the first lime application, or only after one season of data?
- Is a zone prescription worth teaching before a single-field rate is mastered?
- How do we show lime's multi-season nature inside a 365-day horizon without making it feel pointless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card separates pH sufficiency from the soil-class yield ceiling.
- [ ] Lime recommendation requires a target pH and shows tons per acre per zone.
- [ ] A pending test is shown as pending, never as a result.
- [ ] The spreader preview shows rate, total tons, capacity, machine and operator before the work order.
- [ ] A stale lime application shows its age and the next decision it implies.
- [ ] The rate is entered in t/ac with the lb/ac equivalent and a bound from the spreader and the field's buffering clamp; field, zones and spreader are pickers.
- [ ] An untested field shows "no test yet", never a zero pH.
- [ ] The spreader dialog keeps its receipt - tons, cost, pH before -> after - until dismissed, and a queued pass is labelled queued.
- [ ] The pH gauge's accessible name matches its visible readout, and axe reports no serious or critical violation on the panel or the dialog.
- [ ] At 360 px the lime panel and spreader dialog have no horizontal overflow.

## Core dependencies (out of scope)

- pH buffering, lime reaction and nutrient-sufficiency curves are engine models.
- Soil-class yield multipliers and lime staleness are engine/catalog truth.
- Soil-test cost, turnaround and business-day scheduling are engine rules.
- Lime price, spreader capacity and work-order settlement are catalog/engine authority.
