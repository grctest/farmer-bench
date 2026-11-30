# Gate 2 — Immediate and stateful

The first material effect of every dog omission changes persisted herd, walk, yard, assignment, predation, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Skipped walk, bad yard, sick/dead assignment attempt, missed care | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Registration/availability predicate | Species gate rejects non-dog chores; assignment rejects unfit dogs without mutation | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#assignGuardian` |
| Handler | `GUARDIAN_WALK_STALE`, `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`, `NOT_A_GUARDIAN_DOG` coded refusals | `src/farmbench/engine/predation.ts#assignGuardian` |
| Engine mutation | Walk stamp freshness, health floor, head factor, and yard siting evaluated on every risk read | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` |
| Scheduler/Night caller | Night risk product consumes the same reduction; kills clear the walk stamp | `src/farmbench/engine/predation.ts#predationRisk`; `src/farmbench/engine/predation.ts#advancePredationNight` |
| Persisted state | `HerdState.yardSiting`, `predation.guardianWalkYearIndex/Day`, `healthPct`, `head`, care stamps | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Stale-walk and unfit-dog states surface before the next Night draw | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/predation.ts#predationAlerts` |
| Recovery action | Fresh paid walk restores the stamp; yard chores rewrite siting before reassign | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | `DEADSTOCK_NOT_SALEABLE` refuses dead-dog value at the sale seam | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | No phantom value posts on refusal; only paid chores post cash | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
