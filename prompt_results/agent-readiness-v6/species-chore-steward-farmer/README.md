# species-chore steward farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional (six paid chores, free registration, alerts and a live Night pass mutate persisted state; two seams are dead/truncated)**. Economic viability is **Not verifiable by a source-only audit — no fixed-seed 365-day run was performed, and egg collection books accrued units rather than minting inventory**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent running a full 365-day season through the public tool surface: register each eligible herd, perform every chore on its interval, track litter/egg/care effects, and answer due-work alerts. It does not diagnose disease, formulate rations, or market.

## Scope
Species chores and their live consumers only (poultry, small-ruminant, guardian-dog chores). Home life, succession, disease diagnosis, ration formulation, breeding and marketing are out of scope except where a chore touches them.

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
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `SPECIES_CHORES / registerSpeciesDetail / performSpeciesChore / speciesChoreAlerts / advanceSpeciesChoresNight / guardianWalkReduction / withoutGuardianWalkStamp` | `src/farmbench/engine/species-husbandry.ts (:100, :513, :177, :450, :535, :387, :436)` |
| `CARE_TASK_SPECS / careStatus / herdIsNeglected / recordCareTask` | `src/farmbench/engine/care.ts` |
| `registerPredation / predationRisk / assignedGuardianReduction / assignGuardian / installPredatorControl / advancePredationNight / predationAlerts / predationRiskView` | `src/farmbench/engine/predation.ts (:268, :399-401, :300, :440)` |
| `runNightDomainPasses / createLaborSystem` | `src/farmbench/engine/labor-system.ts (:701 calls advanceSpeciesChoresNight)` |
| `speciesHusbandryToolEntries / predationToolEntries` | `src/farmbench/tools/registry/species-husbandry.ts:17 / predation.ts:23` |
| `livestockToolEntries` | `src/farmbench/tools/livestock/livestock.ts` |
| `livestockNavValueCents` | `src/farmbench/engine/zone-observability.ts:305 (imported scoring.ts:63, used :446)` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 6. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
