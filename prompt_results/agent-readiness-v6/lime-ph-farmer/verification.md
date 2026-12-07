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
