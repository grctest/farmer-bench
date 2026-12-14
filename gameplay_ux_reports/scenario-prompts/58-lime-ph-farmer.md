# Lime and soil pH - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/58-lime-ph-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a farm-wide pH gauge, a soil-test action, an apply-lime action and a read-only lime recommendation tool exist, but there is no per-field pH card with lime age, no test drawer showing pending results, no lime panel with a target and payback, no spreader dialog, no sufficiency view and no field budget in Guided Farm.

## What the prompt asks for

- A Soil desk with a field pH card, a Test drawer, a Lime recommendation panel, a Spreader dialog, a Sufficiency view and suggestion cards.
- A field pH card: pH gauge with the sufficiency band shaded, the soil-class ceiling marked separately, lime age in seasons and the last test date.
- A test with a real cost, a real turnaround and a readable result; pending tests shown as pending, never as results.
- A recommendation with a target pH and tons per acre per zone, not a blind rate.
- An application that orders lime, spreads it with a machine and operator, and shows the soil change.
- Warnings for pH below the crop band, stale lime, a pending test, a small spreader and an over-capacity hopper.
- The honest limit when a rate is capped by the engine's pH ceiling.
- A budget view comparing test, lime, spreading, fuel and wear against the plan.
- Keyboard path, non-colour sufficiency bands, units, a numeric pH alternative, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field pH card with gauge | no | partial | no | one farm-wide gauge `crop-desk.tsx:387-400` fed by `input-plan.ts:262-345`; per-field `ph` published at `observe-alerts.ts:3294` |
| Sufficiency band shaded on the gauge | no | no | no | `MetricGauge` shows a bare pH value with max 14 `crop-desk.tsx:392` |
| Soil-class ceiling marked separately | no | partial | no | `soilClassMultiplier` published `observe-views.ts:2863-2865`; no component renders it |
| Lime age in seasons and last test date | no | partial | no | `LimeIncorporationState` `foundation-seams.ts:213-218`; `limeStatus` `observe-views.ts:3029-3031`; `limeStale` `observe-alerts.ts:3222-3234` |
| Test drawer with cost, mode, turnaround | partial | yes | partial | soil-test action `action-catalog.ts:163`; `soil_test` registry `field-work.ts:1032-1120`; `get_soil_report` `observe.ts:901-1010` |
| Pending test shown as pending | no | partial | no | engine returns `status: pending` and `availableAt` `observe.ts:976-986`; the inbox hides details `journal-panel.tsx:296-343` |
| Lime recommendation with target pH and zones | no | partial | no | `recommend_lime` read tool `w3-read-tools.ts:266-347`; specialist only |
| Order lime | partial | yes | partial | `order_input` `inputs.ts:158`; no dedicated lime panel |
| Spreader dialog with rate, tons, capacity, operator | partial | partial | no | `apply_lime` `field-work.ts:607-652`; generic form `action-catalog.ts:172`; hopper loads only in the response |
| pH ceiling honest limit | no | no | no | not projected; `phStatus` can only echo a ceiling key if one is present `input-plan.ts:317-321` |
| Sufficiency view (pH and nutrient pools) | partial | partial | no | nutrient gauges `crop-desk.tsx:339-385` from `input-plan.ts:203-254`; no pH factor |
| Field budget (test, lime, spreading, fuel) | no | no | no | no field-budget component; ledger is excluded from records `records.ts:17-30` |
| Suggestion cards for pH | no | no | no | `suggestions.ts:97-341` has no lime nudge |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The pH card is farm-wide, not per field: `phStatus` loops `context.fields` and keeps the first reported value (`input-plan.ts:262-345`), and `CropInputsCard` renders a single gauge (`crop-desk.tsx:387-400`). A player cannot see that Field 2 is at 5.4 while Field 6 is fine.
- Lime age is not projected. The state holds `appliedYearIndex` and `appliedDay` (`foundation-seams.ts:213-218`), but the observation publishes only `limeStatus` (`observe-views.ts:3029-3031`) and a stale boolean (`observe-alerts.ts:3222-3234`).
- No soil-class ceiling is shown beside pH, even though `soilClassMultiplier` is already in every field observation (`observe-views.ts:2863-2865`).
- The Test drawer does not exist. `soil_test` is a generic form (`action-catalog.ts:163`) and `get_soil_report` (`observe.ts:901-1010`) is a specialist read; its `status`/`availableAt`/`ageDays` fields (`observe.ts:976-986`) never reach a panel because the inbox renders only text and code (`journal-panel.tsx:296-343`).
- `recommend_lime` (`w3-read-tools.ts:266-347`) is available but appears only in More tools; no card asks for it after a test.
- `apply_lime` (`field-work.ts:607-652`) is exposed as "Apply lime" with a field target (`action-catalog.ts:172`), but tons/acre, spreader id and incorporation are optional schema args hidden from the form (`action-catalog.ts:1157-1186`); hopper loads are reported only in the response.
- There is no sufficiency view: nutrient gauges show N/P/K only (`crop-desk.tsx:339-385`), and no pH factor or limiting-cause sentence exists.
- There is no budget view, no payback note and no "capped at pH X" message.
- `hints.ts:3-32` has no lime hint, `suggestions.ts:97-341` has no lime suggestion, and `tutorial.ts:70-107` has no pH objective.
- The glossary lacks pH, buffer pH, CEC and sufficiency (`glossary.ts:18-431`).

## Proposed UX

- **Soil desk (Crop desk top card):** a field selector and a pH card per field, with three tabs - Read, Test, Lime.
- **Field pH card:** a pH gauge with the crop comfort band shaded and the current marker; a second, differently shaped bar for the soil-class ceiling with its own label; lime age in seasons, last test date and a staleness chip. A numeric readout sits beside the gauge for non-visual reading.
- **Test drawer:** sampling mode, field or zone, cost, turnaround and a results list with completed tests only; pending tests show "result in 2 business days" with the expected date and a disabled state.
- **Lime panel:** target pH input (defaulted from the crop band), buffer pH optional, tons per acre per zone, total tons, cost, spreader capacity and a "payback beyond this season" note when the engine implies it; a capped notice when the recommendation hits the ceiling.
- **Spreader dialog:** field or zones, rate in t/ac with a lb/ac converter, spreader picker, operator, hopper loads, and the queued work order; the preview lists rate, total tons, capacity, machine and operator before confirm.
- **Sufficiency view:** pH factor, nutrient sufficiency per pool and one sentence naming what is limiting; if the engine does not publish a pH factor, the view says so and shows the band comparison instead of inventing a number.
- **Budget view:** test, lime, spreading, fuel and wear lines against the plan, with a settle-as-estimate label.
- **Primary flow:** notice a low pH ring on the field -> open the Soil desk -> test -> read the result -> recommend with a target -> order and spread -> watch the sufficiency band -> plan the next season's test.
- **Empty state:** "No soil test on this field. Test before liming so the rate matches the soil."

## Data and server needs

- Project per-field `ph`, `limeStale`, `limeStatus`, and add lime applied year/day and last test date from `LimeIncorporationState` (`foundation-seams.ts:213-218`) and `field.soilTests.at(-1)?.availableAt` (`observe-alerts.ts:3218-3221`).
- Add a typed `SoilDeskView` to `DeskViews` (`protocol.ts:931-962`) with per-field pH, target band, ceiling, lime age, test state and budget lines.
- Map `get_soil_report`, `recommend_lime` and `get_seed_population_guide` into catalog verbs so they are reachable from the card, not only through More tools.
- Extend `PreviewResult.details` for lime: tons per acre, total tons, hopper loads, spreader, operator, expected pH change and sufficiency gain; render them in a lime receipt.
- Publish the pH ceiling and (if the engine has one) the pH sufficiency factor per field; if not published, the UI must state "not reported" rather than deriving one.
- Add the pending-test state to the field record projection so a pending test can never render as a result.
- Expose ledger entries scoped to a field for the budget view (the ledger is currently skipped from records, `records.ts:17-30`), or add a bounded per-field spend summary to the desks.
- Keep `redactSeeds` (`observation.ts:64-91`): pH, lime and test figures are not RNG seeds and must survive redaction.

## Accessibility

- Keyboard path: map -> Soil desk -> field -> tab -> dialog -> confirm; focus is trapped and restored.
- No colour-only sufficiency: each band has a word (low, adequate, high) and a value.
- Units and tabular figures everywhere: pH, t/ac, lb/ac, $, seasons.
- The pH gauge has a numeric alternative readout and an aria-valuetext.
- Reduced motion stops the gauge needle; the value is final.
- Copy is 8th-grade; pH, buffer pH, CEC and sufficiency open the Handbook on first use.

## Player mental model and learnability

- **Prerequisites:** soil has a pH; plants like a range; lime raises pH; a test tells you the number.
- **Likely misconception:** lime is a one-time fix - the card must show lime age in seasons and the panel must say when the next application would pay.
- **First success:** a test result that explains the field, followed by a recommended rate that makes sense.
- **Teaching order:** read pH, test, recommend, apply, watch sufficiency, plan the next season.
- **Safe practice:** practice mode with one field; a test and an application are previewed with cost before they post, and the rate can be changed before spreading.

## Usability risks

- **The recommendation is trusted after an old test** - prevention: a stale test is labelled with its date and the panel asks for a new one before applying; recovery: a one-tap retest.
- **A variable-rate prescription is read as an application** - prevention: prescriptions are labelled "plan only - apply lime to spread"; recovery: the apply action takes the zones.
- **pH and the soil-class ceiling are confused** - prevention: two separate bars with different labels and a one-line explanation; recovery: the sufficiency view names which one limits.
- **A queued lime order is counted as applied** - prevention: the field card separates ordered, queued and applied; recovery: the work-order row links to the queue.
- **Trust risk - the pH change is shown as final** - prevention: the expected pH change is labelled estimate until spread settles; recovery: the journal line settles it.

## Emotional experience and pacing

- **Before:** curiosity about a field that has been underperforming.
- **During:** the diagnostic calm of sampling and reading, then a deliberate rate choice.
- **After:** satisfaction as the number moves and sufficiency rises; patience because lime is slow.
- **Peak and ending:** the peak is a field crossing into the adequate band; the ending is the season budget showing what the correction protected. Remove the feeling of a blind expense by showing the payback reasoning.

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

## Core dependencies (out of scope)

- pH buffering, lime reaction and nutrient-sufficiency curves are engine models.
- Soil-class yield multipliers and lime staleness are engine/catalog truth.
- Soil-test cost, turnaround and business-day scheduling are engine rules.
- Lime price, spreader capacity and work-order settlement are catalog/engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - The pH card is farm-wide, not per field: `phStatus` loops `context.fields` and keeps the first reported value (`input-plan.ts:262-345`), and `CropInputsCard` renders a single gauge (`crop-desk.tsx:387-400`). A player cannot see that Field 2 is at 5.4 while Field 6 is fine.
  - Lime age is not projected. The state holds `appliedYearIndex` and `appliedDay` (`foundation-seams.ts:213-218`), but the observation publishes only `limeStatus` (`observe-views.ts:3029-3031`) and a stale boolean (`observe-alerts.ts:3222-3234`).
  - No soil-class ceiling is shown beside pH, even though `soilClassMultiplier` is already in every field observation (`observe-views.ts:2863-2865`).
  - The Test drawer does not exist. `soil_test` is a generic form (`action-catalog.ts:163`) and `get_soil_report` (`observe.ts:901-1010`) is a specialist read; its `status`/`availableAt`/`ageDays` fields (`observe.ts:976-986`) never reach a panel because the inbox renders only text and code (`journal-panel.tsx:296-343`).
  - `recommend_lime` (`w3-read-tools.ts:266-347`) is available but appears only in More tools; no card asks for it after a test.
  - `apply_lime` (`field-work.ts:607-652`) is exposed as "Apply lime" with a field target (`action-catalog.ts:172`), but tons/acre, spreader id and incorporation are optional schema args hidden from the form (`action-catalog.ts:1157-1186`); hopper loads are reported only in the response.
  - There is no sufficiency view: nutrient gauges show N/P/K only (`crop-desk.tsx:339-385`), and no pH factor or limiting-cause sentence exists. - likely addressed - verify
  - There is no budget view, no payback note and no "capped at pH X" message.
  - `hints.ts:3-32` has no lime hint, `suggestions.ts:97-341` has no lime suggestion, and `tutorial.ts:70-107` has no pH objective.
  - The glossary lacks pH, buffer pH, CEC and sufficiency (`glossary.ts:18-431`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
