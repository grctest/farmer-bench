# Stage 3 - Night runner

Does `runNightAutomations` fire every rule in the documented order?

## What works

`runNightAutomations` (`src/farmbench/engine/automation.ts:498-807`) has one live caller: the scheduler system at the Night close (`src/farmbench/engine/scheduler/index.ts:2233-2240`). Within one call it runs, in this fixed order:

1. `advanceInfrastructureNight` (`:511`)
2. `advanceDrainageNight` (`:512`)
3. `advanceWasteInspectionNight` (`:513`)
4. `chargeAutomationAnnualMaintenance` (`:514`)
5. `chargeAutomationLabourNight` (`:515`)
6. Every enabled rule in `state.automation.rules` array order (`:516-756`), each either executing an asset or recording an execution result.
7. Every installed asset not already executed, in assets array order, recording `no_enabled_rule`, `power_unavailable`, or execution (`:757-790`).
8. Protected-structure Night energy (`:791-802`).
9. `advancePowerNight` (`:803-805`).

The order is deterministic (persisted arrays), and the run is recorded: `executions` are written to `extendedSystems.lastAutomationNight` with year/day (`:806-820`) and returned to the caller. Each asset executes at most once per Night through `wornAssets` (`:517,739-740,783-784`), and wear is charged once (`executeAutomationAsset`, `automation.ts:188-215`).

## What is broken or missing

- Rule order is registration order, not a documented policy; a later rule that shares an asset with an earlier one is silently skipped (`asset_already_executed_tonight`). Deterministic, but the agent cannot choose which rule wins except by editing the array (set_automation replaces by id, appends new ones).
- The irrigation branch executes the controller asset and then also creates a work order (`:520-660`), so one rule can produce two effects in one Night - the execution log records only the rule's work-order outcome, not the asset tuning.
- `didWork` for notice-only assets is derived from notes, so the wear charge and `applied` flag can be true with no state change (`FB-08-01`/`FB-08-03`).

## How to fix

- Sort rules by an explicit, published key (priority, kind, id) or document registration order as the policy.
- Log both effects of the irrigation rule (asset tuning and work order).
- Derive `applied` from `effect.state !== state`, and record notices separately.

## Evidence

- `src/farmbench/engine/automation.ts:188-215,498-820`; `src/farmbench/engine/scheduler/index.ts:2233-2240`.
- `lat.md/scheduler.md#Standing night automations`.
- Runtime: not re-probed.
