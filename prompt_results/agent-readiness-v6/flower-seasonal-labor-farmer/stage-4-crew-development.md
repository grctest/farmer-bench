# Stage 4 — Crew development (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Training and morale have live effects on worker skill and cut value/cost.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| train / coach / promote | `train_worker` (`labour-management.ts`), `laborTrainingToolEntries`, `laborPerformanceToolEntries` | source-verified | supported |
| performance score / night | `worker-performance.ts#performanceScore`, `advanceWorkerPerformanceNight` | source-verified | supported |
| morale / resignation risk | `crew-morale.ts#moraleBand`, `resignationRisk` | source-verified | supported |
| skill reaches cut economics | `workerSkillFactor` at `crop-completion.ts:1298,1370` scales lot value and labour cost | source-verified | supported |

**Trace:** training → persisted skill/performance → Night development → `workerSkillFactor` at cut settlement → different grade value and per-cut labour charge. Skill gains are economically visible at the cut boundary.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
