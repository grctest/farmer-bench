# Stage 1: Orientation

Does the agent see zone coverage and the current field multiplier before committing?

**Verdict: Partially functional.** Zone coverage is visible; there is no single "whole-field multiplier" readout.

| Trace field | Evidence |
|---|---|
| Tool/schema | `WorkOrderObservation` (`observe.ts:1371-1409`) |
| Registration/availability | `zoneWorkOrderSlice` populates `zoneProgress` and `doneAcres` (`observe.ts:1393-1395`) |
| Handler | `src/farmbench/engine/observe.ts#WorkOrderObservation` |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `WorkOrderState.zoneProgress`, `committedZones` (`work-orders.ts:438-441`) |
| Observation/alert | `zoneProgress`/`doneAcres` visible; `committedZones` not in the observation (only in `workOrderCoverageView`) |
| Ledger/NAV | n/a |
| Source symbol | `src/farmbench/engine/observe.ts#WorkOrderObservation` |
| Evidence class | source-verified |

The "whole-field multiplier" is not a stored value. `zoneFactor` (`zone-commit.ts:43-46`) produces a proportional exponent that is applied directly to field scalars (`residueKgHa`, `weedSeedbank`, `phosphorusStratification`, `stoneLoad`). An agent cannot read a composed multiplier; it can only infer from raw field state and per-zone progress. Recorded as FB-06-03 (Low).
