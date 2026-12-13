# Verification - combine-settings farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema/dispatch path (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- Tools: `get_field_status`, `get_machinery_status`, `get_action_capacity`,
  `get_work_orders`, `schedule_maintenance`, `repair_machine`, `manage_shop`,
  `calibrate_equipment`, `refuel`, `configure_machine`, `harvest_field`.
- Harvest creation/activation: `createHarvestWorkOrder`,
  `parseHarvestSettingFields`, `maybeActivateCropWorkOrder`,
  `activateOperationWorkOrder`, `applyCropWorkOrderCompletion`.
- Combine/header/rock economics: `combineLossFromSettings`,
  `headerMismatchOutcome`, `headerMismatchAtOrder`, `rockIngestionOutcome`,
  `applyHarvestDowntime`, `combineRotorLossPct`, `crackedGrainDockPct`,
  `COMBINE_ROTOR_LOSS_BASE_PCT`, `hasCombineLossApplied`.
- Fleet/recovery: `applyMachineWear`, `breakdownHazard`, `rollBreakdown`,
  `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`,
  `repairDowntimeDays`, `machineGrounded`, `coldStartFailureRisk`,
  `completeReadyRepairs`, `axleLimitLb`, `createMachinerySystem`.
- Timing/skill: `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`,
  `assessWorkWindow`, `workWindowAlerts`, `workWindowGateForOrder`,
  `isTrafficable`, `workerSkillFactor`.
- Durability: `buildObservation`, `assertStateInvariants`, `computeNav`,
  `scoreFarmRun`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `machinery-system.ts` was read around the combine-loss block and cold-start
  call sites, not in full.
- `workerSkillFactor` internals were not read line by line (call sites only).
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `combineLossFromSettings|combineRotorLossPct|crackedGrainDockPct|headerMismatchOutcome|rockIngestionOutcome`
- grep `combineLossApplied|hasCombineLossApplied`
- grep `COMBINE_ROTOR_LOSS_BASE_PCT`
- grep `COLD_START_UPSET_PCT|COLD_WEAR_MULTIPLIER|workWindowGateForOrder|coldStartFailureRisk`
- grep `groundSpeedKph`, `axleLimitLb`
- reads: `harvest.ts:330-600`, `crop-completion-harvest.ts:790-880,1280-1335`,
  `machinery-system.ts:1540-1640`, `registry-work-order-harvest.ts:40-180,400-520,770-850`,
  `work-windows.ts` (call sites), `scheduler/index.ts:840-1000`,
  `registry-work-order-zones.ts:260-340`.

## Evidence summary

| Claim | Class |
|---|---|
| Settings exposed, validated, persisted, consumed | source-verified |
| Settings penalty-only, no speed cost (C32-R2) | source-verified |
| Night combine-loss copy shadowed with unit bug (C32-R1) | source-verified |
| Header mismatch refused by default | source-verified |
| Rock downtime seam cleared at Night | source-verified |
| Scheduler revalidates trafficability/qualification | source-verified |
| Persona profitability | not established |
