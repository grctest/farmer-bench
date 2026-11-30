# Gate 7 — Recoverable at real cost

Care, walks, yard repair, reassignment, predator control, disposal, and replacement are reachable, bounded, and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `perform_species_chore` (800 walk / 12000 repair / 400 watering), `manage_predation` controls and assignment | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` |
| Registration/availability predicate | Yard repair needs confined housing or an assigned structure; water chore always available | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Handler | One-claim-per-phase guard refuses duplicate charges; dead dogs cannot be walked | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Engine mutation | Repair rewrites the whole siting record through one writer; water chore tops reserve plus stamp | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Scheduler/Night caller | Night decay resumes after recovery; no silent full-value restore | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` |
| Persisted state | Walk stamps, siting, care ledger, and assignments retain history after recovery | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Chore alerts escalate until the paid fix is applied, then clear | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Recovery action | Bounded gains (walk +1 health, 0.55 deterrence ceiling); unfit/dead dogs stay at zero | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` |
| Buyer/disposal gate | Recovered dogs are still unsaleable; protected-herd value reflects residual damage | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Each recovery posts one labor/cash entry; retries cannot double-charge | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
