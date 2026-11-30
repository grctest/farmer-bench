# Stage 3 — Scheduling cuts (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Qualified cutters bind to work orders by skill factor; a generic standing-duty seam exists but is not flower-cut specific (SL-05).

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| worker schedule / standing duty | `set_worker_schedule`, `setStandingDuty` (`engine/workforce.ts:296`) | source-verified | supported |
| delegation / binding | `delegate_work_order`, `bindRunnableCropWorkOrder`, `workerSkillFactor` (`:1114`) | source-verified | supported |
| reserved hours | `reserveHoursForState` (`workforce.ts:851`) | source-verified | supported |
| labour capacity / scheduler | `createLaborSystem`, `runScheduler` | source-verified | supported |
| completion mutation | `applyCropWorkOrderCompletion`, `crop-completion.ts:1298` | source-verified | supported |
| flower-cut standing duty | no flower-cut task in `setStandingDuty` (`CareTask` only) | source-verified | **SL-05 (open)** |

**Trace:** schedule → work order → scheduler binds qualified worker → completion stamps `workerSkillFactor` on the cut lot and posts labour. No caller label can bind an unqualified cutter; fatigue/skill are state-derived.

**Verdict: supported, with SL-05 carried.** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
