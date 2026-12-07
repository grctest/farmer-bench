# Stage 5: Termination

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: terminate cover by `terminate_intercrop` or a `till` work order; verify minimum age, N credit, residue, erosion/compaction and a useful refusal when `till` violates no-till policy.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `terminate_intercrop` | `intercropping.ts:89` | source-verified | pass |
| Executed | termination | `terminateIntercrop` (`intercropping.ts:432`) | source-verified | pass |
| Effective | minimum age | `INTERCROP_MIN_TERMINATION_AGE_DAYS` check (`intercropping.ts:446-451`) | source-verified | pass |
| Effective | N credit applied to soil | `applyNutrients` (`intercropping.ts:463-466`) | source-verified | **defect R-03** |
| Executed | no-till refusal | `tillageSystemForbids` (`tillage-policy.ts:98`) at `registry-work-orders.ts:531` | source-verified | pass |
| Effective | cover credit | `coverCropNitrogenCredit` (`soil.ts:942`) used `crop-operations.ts:1428` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `terminate_intercrop` takes `fieldId`.
- **Registration/availability:** intercropping domain, phase-gated.
- **Handler:** `terminateIntercrop` refuses an unknown field, an already-terminated intercrop, or one below minimum age (`intercropping.ts:440-452`).
- **Engine mutation:** applies a flat per-profile N credit, adds 60% of standing biomass to residue, zeroes forage and stamps the termination date (`intercropping.ts:459-473`).
- **Scheduler/Night caller:** the `till` alternative completes through `runScheduler` (`scheduler/index.ts:663`) -> `applyFieldOperationCompletion` (`crop-operations.ts:1533`).
- **Persisted state/invariants:** `terminatedYearIndex`/`terminatedDay` stored on the field; one termination per year.
- **Observation/alert:** refusal returns `PRECONDITION_FAILED`; no destructive mutation on refusal.
- **Ledger/NAV:** no cash move at termination; soil N feeds later yields.
- **Source symbol:** `terminateIntercrop` (`intercropping.ts:432`).
- **Evidence class:** source-verified.

## Result

Termination is gated and non-destructive on refusal. The N credit is granted at the profile constant regardless of the standing biomass that was just read (R-03).
