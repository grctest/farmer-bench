# Lime and soil pH - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/58-lime-ph-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Lime card is a real decision surface with a pH verdict, engine recommendation, spreader kit state and prefilled apply, but the diagnostic loop the prompt builds around it - a test drawer with cost and turnaround, a target-pH recommendation, zones, a sufficiency view, a budget and a multi-season plan - is missing.

## What the prompt asks for

- A Soil desk with a field pH card showing pH, soil class, sufficiency band, lime age and the next enabling action.
- A Test drawer: cost, sampling mode, field or zone, turnaround, and completed results only, with pending tests labelled.
- A lime recommendation against a target pH (and optional buffer pH), in tons per acre per zone.
- Ordering lime at the quote, and spreading it through a work order with a spreader and operator.
- The soil change made visible afterwards: pH moves, sufficiency updates, the journal records it and the cost posts.
- Lime aging over seasons, with a stale application distinguished from a fresh one.
- A sufficiency view and a budget view (test, lime, spreading, fuel, wear) against a plan.
- A spreader dialog that reads back t/ac with a lb/ac converter, total tons, hopper capacity and passes, machine, operator, cost and expected pH change.
- Honest limits: a rate capped by the engine ceiling says so; two separate bars for pH and the soil-class ceiling; a queued order is never counted as applied.
- An untested field shows "no test yet", never a zero pH; a blocked Apply names its reason and smallest fix.
- Keyboard path, non-colour sufficiency, units, numeric gauge alternative, reduced motion, 8th-grade copy and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field pH card with band and soil-class ceiling | partial | partial | no | Lime gauge with a target marker (`lime-card.tsx:320-335`) and pH gauges on the Crop desk (`crop-desk.tsx:973-999`); the nutrient line prints the optimal band and `limeNeutralPh` (`crop-desk.tsx:951-961`). No shaded band, no separate ceiling bar. |
| Test drawer with cost, mode, turnaround, pending list | no | partial | no | A generic `soil_test` action exists (`action-catalog.ts:325-330`) with no cost, turnaround, sampling mode or pending-result surface. |
| Recommendation against a target pH, per zone | partial | partial | no | The card repeats the engine's `tonsPerAcre`/`totalTons`/`expectedPh` (`lime-card.tsx:55-88`, `336-351`); no target input, no buffer pH, no zones. |
| Apply with spreader and operator | partial | yes | no | Guided `apply_lime` pre-fills field, tons and spreader (`lime-card.tsx:151-171`, `295-318`); inputs are `tonsPerAcre` and `spreaderId` (`action-fields.ts:565-568`); operator is a raw argument. |
| Work order and queued state | partial | yes | no | The action creates a work order; the card has no queued-versus-applied row, and the receipt is generic (`action-dialog.tsx:883-980`). |
| pH before -> after receipt with sufficiency change | no | no | no | Only the expected delta is printed before Confirm (`lime-card.tsx:346-351`); the receipt keeps money lines and a lime flavour sentence (`action-dialog.tsx:880`, `924-934`). |
| Lime age and staleness | partial | partial | no | Stale badge and lime status badge (`lime-card.tsx:287-294`); no age in seasons and no next-decision line. |
| Sufficiency view | partial | partial | no | pH quality and limiting nutrient in the nutrient check (`crop-desk.tsx:901-914`); no per-pool sufficiency view or one-line "what is limiting". |
| Budget view (test, lime, spreading, fuel, wear) | no | no | no | Nothing aggregates planned versus actual spend per field. |
| Zone prescription | no | no | no | No zone rows for lime; the Zone board is about strips and quality (`field-desk.tsx:725-1031`). |
| Buy lime at the quote | yes | yes | no | "Buy lime" pre-fills the order form; tons on hand from inventory (`lime-card.tsx:116-126`, `248-262`). |
| Spreader kit, capacity and passes | partial | partial | no | Kit badge, attached tractor and calibration note (`lime-card.tsx:91-114`, `233-247`); no hopper capacity or passes needed. |
| Untested field is "no test yet", not zero | yes | partial | no | The verdict is "No pH reported - run a soil test" (`lime-card.tsx:133-135`); the gauge is omitted when pH is absent. |
| Blocked Apply names its reason | partial | partial | no | The disabled Spread button carries a title reason (`lime-card.tsx:300-308`); the reason is a tooltip, not visible text, and no fix is offered. |
| Teaching, glossary and units | partial | partial | no | Lime, pH band and incorporation glossary entries (`glossary.ts:776-800`); pH/t/ac units appear; no lime hint in `hints.ts` and no lesson for `soil-test`. |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The Soil desk does not exist as a place; the Lime card sits inside the Field desk (`field-desk.tsx:1438-1442`) beside the water board, zone board and greenhouse board, so the pH story is one card among many.
- Testing is disconnected from liming: the card never offers a test, and a pending test has no UI, so a stale recommendation cannot be seen as stale by date (`lime-card.tsx:283-294` shows only a badge).
- The recommendation is a settled engine number with no target pH control, no buffer-pH input and no explanation of how tons were chosen.
- Zones are absent even though the Zone board already knows field zones (`field-desk.tsx:557-655`).
- There is no sufficiency view; the player sees a badge percentage but not which pool limits the crop.
- There is no budget view, so the "spend wisely" goal has no surface at all.
- The pH gauge is a plain progress bar: no shaded adequate band, no separate soil-class ceiling, and its accessible text is the generic "value of max (target ...)" from `MetricGauge` (`game-ui.tsx:188-196`).
- The lime receipt does not keep the pH before -> after or the sufficiency change, and a queued pass is not labelled queued.
- Hopper capacity and passes needed are never shown, so a two-pass job looks like one.

## Proposed UX

- **Soil desk section** on the Field desk with one field selected: pH card, Test drawer, Lime panel, Sufficiency view and Budget view as stacked, collapsible cards.
- **pH card:** a gauge with the adequate band shaded, the soil-class ceiling marked as a second, differently labelled bar, lime age in seasons, the last test date and the next enabling action. Missing values say "no test yet" with the last test date greyed - never a zero gauge.
- **Test drawer:** standard or precision-grid sampling, field or zone, cost and turnaround, and a results list of completed tests only; a pending test reads "result in 2 business days" and is never a result.
- **Lime panel:** target pH input (defaulted to the engine band), optional buffer pH, tons per acre per zone, total tons, cost, spreader capacity and the "payback beyond this season" note when true. A capped rate says "capped at pH 6.8 - further lime will not raise it".
- **Spreader dialog:** field or zones, rate in t/ac with the lb/ac equivalent, spreader picker, operator, hopper capacity, passes needed, cost, expected pH change labelled an estimate with the current pH beside it, and a queued work order. The rate is bounded by the field's buffering clamp and the spreader.
- **Sufficiency view:** pH factor, each nutrient pool, and one line naming what limits the crop.
- **Budget view:** test, lime, spreading, fuel and wear lines against the plan for this field.
- **Receipt:** field or zones, t/ac, total tons, cost, pH before -> after (settled or "settles at the next soil update"), sufficiency change, and "queued for day X" with a work-order link when it has not run.
- **Primary flow:** pick field -> read pH card -> test if stale -> read recommendation -> set target -> Review shows tons, cost, pH delta and payback -> Confirm -> receipt -> sufficiency updates next soil read.

## Data and server needs

- Soil-test cost, turnaround and pending state in the action details and in a field projection.
- Zone-level lime advice with a target pH and buffer pH, plus the buffering clamp that bounds the rate.
- Spreader hopper capacity and passes needed from the machinery projection.
- Per-pool sufficiency and the limiting factor, beyond the current badge percentages.
- Budget lines per field: planned versus actual test, lime, spreading, fuel and wear.
- A post-application pH before/after with a settled-versus-estimates label, and the queued work-order id.
- Lime age in seasons on the field observation, distinct from the stale flag.

## Accessibility

- Full keyboard path: map -> Field desk -> field -> pH card -> test or lime panel -> dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:137`, `216-235`).
- No colour-only sufficiency: each band carries a word (low, adequate, high) and a value.
- Units everywhere: pH, t/ac, lb/ac, $, seasons, with tabular figures.
- The pH gauge has a numeric alternative readout and an accessible name that matches the visible text, e.g. "pH 5.6 of 14, target 6.2".
- Reduced motion stops the gauge needle; the final value appears at once.
- 8th-grade copy; pH, buffer pH, CEC and sufficiency are explained on first use.
- At 360 px the lime panel and spreader dialog stack rate, tons and cost without horizontal scroll; Confirm stays a 44 px sticky target.
- Axe serious/critical clean on the desk and the dialog.

## Player mental model and learnability

- **Prerequisites:** soil has a pH; plants like a range; lime raises pH; a test tells you the number.
- **Likely misconception:** lime is a one-time fix. The card must show lime age in seasons, and the panel must say when the next application would pay.
- **First success:** a test result that explains the field, followed by a recommended rate that makes sense.
- **Teaching order:** read pH, test, recommend, apply, watch sufficiency, plan the next season.
- **Safe practice:** practice mode with one field; test and application are previewed with cost before they post, and the rate can change before spreading.

## Usability risks

- **The recommendation is trusted after an old test** - prevention: a stale test is labelled with its date and the panel asks for a new one before applying; recovery: one-tap retest.
- **pH and the soil-class ceiling are confused** - prevention: two separate bars with different labels; recovery: the sufficiency view names which one limits.
- **A queued lime order is counted as applied** - prevention: the field card separates ordered, queued and applied; recovery: the work-order row links to the queue.
- **Trust risk - a missing test result is read as pH zero** - prevention: "no test yet" with the last test date greyed; recovery: the test drawer is one tap away with cost and turnaround.
- **A disabled Apply with an invisible reason** - prevention: the blocking number is written on the control (cash, hopper, ceiling); recovery: the smallest fix (reduce tons, split passes, stop ordering).

## Emotional experience and pacing

- **Before:** curiosity about a field that has been underperforming.
- **During:** the diagnostic calm of sampling and reading, then the deliberate choice of rate.
- **After:** satisfaction as the number moves and sufficiency rises; patience because lime is slow.
- **Peak and ending:** the peak is a field crossing into the adequate band; the ending is the season budget showing what the correction protected. Remove the feeling of blind expense by showing the payback reasoning.

## Juice and feedback moments

- **Test result arrives** (level 1): the pending row fills with the result and the field card updates; reduced motion: static result; sound: none.
- **Lime applied** (level 2): the pH gauge moves to the settled value and the sufficiency band shifts; reduced motion: final numbers with a 150 ms highlight; sound: a soft spreader rattle, opt-in.
- **Field enters the adequate band** (level 3): the band lights once with the season it took; reduced motion: static band; sound: none.
- **Season budget closes** (level 3): cost and protected yield settle together; reduced motion: final lines; sound: none.

## Open questions

- Should the payback estimate appear before the first lime application, or only after one season of data?
- Is a zone prescription worth teaching before a single-field rate is mastered?
- How do we show lime's multi-season nature inside a 365-day horizon without making it feel pointless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card separates pH sufficiency from the soil-class yield ceiling.
- [ ] A lime recommendation requires a target pH and shows tons per acre per zone.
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
