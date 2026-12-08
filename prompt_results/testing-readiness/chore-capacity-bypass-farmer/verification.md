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

## Enhancement pass

Re-verified against current source under the same fixed setup (seed 42,
current ruleset, "standard diversified farm", 365 days). No runtime was run.

- `schedulableCrewSlots` still exists at
  `src/farmbench/engine/scheduler/capacity.ts:635-648` and still floors at one
  slot for any positive reserve (`:647`). `crewSlotsAfterReserves`
  (`:620-628`) is the live path used by `capacityTruthView` (`:707-722`) and
  `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:215-220`).
- No engine caller of `schedulableCrewSlots` exists; it remains public API
  (`src/farmbench/public/engine.ts:797`,
  `src/farmbench/public/engine-operations.ts:142`,
  `src/farmbench/api-manifest.json:944`) and is still cited by
  `lat.md/scheduler.md:47`.
- `planChore` (`src/farmbench/engine/task-assignments.ts:765`) still calls
  `workerWithinDailyShiftCap` at `:939-951`; the function now lives in
  `src/farmbench/engine/labor.ts:509-520` (inner
  `withinOperatorDailyShiftCap` `:523-542`).
- `advanceStandingDuties` is still called at
  `src/farmbench/engine/delegation.ts:424` but is owned by
  `src/farmbench/engine/workforce.ts:644`.
- `dutyHoursReservedForState` (`workforce.ts:890-898`) still feeds the
  overhead reserve (`capacity.ts:488-519`, duty term at `:516`).

What could not be verified: runtime behaviour of an oversized standing duty or
an over-limit delegation (no dispatcher probe authorized); all conclusions are
source proofs. Queries used: `schedulableCrewSlots`, `advanceStandingDuties`,
`dutyHoursReservedForState`, `crewHoursAfterReserve`, `DOMAIN_EFFECT_CHORES`,
`choreHoursToday`. Evidence classes: source-verified only; runtime not
re-probed.
