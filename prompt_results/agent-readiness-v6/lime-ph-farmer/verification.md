# Verification -- lime-and-pH farmer

## What was verified

- `soil_test` is registered (`field-work.ts:1014`), creates records
  (`soil-test.ts:353`), costs 1500 cents/composite (`:17`), and has a 1-3 business-day
  turnaround (`:318`, `:326`) gated by `soilTestResultAvailable` (`:440`).
- `recommend_lime` (`w3-read-tools.ts:266`) prefers completed tests and discloses the
  field-pH fallback (`:336`); `variable_rate_apply` with `lime` creates per-zone lime work
  orders (`observability-variable-rate.ts:114`-`:137`) and rejects `lime:<suffix>`
  (`:154`-`:160`).
- `apply_lime` (`field-work.ts:590`, `M/A/E`) -> `createLimeWorkOrder`
  (`registry-work-order-lime.ts:27`) requires an owned lime-kitted spreader (`:142`-`:165`)
  and a pH below 7 (`:166`); completion mutates pH (`crop-operations.ts:639`, `:733`) and
  posts inventory/ledger (`:710`).
- `phQualityFactor` (`soil.ts:737`) and `nutrientSufficiency` (`:798`) feed
  `createAgronomySystem` (`agronomy.ts:1209`); class ceiling, pH and staleness are separate
  terms (`soil-grading.ts:552`).
- Staleness is horizon-scoped with `PAYBACK_BEYOND_HORIZON` (`soil-grading.ts:443`-`:464`).

## What was not verified

- No runtime dispatch, no 365-day season, no payback measurement. Runtime: **not re-probed**.
- Whether the pH correction converts to a net profit.
- Exact Night mutation gating of `soil_test`/`apply_lime`.

## rg / grep queries used

- `export function applyLime|export function phQualityFactor|export function nutrientSufficiency|export function limeStaleStatus|export function limeStalenessYieldFactor|export const LIME_STALE_SEASONS|export function soilGradingQualityFactor|export function applyLimeWorkOrder|export function createLimeWorkOrder|export const LIME_PH_CEILING|export const LIME_HOPPER_CAPACITY_KG`
- `createLimeVraWorkOrders|recommend_lime|'apply_lime'`
- `soil_amendment`
- `export const SOIL_TEST_COST_CENTS_PER_COMPOSITE|export function createSoilTestRecord|...`

## Evidence summary

Material claims are **source-verified** (file:line). No claim is runtime-probed or
committed-artifact. Economic verdict: **not established**.

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (no runtime, no lat CLI):

- LP-01 confirmed: `createLimeWorkOrder` (`registry-work-order-lime.ts:27-226`) never checks for a completed soil test; `recommend_lime` filters available tests and discloses the fallback (`w3-read-tools.ts:298-300`, `:336-339`).
- LP-02 confirmed: `LIME_PH_CEILING = 7` is creation-time only (`registry-work-order-lime.ts:22`, `:166-172`) and `applyLime` moves pH toward 6.8, lowering pH above 6.8 (`soil.ts:719-731`). `applyLime` is shared with VRA zone application (`spatial-nutrients-spray-health.ts:1142`), so the improved fix belongs in the helper plus a completion re-check.
- LP-03 confirmed: `productId` is exposed (`field-work.ts:600-602`), any per-ton soil amendment is accepted (`registry-work-order-lime.ts:38-56`), completion consumes only `lime` and throws on shortfall (`crop-operations.ts:663-693`).
- LP-04 confirmed: plain `lime` creates zone orders (`observability-variable-rate.ts:114-151`); suffixed lime is `UNSUPPORTED_PRODUCT` (`:152-163`).
- LP-05 confirmed: the default staleness window is 274 days (`soil-grading.ts:397-410`, `:454`), with `PAYBACK_BEYOND_HORIZON` only under the three-season rule (`:458-464`).
- NEW-01: lime has no inventory reservation while fertilizer does (`invariants.ts:929-955`); `createLimeWorkOrder` checks on-hand tons only (`:95-109`); completion throws on shortfall (`crop-operations.ts:657-693`) and the scheduler converts it to a failed settlement (`scheduler/index.ts:2494-2510`).
- Supporting symbols re-confirmed: `applyLimeWorkOrder` (`crop-operations.ts:639`), `apply_lime` (`field-work.ts:590`), `recommend_lime` (`w3-read-tools.ts:266`), `LIME_PH_CEILING` (`registry-work-order-lime.ts:22`), `createLimeVraWorkOrders` (`:245`), `phQualityFactor` (`soil.ts:737`), `nutrientSufficiency` (`:798`), `soilGradingQualityFactor` (`soil-grading.ts:533`), `limeStalenessYieldFactor` (`:508`), `createAgronomySystem` (`agronomy.ts:1209`), `computeNav` (`scoring.ts:777`).
- Could not re-verify: runtime pH/yield/profit outcomes over a season; whether a second lime order actually completes before the first in a live schedule (mechanism is source-proven, ordering is runtime).
- Queries used: reads of `registry-work-order-lime.ts`, `crop-operations.ts`, `crop-completion.ts`, `soil.ts`, `soil-grading.ts`, `field-work.ts`, `w3-read-tools.ts`, `observability-variable-rate.ts`, `state/invariants.ts`, `scheduler/index.ts`; greps for `LIME_PH_CEILING|createLimeWorkOrder|createLimeVraWorkOrders`, `applyLime`, `LIME_STALE_SEASONS|LIME_STALE_DAYS_WITHIN_HORIZON|PAYBACK_BEYOND_HORIZON`, `UNSUPPORTED_PRODUCT|lime:`, `lime_soil`, `reserv`, `applyCropWorkOrderCompletion`.
- Evidence-class summary: all enhancement claims are **source-verified** (file:line); none are runtime-probed or committed-artifact. Economic result remains not established.
