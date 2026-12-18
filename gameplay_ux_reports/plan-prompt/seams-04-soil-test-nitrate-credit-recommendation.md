# Soil test, nitrate credit and recommendation chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — strong on nitrogen, weak on the chain.** The agronomy half is real: a "Soil test a field" action (`src/_astro/src/game/action-catalog.ts:327-332`), a just-in-time hint (`src/_astro/src/game/hints.ts:9`), an amendments drawer badge "N {nitrogenCreditKgHa} kg/ha" (`src/_astro/src/components/game/crop-desk.tsx:473-475`, `:529-532`) and a Nitrogen planner showing soil nitrate, soil N, MRTN bands and credits with an estimated cost (`src/_astro/src/components/game/crop-desk.tsx:1256-1371`; `src/_astro/src/game/input-plan.ts:527-656`). But the *decision chain* the prompt asks for is not represented: no composite-count order form with cost and business-day ETA, no lab-wait state, no freshness/half-life credit chip, no "crop need − credit = rate" subtraction line, no once-only settlement stamp, and no harvest-quality sentence tying grade to net credited N (`src/_astro/src/game/harvest-attribution.ts:106-166` records grade but not the N explanation). A typed nitrate value is never solicited, which is the one goal fully met by absence of an input.

## What the prompt asks for

- Visible chain: sample → lab result → nitrate credit → authoritative N recommendation → fertilizer order → crop quality.
- Everything derived from the measured, persisted result; no typed nitrate input.
- Freshness: credit decays with test age under active growth, visibly shrinking.
- Credit applied exactly once per season; a second attempt refused and explained.
- Recommendation and credit on one source: recommended N visibly subtracts the same credit.
- Fertilizer inventory and cash debited once; net credited N feeds uptake.
- Harvest sufficiency and grade visibly answer to net credited N.
- Guided: Soil health card, "Test your soil" suggestion, Nitrate credit chip with freshness bar, Nitrogen recommendation card, fertilizer work-order link.
- Manual: field Soil test panel, More Tools entries, fertilizer work order, harvest quality summary.
- AI cockpit: trace order → wait → read credit → create order → handle stale/void result.
- Loop: notice → sample → read → recommend → apply → settle → harvest.
- Accessibility: units kg/ha or lb/ac, tabular figures, text freshness equivalent, real table for analytes, labelled subtraction list, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil-test action + teaching hint | yes | yes | partial | "Soil test a field" target-field action (`src/_astro/src/game/action-catalog.ts:327-332`); "Soil test first so you apply the right nutrient" (`src/_astro/src/game/hints.ts:9`) |
| No nitrate input field | yes | yes | n/a | No nitrate field in `action-fields.ts`; `soil_test` carries only `field_id`/`samplingMode` |
| Order form: composites, cost, result ETA | no | no | no | No soil-test field metadata; no cost/ETA surface in the frontend |
| Lab-wait state / result day | no | no | no | No pending/available/expired state surface for a soil test |
| Analyte table with error bands | no | no | no | Nitrogen planner shows a single soil-N reading, not analyte rows with bands (`src/_astro/src/components/game/crop-desk.tsx:1281-1301`) |
| Nitrate credit chip with freshness | partial | no | no | Amendments drawer shows `N {n} kg/ha` as a badge, no age/half-life (`src/_astro/src/components/game/crop-desk.tsx:529-532`); crop profile shows `nitrogenCreditKgHa` (`:473-475`) |
| Soil-N reading visible | yes | yes | partial | `nitrogenPlannerViews` publishes `soilNitrateKgHa`, `soilNitrogenLbAc`, `uptakeStatus` (`src/_astro/src/game/input-plan.ts:527-656`) |
| Recommendation subtracting the credit | partial | partial | no | MRTN "apply N lb/ac after {previousCropId}" and a Credits line are shown, but not as a `crop need − credit = rate` subtraction (`src/_astro/src/components/game/crop-desk.tsx:1332-1346`) |
| Fertilizer order from recommendation | partial | yes | no | `fertilize` action exists with a preview note ("watch the soil test next", `src/_astro/src/components/game/action-dialog.tsx:1033`); no pre-filled rate from the planner |
| Once-only credit settlement + stamp | no | no | no | No settlement state for the credit anywhere in the UI |
| Harvest sufficiency / grade tied to net N | no | no | no | `harvestLots` publishes grade (`src/_astro/src/game/harvest-attribution.ts:106-166`) but no net-N sentence |
| Void/stale result fails closed with resample | no | no | no | No conditions note or void message in the frontend; `NotPublished` is generic (`src/_astro/src/components/common/game-ui.tsx:213`) |
| AI trace of wait / credit / order | no | no | partial | Domain-grouped tool calls with rejection flags (`src/_astro/src/game/decision-trace.ts:175-248`) |

## Gaps

- No soil-test order form: composite count, cost and business-day ETA are engine concepts with no dashboard surface (`src/_astro/src/game/action-catalog.ts:327-332`).
- No lab-wait and no result-day reveal: the player cannot see that a test is pending or when it will resolve, so the "lab result arrives" teaching beat has no surface.
- The credit badge is static — no half-life note, "stops mattering" day or visible decay (`src/_astro/src/components/game/crop-desk.tsx:529-532`).
- The recommendation is advisory MRTN, not a "crop need − credit = recommended rate" line carrying the same credit value shown on the field (`src/_astro/src/components/game/crop-desk.tsx:1332-1346`).
- No once-only settlement or "applied" stamp; a second attempt cannot be refused with an explanation in the UI.
- No harvest-quality sentence connecting sufficiency/grade to net credited N (`src/_astro/src/game/harvest-attribution.ts:106-166`).
- Missing analytes would simply be absent, not labelled "not measured" with a reason (`src/_astro/src/game/input-plan.ts:527-656`).
- The fertilizer work order does not carry the recommended rate from the planner (`src/_astro/src/components/game/action-dialog.tsx:1033`).
- AI cockpit can flag a rejected call but cannot show whether the model used the recommendation or overrode it (`src/_astro/src/components/game/decision-trace-panel.tsx:142-160`).

## Proposed UX

Reuse the **field desk / crop desk** as home, the **soil-test action** through the shared **action dialog**, the existing **Nitrogen planner** as the recommendation surface, the **ChoreWizard** pattern for "sample → read → order fertilizer", the **plan queue** for the work order and the **AI cockpit** for traces. No new desk.

- **Soil health card:** status (not sampled / in the lab / available / expired), sample date, composite count and cost, result day, depth/cores, and a conditions assessment. Empty state: "No soil test this season — test the field before deciding nitrogen."
- **Order form:** field picker (not a typed id), composite count stepper (minimum 1, default from acres), cost per composite and total cost, and a read-only "result by {business day}" line. Nothing posts until confirm; the preview shows cash after.
- **Result card:** a real analyte table with headers and ± error bands; an unavailable analyte reads "not measured" with the reason, never 0; a plain-language conclusion.
- **Nitrate credit chip:** credit amount, age, half-life note ("22 days old — about half the credit remains") and the day it stops mattering; bar plus text equivalent. When void or absent, read "no usable test".
- **N recommendation card:** a labelled list "Crop need 160 − credit 40 = 120" with a "why" expander using the same numbers; this is the one source for the credit value shared with the chip and fertilizer preview.
- **Fertilizer preview:** product, quantity, inventory on hand, cash cost and "this order consumes the credit" — with the recommended rate pre-filled from the card.
- **Settlement receipt:** the chip flips to "applied", field N rises and a journal line records it; a second attempt is refused in-dialog with the original application day (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **Harvest summary:** sufficiency gauge, grade and one sentence tying them to net credited N, using `attributeLosses`/`attributionSummary` if the engine publishes the cause (`src/_astro/src/game/harvest-attribution.ts:239-292`).
- **AI cockpit:** a soil-test trace showing whether the model waited for the result day and whether the fertilizer order used the recommendation, with the credit line visible (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project soil-test status, composite count/cost, sampled day and a business-day result date.
- Project analytes with error bands and a conditions flag (recent fertilizer/manure, saturated soil, heavy rain) so the UI can void nitrate without guessing.
- Project the nitrate credit with age and a half-life/expiry estimate; project the recommended rate with the credit as a named line item.
- Project a once-only settlement record with the application day; project harvest sufficiency and grade with an optional net-N cause.
- Do not add a nitrate input field — the source of truth must remain the persisted lab result.
- Redaction/privacy: field ids are farm assets; keep them in disclosures and out of cockpit labels.

## Accessibility

- Nutrient numbers carry units (kg/ha or lb/ac) and tabular figures; the credit chip's accessible name reads "Nitrate credit, 40 kg/ha, 22 days old", matching visible text (`src/_astro/src/components/game/crop-desk.tsx:529-532`).
- Analyte rows are a real table with headers; unavailable analytes are labelled, not blank. The freshness bar has a text equivalent with days.
- Recommendation terms are a labelled list ("Crop need 160 − credit 40 = 120"); errors attach to the field or action that caused them.
- Keyboard path: result table and recommendation list in reading order; Escape closes the fertilizer preview with a discard guard and returns focus to the recommendation card (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- At 360 px the analyte table and subtraction line reflow without horizontal overflow and every control is a 44 px target; axe-clean on the soil-test and fertilizer dialogs.
- Reduced motion removes the decay animation while keeping text and numbers (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student knows nitrogen fertilizer costs money and that a field can be sampled.
- **Likely misconception:** the test permanently raises the credit. It decays under active growth, so the chip must carry the half-life note and "stops mattering" day.
- **First success:** sample a field, read the result and watch the recommended N drop by the credit.
- **Teaching order:** sample → analytes → credit → recommendation → fertilizer order → harvest payoff.
- **Safe practice:** preview composite cost and ETA before ordering; the credit is stamped applied exactly once.

## Usability risks

- **Sampling after fertilizer, manure or heavy rain** — prevention: conditions note before the order; recovery: voided-nitrate message with resample guidance.
- **Trusting a stale credit** — prevention: freshness bar with a "stops mattering" day; recovery: the recommendation stops subtracting it and says so.
- **Settling the credit twice** — prevention: chip flips to "applied"; recovery: refusal links to field nutrient history.
- **Typing a nitrate number** — prevention: no input exists; recovery: result card is read-only from the persisted lab result.
- **Trust risk — a missing analyte read as zero.** Prevention: "not measured" with reason via `NotPublished`; recovery: result card names which analyte blocks the credit.
- **Disabled option with invisible reason.** Prevention: fertilizer preview names missing cash/inventory; recovery: next valid action linked.

## Emotional experience and pacing

- **Before:** curiosity — will the test pay for itself?
- **During:** patient waiting for the lab, then a satisfying reveal.
- **After:** confidence in the order; pride at the harvest summary.
- **Peak and ending:** the recommendation dropping because of the credit is the peak; the harvest quality summary is the ending.
- **Feeling to remove:** distrust of hidden math — show "Crop need 160 − credit 40 = 120".

## Juice and feedback moments

- **Lab result arrives** (level 2): analyte rows fill with values and bands and the credit chip appears; reduced motion: instant values; sound: none.
- **Credit applied** (level 2): chip stamps "applied" and field N rises; reduced motion: instant; sound: stamp, opt-in.
- **Recommendation updates** (level 1): the subtraction line resolves to the rate; reduced motion: final line; sound: none.
- **Harvest payoff** (level 3): sufficiency gauge and grade settle with the net-N sentence; reduced motion: final values; sound: rustle, opt-in.

## Open questions

- Does a student actually feel the credit decay, or is it just a number moving?
- Is a wide analyte error band too wide to trust, or exactly the honesty we want?
- Should the harvest summary mention the test at all, or only the net credited N?

## Acceptance criteria

- [ ] A student can sample a field, read the result and create a fertilizer order without JSON or a tool name.
- [ ] The nitrate credit comes from the measured result, never a typed value, and its freshness is visible.
- [ ] The recommendation subtracts the same credit the field shows, and the credit settles once per season.
- [ ] A voided or stale result fails closed and suggests resampling; the fertilizer order debits inventory and cash once.
- [ ] Harvest quality visibly connects to net credited nitrogen; the test record survives the tick/year boundary.
- [ ] No tool name, JSON or analyte id appears; every number shows its unit.
- [ ] Composite count is bounded, unit-labelled and defaulted with a live total cost; the field is a picker.
- [ ] The credit chip, recommendation line item and fertilizer preview show the same credit value before commitment.
- [ ] An unavailable analyte is labelled "not measured" and never rendered as zero.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the freshness/once-only behaviour.

## Core dependencies (out of scope)

- Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned.
- Soil nutrient state is owned by the soil system; the UI reads and displays it (`src/_astro/src/game/input-plan.ts:527-656`).
- Product prices and availability come from the input market; the UI quotes them.
- A guided soil-test order with composite/ETA fields and a credit-settlement stamp — the current frontend exposes only a target-field action and a static credit badge.
