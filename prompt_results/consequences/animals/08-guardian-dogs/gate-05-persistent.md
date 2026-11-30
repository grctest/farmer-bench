# Gate 5 — Persistent

Dog health, care ages, walk stamps, yard, assignments, predation history, and liability survive ticks, phases, and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No public tool clears walk stamps, yard, or assignments except death and reassignment | `src/farmbench/engine/predation.ts#assignGuardian`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Registration/availability predicate | Reassignment without fitness is rejected; death clears protection immediately | `src/farmbench/engine/predation.ts#assignGuardian` |
| Handler | Death paths call the stamp-clearing helper rather than leaving phantom cover | `src/farmbench/engine/species-husbandry.ts#withoutGuardianWalkStamp` |
| Engine mutation | Walk stamp cleared on both mortality and predation-kill paths | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/predation.ts#advancePredationNight` |
| Scheduler/Night caller | `advancePhase` clears no dog herd, walk stamp, assignment, predation event, or ledger | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | `HerdState`, care stamps, `yardSiting`, `guardianHerdIds`, liabilities persist | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Stale walks and assignments remain observable across rollover | `src/farmbench/engine/predation.ts#predationRiskView` |
| Recovery action | Replacement dogs start with no walk stamp or protection; prior cover is not inherited | `src/farmbench/engine/predation.ts#assignGuardian` |
| Buyer/disposal gate | Replaced dogs never become phantom products at sale | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Liabilities and NAV survive snapshots, replay, and year rollover | `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Pass
Evidence class: source-verified
