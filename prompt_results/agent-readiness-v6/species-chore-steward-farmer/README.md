# Species-chore steward farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support is **partially functional** (six paid chores, registration, alerts and a live Night pass exist and mutate persisted state; two seams are partially dead/truncated). Economic viability is **not verifiable** by this source-only audit — no fixed-seed 365-day run was performed, and egg collection books accrued units rather than minting inventory.

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

Scope: the narrow chore-steward tech tree only — poultry, small-ruminant and guardian-dog chores and their live consumers. Home life, disease diagnosis, ration formulation, breeding and marketing are out of scope except where a chore touches them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Partially functional |
| 2 Registration | stage-2-registration.md | Fully functional |
| 3 Chore execution | stage-3-chore-execution.md | Partially functional |
| 4 State effects | stage-4-state-effects.md | Partially functional |
| 5 Alerts and Night effects | stage-5-alerts-and-night-effects.md | Partially functional |
| 6 Predation interplay | stage-6-predation-interplay.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- findings-and-fixes.md — ranked findings with exact fixes and positive/negative regression scenarios.
- verification.md — evidence classes, symbol-location audit, gates, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `SPECIES_CHORES`, `performSpeciesChore`, `speciesChoreAlerts`, `registerSpeciesDetail`, `advanceSpeciesChoresNight`, `guardianWalkReduction`, `withoutGuardianWalkStamp` | `src/farmbench/engine/species-husbandry.ts` |
| `CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`, `recordCareTask` | `src/farmbench/engine/care.ts` |
| `registerPredation`, `predationRisk`, `assignedGuardianReduction`, `assignGuardian`, `installPredatorControl`, `advancePredationNight`, `predationAlerts`, `predationRiskView` | `src/farmbench/engine/predation.ts` |
| `runNightDomainPasses`, `createLaborSystem` | `src/farmbench/engine/labor-system.ts` |
| `speciesHusbandryToolEntries`, `predationToolEntries` | `src/farmbench/tools/registry/*.ts` |
| `livestockToolEntries` | `src/farmbench/tools/livestock/livestock.ts` |
| `livestockNavValueCents` | `src/farmbench/engine/zone-observability.ts` (imported by `scoring.ts`) |
