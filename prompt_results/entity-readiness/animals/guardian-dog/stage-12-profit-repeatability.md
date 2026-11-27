# Stage 12 — Profit, invariants and repeatability (the predation seam)

**Verdict: Partially functional.** The seam is real at source through `assignGuardian` + walk stamps, but the prompt's claimed registration path is stale; no controlled fixed-seed comparison was run.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `predationRisk` reads assigned guardian reduction | `src/farmbench/engine/predation.ts:364-422`, `:406-413` | source-verified |
| `assignedGuardianReduction` reads persisted dog count/health/walk | `predation.ts:268-290` | source-verified |
| `installPredatorControl` rejects `guardian_dog` | `predation.ts:79-104`, `:468-516` | source-verified |
| `advancePredationNight` applies real head loss | `predation.ts:595-715` | source-verified |
| `assertStateInvariants` hub | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_predation action=register_predation`, `action=assign_guardian`; `perform_species_chore choreId=walk_guardian_dogs`.
- **Registration / availability.** `assignGuardian` requires a live, healthy (≥70), freshly walked guardian; the tool description states guardian_dog is not installable via `installPredatorControl` (`tools/registry/predation.ts:32`).
- **Handler / engine mutation.** `guardianHerdIds` on the protected herd drives a multiplicative reduction in `predationRisk`; Night draw then kills/injures with reduced probability and posts death movements.
- **Scheduler/Night caller.** `runTick` → `advancePredationNight`.
- **State + invariants.** Dog count/health/walk stamp and protected-herd `guardianHerdIds` persist across ticks/year boundary.
- **Observation / alert.** `predationRiskView` publishes `guardianWalkEfficacyPct`; `predationAlerts` names next tools.
- **Ledger / NAV.** Dog capital/feed/wages are costs; avoided predation losses are real protected-herd value retained.
- **Exact source symbols.** `predationRisk` `predation.ts:364`; `assignGuardian` `:300`; `assignedGuardianReduction` `:268`; `advancePredationNight` `:595`.
- **Evidence class.** source-verified; **no runtime probe** (no controlled 0-dog vs 1–4-dog comparison executed).

## §3 specific checks

- GD-01 (High): the advertised `installPredatorControl` guardian path is dead; the real seam is `assignGuardian`. A dog that changes no loss figure would be capability-dead, but source shows a real reduction path — not runtime-proved.
- Economic viability: not verifiable; technical support: partially supported.
