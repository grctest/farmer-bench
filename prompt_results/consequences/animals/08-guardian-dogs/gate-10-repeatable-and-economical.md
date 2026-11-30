# Gate 10 — Repeatable and economical

A second season and working-dog cycle reaches terminal state without harness faults; guard paths fail safely with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full buy/care/walk/yard/assign/predation/dispose/replace loop repeatable in year two | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Registration/availability predicate | Species and cap guards reject bad second-cycle inputs with codes, not crashes | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP` |
| Handler | `WRONG_SPECIES`, `PRECONDITION_FAILED`, `GUARDIAN_WALK_STALE`, `INSUFFICIENT_FUNDS` fail safely | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#assignGuardian` |
| Engine mutation | Bounded deterrence (0.55), capped risk (0.2), capped events (24), clamped welfare | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare` |
| Scheduler/Night caller | Multi-year Night ticks apply the same settlement without silent resets | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Second-cycle dogs start clean; prior liabilities and history persist separately | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Owner availability, slip, and injury rates bound support load per cycle | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`; `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable` |
| Recovery action | Technical support (walks, yard repair, controls) costed separately from livestock revenue | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`; `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` |
| Buyer/disposal gate | No dog product means no second-cycle valuation exploit exists | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Repeated cycles post independently; replay-safe NAV with no compounding | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
