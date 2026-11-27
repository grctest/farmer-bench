# Stage 5 — Termination

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`terminate_intercrop` or a `till` work order that terminates cover biomass: minimum age, N credit, residue, water/erosion/compaction effects, and a useful refusal when a `till` order violates no-till policy.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId/field_id` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | intercropping invoke | calls engine termination |
| Engine mutation | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | N credit, residue, soil effects |
| Scheduler / Night caller | work-order completion via scheduler | live completion path |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | cover records bounded |
| Observation | `get_intercrop_status` | cover age/termination visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | soil N/residue adjustments auditable |

## Positive path

`terminateIntercrop` checks minimum age, returns a nitrogen credit from `coverCropNitrogenCredit`, and adds residue; `applyFieldOperationCompletion` on `till` applies `tillagePolicyFor` residue retention and compaction factors. No-till persona uses `terminate_intercrop` directly, so no till pass is needed.

## Negative / guard path

A `till` work order on a `no_till` field is refused at creation by `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`TILLAGE_SYSTEM_CONFLICT`) with the field's `tillageSystem` disclosed. Immature cover termination is rejected without partial credit.

## Findings

No stage-specific finding.
