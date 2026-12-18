# Gate 2 - Immediate and stateful

**Verdict: Partially functional.** Every reachable first effect changes persisted
combine/header/order/field/lot/storage/ledger state, but several required cases
have no first material effect on the default path because their settlement is
absent (zoned mismatch/rock/stone) or unreachable (trap, spill, tank).

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | `harvest_field`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `manage_shop`, `schedule_maintenance`, `lay_up_machine`, `unload_grain`, `refuel` (see gate 1 for schemas). |
| Registration/availability predicate | `availableToolsForState` phase/domain filter; harvest requires mature stand; unload requires tank seam; header binding requires owned fleet record. |
| Handler | `createHarvestWorkOrder`/`createZonedHarvestWorkOrder`; `configureMachineToolEntry`; `calibrateToolEntry`; `repairToolEntries`; `shopToolEntries`. |
| Engine mutation | First persisted writes: `workOrders` row (proposed/queued/active), `machinery.machines` (`combineSettings`, `headerId`, `calibrationDays`, `outOfService`, `readyTick`, `condition`, `engineHours`, `grainTankBu`), inventory lot (minted with `combineLossApplied`, grade, moisture, value), `ledger.postings` + `finance.cashCents`, field stand/history/residue, notices. |
| Scheduler/Night caller | `runScheduler` advance/complete; Night machinery pass. |
| Persisted state | As gate 1. All effects are immutable spreads committed by the dispatcher after validation. |
| Observation/alert | Notices listed in gate 1 plus `get_machinery_status` and `get_work_orders`. |
| Recovery action | As gate 1. |
| Buyer/disposal result | Lot grade/value at `settledLotPriceCents`; machine sale quote; collateral value. |
| Ledger/NAV settlement | Balanced postings only (`ledger.ts#postLedgerEntry` rejects unbalanced); NAV reads the settled state. |
| Exact source symbol | `crop-completion-harvest.ts#applyHarvestCompletion`; `crop-zone-commit.ts#applyZoneDECommit`; `machinery-system.ts#createMachinerySystem`; `machinery.ts#applyMachineWear`, `#applyMachineFireDamage`; `harvest.ts#applyHarvestDowntime`. |
| Evidence class | source-verified; no runtime probe. |

## Required cases

| Case | First material effect | Status |
|---|---|---|
| Wrong header/crop, no override | No state change; `IMPLEMENT_INCOMPATIBLE` returned at order creation or binding | Refusal is the designed outcome (N1). |
| Acknowledged mismatch, whole-field | Lot minted with quantity `x0.82` and value docked 5% per bu; `headerMismatch` on effect | Persisted once. |
| Acknowledged mismatch, zoned (default) | None: order binds and zoned lot prices with no mismatch loss | **Gap (F-04-11)**. |
| Extreme combine settings | Lot quantity `x(1-rotorLoss)` and value `x(1-dock)`; `COMBINE_SETTINGS_LOSS` notice | Persisted once on the lot. |
| Rock ingestion, whole-field | `readyTick`/`outOfService`/`partsStatus` on combine + 25,000c `repairs`/cash post; stone-sensitive crops also lose condition | Persisted. |
| Rock ingestion, zoned (default) | None | **Gap (F-04-12)**. |
| Stone bruise dockage, whole-field | Lot quantity multiplied by `(1-stoneDockage)` | Persisted. |
| Stone bruise dockage, zoned | None | **Gap (F-04-12)**. |
| Header breakage | Header `outOfService`, `readyTick`, order paused | Persisted. |
| Combine fire (Night roll) | Condition loss, `outOfService`, `readyTick`, `lastFireEventId`, once-keyed loss post | Persisted. |
| Fire cleanup | 4,500c once-keyed post at a later Night (if cash >= 4,500c) | Persisted; silent skip when cash short. |
| Spill | None reachable | **Gap (F-04-15)**. |
| Calibration | `calibrationDays[kind]` stamped; worker hours accrued | Persisted. |
| Service | Condition restored to 100, `lastServiceEngineHours`, `odometerKm=0`, repairs/cash post | Persisted. |
| Lay-up | `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`; 8,500c post | Persisted. |
| Cold exposure | Condition/resale loss, `coldExposureCount`, notice | Persisted, capped 6/machine-year. |
| Tank full | `GRAIN_TANK_FULL` refusal before binding a new pass | Unreachable on opening/zoned unit (F-04-13/F-04-14). |
