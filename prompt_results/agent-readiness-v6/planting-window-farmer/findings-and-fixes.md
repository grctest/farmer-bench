# Findings and fixes — Planting-window farmer

Current-source findings re-derived by direct reads. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Open findings

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| V28-02 | Medium | 4 Damage and replant | `getReplantAdvice` prefers caller `plantingDay` over `stand.plantingDay` (`observability.ts`) and feeds the caller value to `replantTriggered`; crust loss prefers a caller-shaped `rainMmLast48h` over `stand.crustRain48hMm`. `replantRecommended` prefers a persisted `stand.replantRecommended` when present, so steering applies when that field is absent; the response still echoes the caller planting day. Two agents with the same stand can receive different verdicts. | src/farmbench/tools/registry/observability.ts#getReplantAdvice; src/farmbench/engine/timing-curves.ts#replantTriggered | Ignore caller `plantingDay` for the verdict, or label it `whatIf` and return both engine-derived and hypothetical verdicts; read rain from persisted `stand.crustRain48hMm` only. | Call with no `plantingDay`: verdict uses `stand.plantingDay` and matches the completed stand. | Call with an extreme `plantingDay`: verdict and echoed day must equal the no-argument call (or be clearly marked `whatIf`). |
| V28-03 | Low | 5 Coverage protection | The prompt maps `file_acreage_report` to `insurance.ts#insuranceToolEntries`, but current source registers it in `finance.ts` (`financeToolEntries`). `get_insurance_status` is in `observe.ts`, `enroll_insurance`/`claim_prevented_planting` in `insurance.ts`, and `activate_work_order` in `scheduler.ts`. Tool names and phases are correct; only ownership citations are stale. | src/farmbench/tools/registry/finance.ts#financeToolEntries; src/farmbench/tools/registry/observe.ts#observeToolEntries; src/farmbench/tools/registry/insurance.ts#insuranceToolEntries; src/farmbench/tools/registry/scheduler.ts | Update the prompt/doc map to current owners using narrow symbol links (the tool behavior itself needs no change). | A lookup of `file_acreage_report` resolves to `finance.ts#financeToolEntries` with phase M/A/E. | A lookup under `insurance.ts#insuranceToolEntries` finds no such tool and reports a stale citation. |

## Resolved since the prior audit (no longer reproduce)

- **V28-01 (was High) — FIXED (source-verified).** `registry-work-order-planting.ts#createPlantingWorkOrder` now returns `VALIDATION_ERROR` (`'coverage is derived from published state'`) when `finalPlantingOverride`/`final_planting_override` is supplied, no longer stores it in `effectData`, and the past-final warning branch is unconditional (`if (finalDay !== null && isPastFinalPlanting(...))`). `crop-completion.ts` still defensively reads `effectData.finalPlantingOverride` (always undefined) and `timing-curves.ts#finalPlantingCoverage` still accepts an `override` argument, but no live caller can set it true: the 0.7 `FINAL_PLANTING_VOID_FACTOR` applies to post-deadline planting. The High defect no longer reproduces.

## Historical / remediated leads (not current findings)

- V28-01's only residue is dead code: the `override === true` branch in `finalPlantingCoverage` and the defensive read in `crop-completion.ts` have no live setter. Not an implemented loop.
- The four-phase/365-day phase clock and work-order carry-over/resume are wired through `scheduler.ts#runScheduler`; no new defect found in this re-run.
