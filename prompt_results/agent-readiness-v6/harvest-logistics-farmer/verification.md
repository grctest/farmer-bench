# Verification - harvest-logistics farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema/dispatch path (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- Tools: `get_field_status`, `get_action_capacity`, `get_machinery_status`,
  `get_contractor_market`, `manage_harvest`, `hire_contractor`,
  `cancel_contractor_booking`, `get_reputation`, `get_community`.
- `harvestLogisticsToolEntries` and the engine owners `assignGrainCart`,
  `bookCustomCrew`, `setStrawFate`, `harvestLogisticsAlerts`, `logisticsFor`
  (full read of `engine/harvest-logistics.ts`).
- Contractor market and Night: `contractorWeekQuote`, `bookContractor`,
  `cancellationPenaltyFromCostCents`, `reputationAdjustedContractorCapacityPct`,
  `settleDueContractorBookings` and its `labor-system.ts:563` caller.
- Scheduler/fuel/wear: `capacityResourcesForState` (crew from employed workers),
  `createSchedulerSystem`, `createMachinerySystem`, `machineFuelBurnL`,
  `applyMachineWear`.
- Residue/downstream: `residueKgHaForHarvest`, `applyCropWorkOrderCompletion`,
  `applyFieldOperationCompletion`, `FieldState.strawFate`.
- Standing/observation/invariants: `adjustReputation`, `buildObservation`,
  `assertHarvestLogisticsState`, `assertStateInvariants`, `computeNav`,
  `scoreFarmRun`.
- Hand-harvest gate: `handHarvestLabourRequirementForCrop`,
  `handHarvestCrewCovers` and the harvest-order call site.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `hire-contractor.ts` was read at its booking/cancellation call sites, not in
  full.
- `coop-system.ts` settlement was read around the due-booking loop.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `assignGrainCart|bookCustomCrew|setStrawFate|harvestLogisticsAlerts`
- grep `harvestLogistics|starvationRisk|strawFate`
- grep `settleDueContractorBookings|contractorWeekQuote|bookContractor|cancellationPenaltyFromCostCents|reputationAdjustedContractorCapacityPct`
- grep `handHarvest|hand_harvest`
- python read of `input-schema-fallbacks.json` for `manage_harvest`,
  `hire_contractor`, `cancel_contractor_booking`
- reads: `engine/harvest-logistics.ts` (full), `registry/harvest-logistics.ts`
  (full), `contractor-capacity.ts:300-514`, `coop-system.ts:940-1080`,
  `registry-work-order-harvest.ts:160-230,555-650`, `capacity.ts:395-430`,
  `crop-completion.ts:1570-1650`, `crop-zone-commit.ts:700-740`,
  `observe-views.ts:2840-2860,4425-4445`, `invariants-extra.ts:1070-1105`.

## Evidence summary

| Claim | Class |
|---|---|
| Cart records are alert-only, caller-authored | source-verified |
| Straw fate unconsumed | source-verified |
| Crew booking gates hand harvest (V33-02) | source-verified |
| Crew booking not capacity; labour double-charged | source-verified |
| Crew records year-less | source-verified |
| Contractor market/Night settlement live | source-verified |
| Persona profitability | not established |
