# Stage 2 — Rights

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

buy_water_right (M/A/E) with fieldId, catalog sourceId, acres, years and capacity-regression acknowledgement; test_well (M/A/E) for condition/service; handler-computed price, annual cap, reliable-flow/drought math and cash/land posting.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/water.ts#buy_water_right / #test_well — water, M/A/E` | one entry each | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#buy_water_right` | fieldId/sourceId/acres/years admitted; allowCapacityRegression absent | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation; no extra required alternatives | source-verified |
| Handler | `src/farmbench/tools/registry/water.ts#buy_water_right` | handler computes catalog-derived cost, validates acres and cash | source-verified |
| Engine mutation | `src/farmbench/engine/water-rights.ts#acquireWaterRight` | writes right id, well id, annual limit and capacity | source-verified |
| Scheduler / Night caller | `N/A — purchase is synchronous` | no work order for a right purchase | source-verified |
| Persisted state / invariants | `src/farmbench/engine/water-rights.ts#acquireWaterRight equivalent: state.water assignment` | water rights and wells persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | water observations and notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | land debit / cash credit for purchase | source-verified |

## Positive path

A catalog source with adequate flow buys a bounded right; cost is computed from annual_limit_ml, max_flow_lpm, years and acres (no caller price); reliable/drought-adjusted capacity is persisted on the well.

## Negative / guard path

UNKNOWN_FIELD, UNKNOWN_SOURCE, VALIDATION_ERROR for bad acres, INSUFFICIENT_FUNDS, and a capacity-regression warning/refusal path keyed on allowCapacityRegression (V27-01).

## Exact citations

- `src/farmbench/tools/registry/water.ts#buy_water_right`
- `src/farmbench/engine/water-rights.ts#acquireWaterRight`
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V27-01 | Medium | capacity acknowledgement missing from schema. |
