# Soil test, nitrate credit and recommendation chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine samples with a real per-composite cost and a 1-3 business-day lab delay, publishes analytes with an error model, decays the nitrate credit on a 30-day half-life, settles it once and stamps it, and the dashboard already has a nitrogen planner and a generic `Soil test a field` action; but no surface shows the lab result, the nitrate credit, its freshness or a recommendation that visibly subtracts it, and the sampling form exposes only the field.

## What the prompt asks for

- Make the chain visible end to end: sample → lab result → nitrate credit → authoritative N recommendation → fertilizer order → crop quality.
- Derive everything from the measured, persisted result; a typed-in nitrate number is never an input.
- Teach freshness: the credit decays with the test's age under active growth and the UI shows it shrinking.
- Apply the credit exactly once per season; a second settlement adds nothing and says so.
- Keep recommendation and credit on one source: the recommended N must visibly subtract the same credit the field shows.
- Debit fertilizer inventory and cash once, and show the net credited N feeding uptake.
- Close the loop at harvest: sufficiency and grade reflect the net credited N.
- Guided Farm surfaces (Soil health card, test suggestion with cost and turnaround, nitrate chip with freshness bar, N recommendation card, fertilizer link), Manual panels and an AI trace that includes a stale or invalid result.
- Deal-before-commit previews (composites, total cost, cash after; product, quantity, cost, credit consumed) and in-dialog receipts.
- Failure copy for a pending test, voided nitrate, stale credit, already settled, no credit, and short cash or inventory.
- Accessibility: units and tabular figures, a text equivalent for the freshness bar, a real analyte table, labelled subtraction terms, attached errors, reduced motion, 360 px and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil health card and test suggestion | no | partial | partial | Hint only (`hints.ts:8`); action exists (`action-catalog.ts:325-331`); no card reads soil-test state |
| Composite count, cost and ETA before ordering | no | no | no | Tool accepts `sampling_mode`, `zoneId`, `workerId` (`field-work.ts:1032-1066`); catalog exposes only the field; composites derive from acres (`soil-test.ts:227`) |
| Result card with analytes and error bands | no | no | no | No component reads the result; manifest exposes `soilTestResultAvailable` and `soilTestErrorModelForVersion` (`api-manifest.json:993-999`) |
| Nitrate credit chip with freshness | no | partial | no | Nitrogen planner shows the live soil pool (`crop-desk.tsx:1290-1300`; `input-plan.ts:593`), not the tested credit (`soil-test.ts:484-520`) |
| Recommendation subtracting the credit | partial | partial | no | MRTN band and rotation credits (`crop-desk.tsx:1310-1330`); no soil-test credit line |
| Fertilizer order from the recommendation | partial | partial | partial | `fertilize` action (`action-catalog.ts:221`); no rate carried from the planner |
| Credit settles once and is stamped | no | partial | partial | `settleSoilTestNitrateCredits` stamps `nitrateCreditSettlement` (`soil-test.ts:522-580`); no UI reads it |
| Conditions note (fertilizer/manure/rain) | no | no | no | `assessSoilTestSamplingConditions` (`soil-test.ts:1023-1068`); supplied conditions are ignored and echoed (`field-work.ts:1037`) |
| Harvest quality tied to net N | partial | partial | no | Stand card shows quality and nutrient quality (`field-desk.tsx:794,848-850`); no net-N sentence |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The result has no surface.** `soilTestNitrateCredit`, `soilTestAgeDays`, `soilTestCompositeCount` and `soilTestResultAvailable` are published manifest fields (`api-manifest.json:993-999`) but no component or view-model consumes them; the action's rich response (`field-work.ts:1306-1360`) dies in the outcome banner.
- **Two nitrates, one label.** The planner's `nitrate` figure is the live soil pool (`input-plan.ts:593`), while the lab credit is a separate, decayed number (`soil-test.ts:484-520`); nothing distinguishes them, so a student will assume the planner already shows the test.
- **Freshness is invisible.** The 30-day half-life (`soil-test.ts:27`) and `0.5 ** (ageDays / 30)` freshness factor (`soil-test.ts:512-518`) never reach the screen.
- **Cost and composite count are hidden.** Each composite costs $15 (`soil-test.ts:15`) and the count derives from acres, but the form shows neither before posting.
- **`get_soil_report` is not a catalog action.** The chain and alerts point to it (`lifecycle-chains.ts:109`; `observe-alerts.ts:1584`) while the catalog offers only `soil_test` (`action-catalog.ts:325-331`), so the follow-up lives in All farm tools.
- **The recommendation does not use the tested credit.** MRTN and its credits are rotation/manure/legume/organic-matter (`nutrient-recommendations.ts:506-560`); the soil-test credit settles straight into the soil pool, so its effect on the recommendation is invisible.
- **No settlement stamp.** A settled credit flips only a field on the record (`soil-test.ts:558-568`); the player cannot see "applied on day X" or a refusal on a second attempt.
- **Harvest never names the test.** The stand card shows a quality percentage (`field-desk.tsx:848-850`) without the net-N explanation the prompt asks for.

## Proposed UX

- **Soil health card** on the field detail and in the plan queue near planting: a status chip (`Not sampled`, `In the lab - result day 112`, `Available - 22 days old`, `Expired`), the credit remaining and a `Test your soil` button.
- **Test order dialog:** field picker, composite stepper defaulted from acres with "$15 each · 4 composites · $60" beside it, ETA in business days, cash after, and a conditions note; confirm posts and returns an in-dialog receipt with the test id and result day.
- **Result card:** a real table of analytes (`pH`, `P`, `K`, `organic matter`, `nitrate-N`, `ammonium-N`) with value ± error band, `not measured - reason` for unavailable rows, and a plain-language conclusion.
- **Nitrate credit chip:** "40 kg/ha credit · 22 days old · about half remains · stops mattering day 140", with a text-backed freshness bar and an `applied` stamp after settlement.
- **N recommendation card:** `Crop need 160 kg/ha − nitrate credit 40 − other credits 12 = 108 kg/ha`, each term labelled, with a why expander and a `Create fertilizer order` button that carries the rate.
- **Fertilizer preview:** product, quantity, inventory on hand, cash cost and "this order consumes the credit"; the receipt stays in the dialog.
- **Harvest summary line:** "Sufficiency 92%, grade 2 - from 108 kg/ha net N available after the 40 kg/ha test credit", tied to the stand card.

## Data and server needs

- Project the latest soil test per field (id, sample day, result day, analytes with bands, invalidated analytes, warnings, credit kg/ha, age, freshness, settlement stamp) into the field observation slice.
- Add `sampling_mode`, `zoneId` and `workerId` inputs to the `soil-test` catalog entry and show cost, composite count and ETA in the preview (`field-work.ts:1032-1066`).
- Add `get_soil_report` to the action catalog so the follow-up is one click from the result.
- Return the test id and result day from the preview, not only from the final response.
- Add `soilTestCreditKgHa` as a named term in the nitrogen planner and in `authoritativeCreditedNRecommendation`, so the card and the order read one value.
- Expose the settlement stamp on the field record and refuse a second settlement with the first day in the payload.
- Carry the net credited N into the harvest-quality summary so the grade sentence is engine-derived, not reconstructed.

## Accessibility

- Analyte rows are a real table with headers and units (kg/ha, ppm, %), using tabular figures.
- The freshness bar has a text equivalent with days and the expiry day.
- The subtraction line is a labelled list, not an equation image: "Crop need 160 - credit 40 = 120".
- Errors attach to the field or action that caused them; a missing analyte is "not measured", never blank or zero.
- Reduced motion removes the decay animation; the text and numbers remain.
- Keyboard: Tab reaches the result table, the recommendation list, the rate field and confirm in order; Escape closes the order preview with a discard guard and returns focus to the recommendation card.
- At 360 px the analyte table and subtraction line reflow into one column with 44 px controls and no horizontal overflow; the dialogs are axe-clean and the credit chip's name reads "Nitrate credit, 40 kg/ha, 22 days old".

## Player mental model and learnability

- **Prerequisites:** the student knows nitrogen fertilizer costs money and that a field can be sampled.
- **Likely misconception:** the test permanently raises the nitrate credit. It decays under active growth, so the chip must carry the half-life note and the day it stops mattering.
- **First success:** sample a field, read the result, and watch the recommended N drop by the credit on the recommendation card.
- **Teaching order:** sample, read the analytes, see the credit, read the recommendation, order fertilizer, see the harvest payoff.
- **Safe practice:** the panel previews composite cost and ETA before ordering, and the credit is stamped applied exactly once.

## Usability risks

- **Sampling after fertilizer, manure or heavy rain** - prevention: the conditions note before the order; recovery: a voided-nitrate message with resample guidance.
- **Trusting a stale credit** - prevention: the freshness bar with a "stops mattering" day; recovery: the recommendation stops subtracting it and says so.
- **Settling the credit twice** - prevention: the chip flips to `applied` and a second attempt is refused; recovery: a link to the field nutrient history.
- **Typing in a nitrate number** - prevention: no input exists; the result card is read-only from the persisted lab result.
- **A missing analyte read as zero** - prevention: `not measured` with the reason; recovery: the card names which analyte blocks the credit.
- **A pending result showing a provisional credit** - prevention: the chip stays `In the lab` until the result day; recovery: the ETA is linked and the recommendation does not change before it.

## Emotional experience and pacing

- **Before:** curiosity - will the test pay for itself?
- **During:** patient waiting for the lab, then a satisfying reveal of measured values.
- **After:** confidence in the fertilizer order; pride at the harvest summary.
- **Peak and ending:** the recommendation dropping because of the credit is the peak; the harvest quality summary is the ending. Remove distrust of hidden math by showing the subtraction.

## Juice and feedback moments

- **Lab result arrives** (level 2): the analyte rows fill with values and bands and the credit chip appears; reduced motion: instant values; sound: none.
- **Credit applied** (level 2): the chip stamps `applied` and the field N bar rises; reduced motion: instant; sound: stamp, opt-in.
- **Recommendation updates** (level 1): the subtraction line resolves to the recommended rate; reduced motion: final line; sound: none.
- **Harvest payoff** (level 3): the sufficiency gauge and grade settle with the net-N sentence; reduced motion: final values; sound: rustle, opt-in.

## Open questions

- Does a student actually feel the credit decay, or is it just a number moving?
- Is the 80% error band too wide to trust, or exactly the honesty we want?
- Should the harvest summary mention the test at all, or only the net credited N?

## Acceptance criteria

- [ ] A student can sample a field, read the result and create a fertilizer order without reading JSON or a tool name.
- [ ] The nitrate credit comes from the measured result, never a typed value, and its freshness is visible.
- [ ] The recommendation subtracts the same credit the field shows.
- [ ] The credit settles once per season and a second attempt is refused with an explanation.
- [ ] A voided or stale result fails closed and suggests resampling.
- [ ] The fertilizer order debits inventory and cash once.
- [ ] Harvest quality visibly connects to the net credited nitrogen.
- [ ] The test record survives the tick and year boundary and is inspectable.
- [ ] The soil test, credit and recommendation surfaces carry no raw tool name, JSON or analyte id; every number shows its unit.
- [ ] Composite count is a bounded whole number with a default and a live total cost; the field is a picker, not a typed id.
- [ ] The credit chip, the recommendation line item and the fertilizer preview show the same credit value before commitment.
- [ ] An unavailable analyte is labelled `not measured` with its reason and is never rendered as zero.
- [ ] A test names the freshness behaviour: the credit decays with age, the recommendation stops subtracting it when stale, and a second settlement is refused.

## Core dependencies (out of scope)

- Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned.
- Soil nutrient state is owned by the soil system; the UI reads and displays it.
- Product prices and availability come from the input market; the UI quotes them.
- The recommendation must consume the same credit the test settles; that single-source rule is an engine change, not a label change.
