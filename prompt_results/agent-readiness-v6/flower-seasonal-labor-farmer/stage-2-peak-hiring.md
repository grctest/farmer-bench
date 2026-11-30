# Stage 2 — Peak hiring (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Peak hiring draws from a state-derived candidate pool with a peak premium and one-time hiring cost.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| hire action | `hire_worker`, `engine/labour-management.ts#hireWorker` | source-verified | supported |
| seasonal demand / peak phase | `seasonalCrewDemand`, `isPeakHirePhase` | source-verified | supported |
| pool size / surge / cost | `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents` | source-verified | supported |
| onboarding ramp | `engine/labour-ramp.ts#onboardingHoursFactorForWorker`, `ONBOARDING_PEAK_PHASES` | source-verified | supported |
| rejection rollback | `hireWorker` returns `{ok:false}` before state change | source-verified | supported |

**Trace:** `hire_worker` → state-derived market pool → candidate identity/skill band → hiring cost ledger → worker record → observation. Guard paths (unknown candidate, over-capacity) reject non-destructively.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
