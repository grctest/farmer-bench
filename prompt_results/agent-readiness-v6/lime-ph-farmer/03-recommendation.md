# 03 — Recommendation

`recommend_lime` reports per-zone lime tonnage; `variable_rate_apply` routes
exact `lime` entries to priced work orders and refuses other lime product ids.

## Public surface traced

| Item | Exact value |
|---|---|
| Tool | `recommend_lime`, `observe`, order 1.98, phase `*`, `readOnly: true` |
| Schema | generated from `fallbackArgKeysFor('recommend_lime')`; `targetPh` is required, `bufferPh` optional, `fieldId`/`field_id` optional (first field default) |
| Registration | `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Availability | phase `*`; no prerequisite; `availableToolsForState` admits it |
| Handler | `w3-read-tools.ts` `recommend_lime` invoke → `limeRecommendationsByZone` → `limeRecommendationTonsPerAcre` |
| Engine mutation | none |
| Scheduler / Night | none |
| Persisted state read | completed `field.soilTests[].composites[].analytes.ph`; falls back to `field.soil.ph` when no completed test (`basis` states which) |
| Invariants | none |
| Observation | returns per-zone `{zoneId, acres, tonsPerAcre, totalTons}`, `basis`, `enablingTool: 'apply_lime'` |
| Ledger / NAV | none |
| Evidence | `source-verified` |

## Variable-rate lime (current behaviour)

`variable_rate_apply` (`field_work`, order 16.6, phase `M/A/E`,
`src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`):

- exact `productId: 'lime'` → `createLimeVraWorkOrders` creates **one priced,
  spreader-gated lime work order per zone** from persisted zone pH and the
  engine target `LIME_VRA_TARGET_PH` (6.8). The caller's rate is ignored.
- duplicate lime zones in one batch → `DUPLICATE_ZONE`.
- `lime:*` (prefixed product ids) → `UNSUPPORTED_PRODUCT` with
  `redirect: ['apply_lime']`.
- a pending precision-grid test blocks lime zone orders with `SOIL_TEST_PENDING`.
- unknown zone → `OBS_ERRORS.zoneNotFound`; missing zone/ph rate → `VALIDATION_ERROR`.

## Findings

- `F-LP-02` (Medium): the recommendation curve under-shoots the requested
  `targetPh` for small gaps. `limeRecommendationTonsPerAcre` returns
  `gap × (1 + bufferPh/8) × 2`, while `applyLime` uses `shift = min(1, t/2)`.
  For `ph 6.5 → target 6.8` the recommendation is 1.11 t/ac, but the actual
  shift is 0.555 (pH 6.67). This does not change `phQualityFactor` (already in
  band) but means "apply the recommended rate" does not reach the stated
  target.
- `F-LP-03` (Medium): `recommend_lime` always runs with no completed test
  (falls back to field pH, `basis` discloses it) and there is no precondition
  binding the testing stage to the recommendation.
- `F-LP-06` (Low): `targetPh`/`bufferPh` are only checked finite/positive (no
  published upper/lower band); `targetPh = 14` is accepted by the read-only
  advice tool.
- `F-LP-08` (Low): the committed test
  `tests/unit/w4-workorders.test.ts#LIME-3` still asserts
  `UNSUPPORTED_PRODUCT` for exact `lime` in `variable_rate_apply`, which
  contradicts current source.
- `F-LP-09` (Low): `fieldDecisionProjection.limeAdvice` returns
  `status: 'in-band'` together with a positive `tonsPerAcre` (e.g. at pH 6.5),
  which is easy to misread as "needs lime".

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `recommend_lime` read-only; `variable_rate_apply` M/A/E |
| Reachable | Pass | responds from `soil_test` composites or field pH |
| Executed | Pass | handler computes per-zone output; VRA lime creates orders |
| Effective | Partial | recommendation numbers do not match `applyLime` exactly; advice only, does not settle |
| Observable / recoverable | Pass | `basis`, `enablingTool`, `SOIL_TEST_PENDING`, redirects |
| Settled / durable | n/a | read-only / order creation |
| Repeatable / economical | Pass (technically) | deterministic; same inputs replay identically |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Per-zone recommendation from completed composites or field pH | source-verified | `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime` |
| Tonnage curve and buffer scaling | source-verified | `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`, `#limeRecommendationsByZone` |
| Engine lime response curve | source-verified | `src/farmbench/engine/soil.ts#applyLime` (`shift = min(1, t/2)`) |
| Exact lime routes to per-zone work orders; `lime:*` redirects | source-verified | `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`, `src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders` |
| Stale committed test expects the old redirect | committed-artifact | `tests/unit/w4-workorders.test.ts` (LIME-3) |
| Advisory `limeAdvice` in-band positive rate | source-verified | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
