# Gate 6 - Observable and actionable

**Verdict: Partially functional.** Most harvest/field/repair/service/storage alerts
disclose a cause and an enabling tool before irreversible loss, but the grain
tank is not observable until it refuses a bind, combine calibration has no
dedicated alert, rock ingestion has no notice beyond the harvest report and
ledger memo, and the spill observation is unreachable.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | `get_machinery_status`, `get_field_status`, `get_work_orders`, `get_notices`, `get_observation`, `get_action_capacity`; plus the mutation tools in gate 1. |
| Registration/availability predicate | Observe-domain reads are phase `'*'`; all are provider-visible from `TOOL_REGISTRY`. |
| Handler | `machinery.ts#machineryToolEntries` (status), `observability.ts#observabilityToolEntries`, `observe.ts#observeToolEntries`, `scheduler.ts#schedulerToolEntries`. |
| Engine mutation | None (reads); alerts are appended by Night/mutation passes. |
| Scheduler/Night caller | Notices raised by `machinery-system.ts`, `scheduler/index.ts`, `crop-completion-harvest.ts`, `storage-logistics.ts`. |
| Persisted state | `notices[]` with stable ids; machine readout fields. |
| Observation/alert | See table below. |
| Recovery action | Each alert names or implies the enabling tool. |
| Buyer/disposal result | Grade/refusal shown at sale readouts (`get_inventory`, quotes, sale results). |
| Ledger/NAV settlement | Alerts precede settlement; no alert itself posts cash. |
| Exact source symbol | `machinery.ts#get_machinery_status` entry; `machinery-system.ts#addNoticeOnce`, `#applyFuelReserveNotices`, `#applyFuelColdNotice`; `crop-completion-harvest.ts` `COMBINE_SETTINGS_LOSS` notice; `machinery.ts#machineSpillObservation`. |
| Evidence class | source-verified. No runtime probe. |

## Required alerts

| Alert | Present? | Detail |
|---|---|---|
| Harvest window | Partial | Catalog-window warnings (`outsideCatalogWindowWarning`) and horizon disclosure (`harvestHorizonDaysForCrop`); no hard harvest deadline notice. |
| Field lodging/moisture | Partial | Lodging enters the loss at cut; pre-cut moisture estimate exists (`predictedHarvestMoistureFor`, weather/field reads); no dedicated lodging alert before harvest. |
| Tank | Partial | `GRAIN_TANK_FULL` at binding names `unload_grain`; `grainTankBu` is absent from `get_machinery_status`, so fullness is only visible at refusal (F-04-13). |
| Calibration | Partial | Sprayer/planter/irrigation/cultivator/mower/baler/tyre notices exist; no combine-specific calibration notice (F-04-23). `CALIBRATION_STATUS` requires an `extendedSystems.calibration` seam. |
| Service | Yes | `SERVICE_DUE` notice and `get_machinery_status` hours/km; `schedule_maintenance` enabling tool. |
| Breakdown | Yes | Order paused `machine breakdown`; `MACHINE_GROUNDED` notice names `repair_machine`; repair/downtime fields in status. |
| Rock | Partial | `harvestReport.rockIngestionDowntimeDays` and the repair ledger memo; no notice and no enabling tool on the zoned path (F-04-12). |
| Storage heating | Yes | Storage status/grade readouts, `get_storage_status` grain temperature with provisional label, co-storage and pest alerts. |
| Repair | Yes | `REPAIR_COMPLETED`, shop ready/overdue alerts, `readyTick`/`partsStatus` in status. |
| Fire | Yes | `MACHINE_FIRE` notice with condition before/after and ready tick; cleanup notice when charged. |
| Cold/fuel | Yes | `FUEL_GELLING_RISK`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`; cold-start refusal names `refuel`. |
| Spill | Unreachable | `MACHINE_SPILL` observation helper exists but no spill can be recorded (F-04-15). |
| Header structural break | Yes | `IMPLEMENT_STRUCTURAL_BREAK` for tillage; header break pauses the order and status shows `outOfService`. |
