# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no test runner or model provider used). The `lat` CLI is not installed, so
`lat check` was not run and `lat.md` was not modified.

## What was verified

- Cited files exist: `engine/labor.ts`, `engine/delegation.ts`,
  `engine/labour-ramp.ts`, `engine/labor-system.ts`,
  `engine/scheduler/capacity.ts`, `engine/task-assignments.ts`.
- Named symbols exist: `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`,
  `workerAvailable`, `settleWorkerPay`, `verifyTask`, `onboardingRampDays`,
  `schedulableCrewSlots`, `dailyLaborCycle`, `workerWithinDailyShiftCap`.
- Capacity consumes the onboarding factor (`capacity.ts:339`) and duty/overhead
  reserve (`capacity.ts:495-519`).
- Night pay run passes failed-review withholding (`labor-system.ts:927-952`).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- No runtime attempt of a consecutive-overtime sequence; the cap and fatigue
  proofs are source-level.
- Exact fatigue trajectories over many days were not enumerated.

## rg / grep queries used

- `fatigueGainForHours|NIGHT_FATIGUE_RECOVERY_POINTS|workerAvailable|settleWorkerPay|onboardingRampDays|schedulableCrewSlots|function verifyTask`
- `onboardingHoursFactorForWorker|onboardingHoursFactor|ONBOARDING_HOURS_MULTIPLIER`

## Evidence summary

All claims `source-verified`. No runtime or committed-artifact claims.
