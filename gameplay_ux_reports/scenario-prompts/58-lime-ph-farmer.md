# Lime and pH - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/58-lime-ph-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the current `LimeCard` is a genuine diagnosis surface: it reads per-field pH against a target band, labels a field "Acidic - lime will help" or "At ceiling - cannot lime", shows a stale-lime flag, prints an engine t/ac recommendation with an expected pH delta explicitly marked "est.", and offers a kit-install enabling action before spreading. That is more support than the old report credited. What is absent is the *test → recommend → order → apply* story as a guided sequence: no soil-test drawer with cost/turnaround and a results list, no pH gauge with a sufficiency band separate from the soil-class ceiling, no spreader dialog with a t/ac↔lb/ac converter and pass count, no sufficiency or budget view, and no persistent lime receipt. The strongest new finding is that the ceiling and "no field reports soil pH yet" states are already honest (`src/_astro/src/components/game/lime-card.tsx:135-149`, `271`), so the design can build on real semantics.

## What the prompt asks for

- A Soil desk with a field pH card, a Test drawer, a Lime recommendation panel, a Spreader dialog, a Sufficiency view and a budget view.
- A pH gauge with the sufficiency band shaded and the soil-class ceiling marked *separately*, plus lime age in seasons and the last test date.
- A soil test with a real cost, a sampling mode (standard or precision grid), optional zone, a 1-3 business-day turnaround, and a results list showing completed tests only.
- A recommendation that requires a target pH and yields tons per acre per zone, ordered in t/ac with an lb/ac converter, spreader capacity and passes needed.
- A spreader dialog with field/zone, rate, spreader and operator pickers, hopper capacity and the queued work order; rate bounded by the engine's buffering clamp and spreader capacity.
- Honest limits: "capped at pH 6.8 - further lime will not raise it", stale applications, a pending test shown as pending, and a queued pass shown as queued.
- A receipt in the dialog (field/zones, t/ac, total tons, cost, pH before→after settled or pending, sufficiency change) that persists until dismissed.
- A payback note when lime protects yield beyond this season, and a budget view separating test, lime, spreading, fuel and wear.
- Keyboard path, word+value bands, tabular units (pH, t/ac, lb/ac, $, seasons), numeric alternative to the gauge, reduced motion, first-use explanations of pH/buffer pH/CEC/sufficiency, 360 px stacked dialog and axe-clean.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field pH card with sufficiency + class ceiling | partial | partial | no | Lime card prints pH, verdict and expected pH vs target (`lime-card.tsx:276-351`); no shaded gauge or separate ceiling bar. |
| pH verdict / "Acidic - lime will help" | yes | partial | no | `limeVerdict()` returns four plain verdicts including "At ceiling - cannot lime" (`lime-card.tsx:129-149`). |
| Stale lime shown with an age | yes | partial | no | `limeFieldRows()` carries `stale` from `limeStale` (`lime-card.tsx:50-90`). |
| Soil test drawer with cost, mode, turnaround, results | no | partial | no | No test surface; hint says "Soil test first" (`hints.ts:8-9`) and verdict says "No pH reported - run a soil test" (`lime-card.tsx:135`). |
| Pending test shown as pending, never a result | no | no | no | No test records rendered anywhere in the game components. |
| Recommendation requires target pH; t/ac per zone | partial | partial | no | Engine `tonsPerAcre` and `expectedPh` are printed with target basis (`lime-card.tsx:339-351`); no target-pH input or zone rows in the UI. |
| Lime on hand / Buy lime | yes | yes | no | `limeTonsOnHand()` and a Buy lime button prefilling `order_input` (`lime-card.tsx:118-126`, `249-263`). |
| Spreader kit requirement + enabling action | yes | yes | no | Spreader rows and "Add lime kit to a spreader first" / "No lime kit installed" (`lime-card.tsx:92-116`, `236-241`, `304-313`). |
| Apply lime with rate, spreader, operator picker | partial | yes | no | "Spread lime" button prefills `apply_lime` with field, rate and kitted machine (`lime-card.tsx:296-318`); operator is left to the generic form. |
| t/ac with lb/ac converter and capacity/passes | no | partial | no | Rate prints only t/ac (`lime-card.tsx:339-345`); no converter, hopper capacity or pass count. |
| Buffering clamp / pH ceiling bound | partial | partial | no | "At ceiling - cannot lime" and "No lime rate recommended" (`lime-card.tsx:141-147`, `307-308`); the blocking number is not written on Apply. |
| Sufficiency view (factor per pool, limiting line) | partial | partial | no | Crop desk shows a sufficiency "Not published" state (`crop-desk.tsx:938`); input-plan has nutrient gauges (`input-plan.ts:206-264`). |
| Budget view (test/lime/spreading/fuel/wear) | no | partial | no | No field budget surface; finance desk carries ledger lines generically. |
| Persistent lime receipt / queued label | no | no | no | Generic receipt stage exists (`action-dialog.tsx:1043-1083`) but keeps only call lines, not a pH before→after stand receipt. |
| Glossary / teaching | partial | partial | no | `lime` and `ph-band` have glossary entries (`glossary.ts:777-792`); buffer pH, CEC and sufficiency do not. |

## Gaps

- **No Soil desk to compose the loop.** The lime card (`lime-card.tsx:207-381`) sits inside the Crop desk; pH, lime requisition and spreading are split across it, the Shop and the generic action dialog.
- **No test step.** The card can only say "No pH reported - run a soil test" (`lime-card.tsx:135`) and "No lime rate recommended" (`lime-card.tsx:307-308`); there is no drawer that prices a test, states a turnaround or lists returned results. The first success in the prompt - a test result that explains the field - is impossible.
- **No separate ceiling display.** The verdict distinguishes the ceiling from the target (`lime-card.tsx:141-147`) but there is no two-bar card; a player can still confuse the soil-class ceiling with pH sufficiency.
- **Rate is incomplete.** t/ac is printed as an engine fact (`lime-card.tsx:339-351`) with no lb/ac converter, spreader capacity, passes-needed, or a bound written on the Apply control; a cash or ceiling block appears only as an action `reason` (`lime-card.tsx:304-308`).
- **No spreader dialog of its own.** The "Spread lime" button only prefills fields (`lime-card.tsx:312-313`); operator, zones, hopper capacity and the expected-pH-change block above Confirm are not assembled.
- **No sufficiency/budget views.** Nutrient gauges exist in `input-plan.ts:206-264` but the sufficiency factor and a "what is limiting" line are not rendered as a field-facing view; no budget lines reconcile test/lime/spreading/fuel/wear.
- **No receipt persistence or queued/apply distinction** after spreading.
- **Missing first-use terms.** Buffer pH, CEC and sufficiency have no glossary entries, though `lime` and `ph-band` do (`glossary.ts:777-792`).

## Proposed UX

- **One Soil desk** with a field pH card on top, then tabs Test / Recommend / Apply, and Sufficiency and Budget views below. Reuse Card, Tabs, Badge, MetricGauge and the generic action dialog; no new navigation shell.
- **Field pH card:** two separate bars - a pH gauge with the sufficiency band shaded and a soil-class ceiling marker with its own label - plus lime age in seasons, last test date and a stale chip (`lime-card.tsx:50-90`). An untested field shows "no test yet" with a greyed date, never a 0 gauge. The accessible name reads "pH 5.6 of 7, adequate band starts at 6.0", matching the visible readout.
- **Test drawer:** sampling mode (standard/precision grid), field or zone picker, cost and a turnaround in business days, and a results list of *completed* tests only. Pending entries show "result in N business days" with the posted day. The drawer reuses `action-dialog.tsx` for the order of the test, with cost above Confirm.
- **Lime panel:** target-pH input (defaulted from the engine recommendation), tons/ac per zone, total tons, cost, spreader capacity, and a payback note when it protects yield beyond this season. When the engine caps the rate, print "capped at pH 6.8 - further lime will not raise it" beside the rate. Above Confirm, tons, cost, expected pH change (labelled estimate) and current pH share one "The deal" block (`action-dialog.tsx:753-784`).
- **Spreader dialog:** field/zones picker, rate in t/ac with an inline lb/ac converter, spreader and operator pickers from `entity-options.ts`, hopper capacity and passes needed, and the engine's buffering clamp as the rate's max. A blocked Apply writes "cash short $900", "hopper 12 t, job 18 t - two passes" or "pH ceiling reached" on the control, with the smallest fix (`action-dialog.tsx:846-858`).
- **Sufficiency view:** pH factor, nutrient sufficiency per pool from `input-plan.ts:206-264`, and a one-line "what is limiting" that separates pH sufficiency from the class ceiling.
- **Budget view:** test, lime, spreading, fuel and wear lines against the field plan, with settled vs estimate labels.
- **Receipt:** after spreading, the dialog keeps field/zones, t/ac, total tons, cost, pH before→after (settled, or "settles at the next soil update") and the sufficiency change until dismissed, with a link to the work order if queued.

## Data and server needs

- A soil-test projection with cost, sampling mode, posted day, expected result day and returned values; the client currently receives only `limeAdvice`/pH via `input-plan.ts:265-426` and `lime-card.tsx:50-90`.
- A target-pH and buffering-clamp field on the lime advisory so the rate can be bounded and the ceiling named with its number.
- A spreader capacity and pass-count projection, plus lb/ac as a display conversion of an engine t/ac value (display-only; not a new engine value).
- Sufficiency factor per pool and the "limiting" line, plus a field budget split; nutrient gauges already exist client-side (`input-plan.ts:206-264`).
- A pH before/after pair after settlement so the receipt can distinguish settled from "settles at next soil update".
- Privacy: farm-state projections only; no provider/model data on this surface (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Soil desk → field → panel → dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only sufficiency: each band carries a word (low/adequate/high) and a value; verdict badges already pair word with variant (`lime-card.tsx:276-291`).
- Units on every number: pH, t/ac, lb/ac, $, seasons, with tabular figures (`lime-card.tsx:339-351`).
- The pH gauge needs a numeric alternative readout and an accessible name matching the visible value; the existing MetricGauge pattern in `field-pass-planner.tsx:40-50` is a model.
- Reduced motion stops the gauge needle; the value is final.
- Explain pH, buffer pH, CEC and sufficiency on first use; lime and pH band already have glossary entries (`glossary.ts:777-792`).
- At 360 px the panel and dialog stack rate, tons and cost without horizontal scroll, Confirm is a 44 px sticky target, and axe is serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** soil has a pH; plants like a range; lime raises pH; a test tells you the number.
- **Likely misconception:** lime is a one-time fix. The card must show lime age in seasons (`lime-card.tsx:85`) and the panel must say when the next application would pay.
- **First success:** a test result that explains the field, then a recommended rate that makes sense - currently blocked by the absent test drawer.
- **Teaching order:** read pH → test → recommend → apply → watch sufficiency → plan next season.
- **Safe practice:** practice mode with one field; test and application previewed with cost (`action-dialog.tsx:427-428`); rate changeable before spreading.

## Usability risks

- **The recommendation is trusted after an old test** - prevention: stale chip with date (`lime-card.tsx:50-90`) and a retest prompt before applying; recovery: one-tap retest.
- **A variable-rate prescription is read as an application** - prevention: label prescriptions "plan only - apply lime to spread"; recovery: the apply action takes the zones.
- **pH and the soil-class ceiling are confused** - prevention: two separately labelled bars; recovery: the sufficiency view explains which one limits.
- **A queued lime order counted as applied** - prevention: field card separates ordered/queued/applied; recovery: work-order row links to the queue.
- **A disabled Apply with an invisible reason** - prevention: cash, hopper capacity or pH ceiling written on the control with the blocking number (`lime-card.tsx:304-308` currently surfaces only an action `reason`); recovery: reduce tons, split passes or stop ordering.
- **Trust risk - a missing test result read as pH zero** - prevention: "no test yet" with a greyed date, never a 0 gauge; recovery: the test drawer is one tap away with cost and turnaround.

## Emotional experience and pacing

- **Before:** curiosity about a field that has been underperforming.
- **During:** the diagnostic calm of sampling and reading, then deliberate choice of rate.
- **After:** satisfaction as the number moves and sufficiency rises; patience because lime is slow.
- **Peak and ending:** the peak is a field crossing into the adequate band; the ending is the season budget showing what the correction protected. Remove the feeling of a blind expense: show the payback reasoning.

## Juice and feedback moments

- **Test result arrives** (level 1): the pending row fills with the result and the field card updates; reduced motion: static result; sound: none.
- **Lime applied** (level 2): the pH gauge moves to the settled value and the sufficiency band shifts; reduced motion: final numbers with a 150 ms highlight; sound: a soft spreader rattle, opt-in.
- **Field enters the adequate band** (level 3): the band lights once with the season it took; reduced motion: static band; sound: none.
- **Season budget closes** (level 3): cost and protected yield settle together; reduced motion: final lines; sound: none.
- Decision surfaces stay at level 1; the expected-pH-change estimate never animates into a settled-looking number.

## Open questions

- Should the payback estimate be shown before the first application, or only after one season of data, given the engine only publishes an expected delta today (`lime-card.tsx:351`)?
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
- [ ] Rate is entered in t/ac with an lb/ac equivalent and a bound from the spreader and buffering clamp; field/zones/spreader are pickers.
- [ ] An untested field shows "no test yet", never a zero pH.
- [ ] The dialog keeps its receipt - tons, cost, pH before→after - until dismissed, and a queued pass is labelled queued.
- [ ] The pH gauge's accessible name matches its visible readout, and axe is serious/critical clean.
- [ ] At 360 px the lime panel and spreader dialog have no horizontal overflow.

## Core dependencies (out of scope)

- pH buffering, lime reaction and nutrient-sufficiency curves are engine models; the UI displays their published outputs (`lime-card.tsx:339-351`).
- Soil-class yield multipliers and lime staleness are engine/catalog truth (`lime-card.tsx:85`).
- Soil-test cost, turnaround and business-day scheduling, and lime price, spreader capacity and work-order settlement, are engine rules.
- The buffering clamp that caps a rate and the pH ceiling are engine authority; the UI names them but does not compute them.
- A test-result projection and a sufficiency factor per pool are not currently published to the dashboard; until they are, those surfaces show honest unavailable states.
