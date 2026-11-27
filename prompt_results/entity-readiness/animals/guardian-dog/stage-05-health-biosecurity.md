# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Health, treatment, disease and death stop the protective effect; no caller can forge guardian status. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordTreatment`/`withdrawalTicksRemaining` | `src/farmbench/engine/livestock-health.ts:35/:66` | source-verified |
| `advanceHerdDisease` applies to every herd | `src/farmbench/engine/livestock-disease.ts:151-234` | source-verified |
| `assignGuardian` validates species, live head, health≥70, fresh walk | `src/farmbench/engine/predation.ts:300-341` | source-verified |
| `guardianWalkReduction` fails closed on dead/ill/stale/unworked dog | `src/farmbench/engine/species-husbandry.ts:387-427` | source-verified |
| `herdWelfare` reads dog health/siting | `src/farmbench/engine/livestock-welfare.ts:88-219` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_predation action=assign_guardian` with `guardianHerdId`; `husbandry_task action=treat`, `call_vet`; `perform_species_chore` for walks.
- **Handler / engine mutation.** `assignGuardian` writes `guardianHerdIds` only after validating a live, fit, freshly walked guardian; `guardianWalkReduction` is the single authority for continued contribution.
- **Night caller.** `assignedGuardianReduction` feeds `predationRisk`; `advancePredationNight` applies losses.
- **State + invariants.** `herd.healthPct`, `status`, `guardianHerdIds`, walk stamps; invariants bound health/count.
- **Observation / alert.** `predationRiskView` publishes `guardianWalkEfficacyPct` and stale-walk alerts.
- **Ledger / NAV.** Vet/treatment fees post; no receivable for a dog.
- **Exact source symbols.** `assignGuardian` `predation.ts:300`; `guardianWalkReduction` `species-husbandry.ts:387`; `assignedGuardianReduction` `predation.ts:268`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- No caller-declared health flag can bypass the seam: all factors are read from persisted herd state. Pass.
- Vaccination/health chores for dogs are generic; no dedicated dog vaccination product. Low drift (GD-04).
