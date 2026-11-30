# Gate 3 — Progressive and bounded

Fatigue, health, walk freshness, deterrence, and predation losses degrade under explicit clamps with no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated skipped walks, missed care, unrepaired yard across ticks | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` |
| Registration/availability predicate | One-claim-per-phase guard prevents stacked heals; dead dogs cannot be walked | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Handler | Health delta `+1` per walk clamped to 100; yard chores restore only siting | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Engine mutation | 0.55 ceiling, 30-day freshness decay, 40% health floor ramping over +30 points, head factor | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` |
| Scheduler/Night caller | Nightly risk capped at 0.2; kill events capped at 24; mortality settles integer head plus debt | `src/farmbench/engine/predation.ts#predationRisk`; `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Health, walk age, yard, assignment, and mortality debt persist between ticks | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Chore and predation alerts escalate as freshness decays and health falls | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Recovery action | Paid walk/repair gains are bounded; history is not erased | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | Protected-herd losses price through state-derived grades, never caller labels | `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`; `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade` |
| Ledger/NAV settlement | Integer-cent postings; single-path NAV with no unbounded accumulator | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
