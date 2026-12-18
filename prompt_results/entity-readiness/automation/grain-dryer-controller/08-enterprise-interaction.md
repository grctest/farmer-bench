# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Not functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The controller, the manual dryer tool and the wet-holding/mycotoxin reads are all registered. |
| Reachable | FAIL | The grain dryer fixed asset it serves cannot be acquired, built or registered by any production path. |
| Executed | PARTIAL | A control Night with no asset, power or input is a strict no-op; the dryer Night never executes its effect. |
| Effective | FAIL | No persisted moisture/wet-clock/grade delta is produced, so no downstream read can consume one. |
| Observable and recoverable | PARTIAL | `AUTOMATION_NO_DRYER`, `WET_HOLDING_LIMIT`, bin-heating and mycotoxin reads exist; the dryer itself is absent from `get_observation`. |
| Settled and durable | FAIL | No drying batch, fuel burn or lot re-grade is persisted from the controller. |
| Repeatable and economical | FAIL | Repeats as a cost-only loop. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `buy_automation`, `set_automation`, `get_automation_status`, `manage_storage` (`dry_batch`, `refuel_dryer`), `bin_entry`, sale outlets. |
| Registration/availability predicate | `grain_dryer_controller` purchase needs 60 field acres; the Night rule needs an enabled rule, a serviced asset and power; `dry_batch` needs a wet `bu` lot. |
| Handler | `autoGrainDrying`; `dryBatch`; `refuelDryer`. |
| Engine mutation | Drying would rewrite inventory moisture/quantity/grade, clear `wetHoldingHours`, append `dryingBatches`, burn `dryer.fuelGallonsAvailable` and post fuel. None of it happens. |
| Scheduler/Night caller | Scheduler slot (`runNightAutomations`) before the markets Night pass, which would consume the cleared wet clock in `grainNightShrinkLoss`. |
| Persisted state/invariants | `inventory` lots (`wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct`, `grade`), `dryingBatches`, `dryer`; `assertDryingBatchState` and `assertDryerAssetState` run in the hub. |
| Observation | `AUTOMATION_NO_DRYER`; wet-holding and silo-heating notices; `get_storage_status`; field/lot sale reads. |
| Ledger/NAV settlement | Fuel would post `fuel_expense`/`cash`; inventory NAV would move by dry-matter shrink. Neither moves. |
| Exact source symbol | `src/farmbench/engine/automation-effects.ts#autoGrainDrying`; `src/farmbench/engine/drying.ts#clearWetClockIfDry`, `#grainNightShrinkLoss`, `#effectiveGradeForLot`. |

## Entity-specific checks

- **Control Night is unchanged.** With no rules, no assets, no power seam, no drainage/waste/infrastructure seams, `runNightAutomations` returns the same state reference: each advance early-returns, `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` post nothing, no rule runs, and `advancePowerNight` returns `applyPowerAvailabilityBucket(state)` which is identity without the opt-in config. This is source-verified, not probed.
- **Named downstream read.** `clearWetClockIfDry` clearing `wetHoldingHours`/`wetHoldingLimitHours` is consumed by the market Night shrink (`grainNightShrinkLoss` uses `wetHoldingLimitHours`) and by `effectiveGradeForLot` at every outlet. The ordering supports it (scheduler before markets), but the controller never produces the delta.
- **Failed/unpowered controller does not silently leave the enterprise unserved - but the no-dryer case is only a notice.** The `AUTOMATION_NO_DRYER` notice has no `enablingTool` mapping (it is not in `NOTICE_TOOL_BY_CODE`) and its message names `manage_storage`; the interface has no dryer acquisition action, so the notice cannot lead to a fix. Wet-holding alarms do name `manage_storage`, which is at least actionable through manual drying.
- **Competition with the dryer asset.** The controller's effect and the manual `dry_batch` share the same drying authority and once keys, so a future controller cannot double-settle a manual batch. The two outlets differ in fee: manual `dry_batch` charges the commercial fee plus fuel; the Night controller charges fuel only.
- **Mycotoxin risk.** The controller would lower moisture and thus the risk index at sale; since it cannot run, wet lots keep their clock and risk unless the agent dries manually.

## Findings

- `GDC-01` **Critical** - the enterprise it serves (the dryer fixed asset) is unacquirable, so the controller is inert.
- `GDC-10` **Medium** - dryer recovery hints name tools that cannot create, repair or dispose a dryer.
- `GDC-11` **Medium** - the dryer is not projected into the engine observation.

Back to the [pack index](README.md).
