# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no test runner or model provider used). The `lat` CLI is not installed, so
`lat check` was not run and `lat.md` was not modified.

## What was verified

- Cited files exist: `engine/task-assignments.ts`, `engine/workforce.ts`,
  `engine/delegation.ts`, `engine/scheduler/capacity.ts`,
  `tools/registry/labor.ts`, `tools/registry/scheduler.ts`.
- Named symbols exist: `planChore`, `setSpendLimit`, `withinSpendAuthority`,
  `delegateWorkOrder`, `schedulableCrewSlots`, `dutyHoursReservedForState`.
- `DOMAIN_EFFECT_CHORES` excludes `spray`/`harvest_support`
  (`tools/registry/labor.ts:103-112`).
- `delegateWorkOrder` checks `withinSpendAuthority` before mutation
  (`delegation.ts:707-710`).
- `dutyHoursReservedForState` is added to the overhead reserve
  (`capacity.ts:516`).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- No runtime attempt of an over-limit delegation or an oversized standing
  duty; all are source proofs.
- Exact duty-hour arithmetic for a specific roster was not enumerated.

## rg / grep queries used

- `function planChore|function setSpendLimit|function withinSpendAuthority|function delegateWorkOrder|schedulableCrewSlots`
- `TASK_KIND_SPECS|dutyHoursReservedForState|planChore\(|MAX_SPEND_AUTHORITY_CENTS`
- `DOMAIN_EFFECT_CHORES|workerWithinDailyShiftCap`

## Evidence summary

All claims `source-verified`. No runtime or committed-artifact claims.
