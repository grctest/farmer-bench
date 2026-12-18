# Stage 11 — Failure modes and recovery (`planter_8row`)

**Stage verdict: Fully functional.**

## Complete trace

| Failure | Rejection code (specific, non-destructive) | Enabling / recovery tool | Exact symbol | Evidence class |
|---|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` with "implement needs 75 hp but …" | `configure_machine` | `src/farmbench/engine/machinery.ts#checkMachineConfigure:913–927`; `src/farmbench/engine/scheduler/machine-capability.ts:781–797` | source-verified |
| Untrafficable / frozen field | `FIELD_NOT_TRAFFICABLE`; `FROZEN_GROUND` pause + notice | `get_field_status`, `advance_one_day`; optional `trafficOverride` | `src/farmbench/tools/registry-work-order-planting.ts:886–896`; `src/farmbench/engine/machinery-system.ts:531–539, 626–637` | source-verified |
| Empty seed supply | `SEED_INVENTORY_SHORTFALL` (order stays queued) | `order_input` / `buy_input` | `src/farmbench/engine/scheduler/index.ts:1465–1474` | source-verified |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice | `calibrate_equipment` | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:1313–1326` | source-verified |
| Grounded / broken planter | `MACHINE_OUT_OF_SERVICE` (reason `grounded_until_serviced`) or breakdown pause | `repair_machine`, `activate_work_order` | `src/farmbench/engine/scheduler/machine-capability.ts:185–197`; `src/farmbench/engine/machinery-system.ts:541–570`; `src/farmbench/engine/observe.ts#buildObservation` (paused_operator alert) | source-verified |
| Failed cold start | `COLD_START_REFUSED`, `FROZEN_GROUND` (calibration) | `refuel` (winter diesel), retry after thaw | `src/farmbench/engine/scheduler/machine-capability.ts:266–288`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:192–203` | source-verified |
| Rejected repair | `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING` | `borrow_operating_line`, `order_input`, `train_worker` | `src/farmbench/tools/registry/machinery-repair.ts:99–350` | source-verified |
| Failed auction | `not_sold` stamp + 7,500¢ fee posted once | `relist_machine_auction` | `src/farmbench/tools/registry/machinery-auction.ts:235–284, 410–440` | source-verified |

## Recovery-path checks

| Check | Source | Result |
|---|---|---|
| `buildObservation` discloses next enabling tool | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | Pass — alerts/notices normalized to registered tool ids |
| Retry rebinds tractor, seed, operator without double-charge | `src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder`, `#resumeWorkOrder`; `src/farmbench/engine/scheduler/index.ts#consumeSeedInventoryForPlantOrder` guarded by `seedSettled` | Pass — once-keys/`seedSettled` prevent double posting |
| No rejected order creates stand or cash | Bookings return before mutation; completion happens only for `complete` orders | Pass |
| Non-destructive refusals | Handlers return `{state, code, data}` without state writes on refusal | Pass |
| Schema admits aliases / required alternatives | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` | Pass |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Every enumerated failure has a specific, non-destructive code | see table above | source-verified | Pass |
| `buildObservation` names next enabling tool | `observe.ts#buildObservation`, `observe-alerts.ts#noticeEnablingTool` | source-verified | Pass |
| Retry does not double-charge or double-plant | `seedSettled`, once-keys, completion guards | source-verified | Pass |
| Rejected order posts no cash and creates no stand | early returns before completion | source-verified | Pass |

## Stage findings

- None open. Note that the `PLANTER_UNCALIBRATED` recovery advice is accurate for the whole-field path but currently misleading on zoned fields (PL8-ZONE-CAL, stage 4/9); the rejection/recovery *mechanics* themselves are sound.

Runtime behavior not re-probed.
