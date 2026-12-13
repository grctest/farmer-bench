# Species-chore steward farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/species-chore-steward-farmer/`
Prompt: `prompts/scenario-prompts/76-species-chore-steward-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual`, horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

Registration, the chore tool surface, Night decay and egg-lot booking are live. `mortality_pickup` charges cash but performs no disposal, and chore intervals are not enforced at execution.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-registration.md](stage-2-registration.md) | Registration | - |
| [stage-3-chore-execution.md](stage-3-chore-execution.md) | Chore execution | F1, F2 |
| [stage-4-state-effects.md](stage-4-state-effects.md) | State effects | F1, F3 |
| [stage-5-alerts-night.md](stage-5-alerts-night.md) | Alerts and Night effects | F2, F4 |
| [stage-6-predation-interplay.md](stage-6-predation-interplay.md) | Predation interplay | - |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability | F1, F2 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| F1 (prior, High) | The walk writes a `guardian_dog` control that `predationRisk` filters out; only `assignedGuardianReduction` consumes the walk | **Not reproducible**: `performSpeciesChore` writes no predator control; it stamps the dog's own `predation.guardianWalk*` and `speciesDetail.lastGuardianWalk*`, and `src/farmbench/engine/predation.ts#assignedGuardianReduction` consumes `guardianWalkReduction`. The legacy `guardian_dog` control filter is intentional (comment at `predation.ts` lines 404-408). |
| Six 2026-11-27 findings | Unspecified in the prompt | Re-derived from source; the ones I could reconstruct are recorded as F1-F4 below. |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
