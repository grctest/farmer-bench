# 11. Failure modes and recovery

## Scope

Enumerate and verify: breakdown, empty tank, overdue calibration (`SPRAYER_UNCALIBRATED`), uncertified applicator, drift/bee-hazard rejection, grounded field, cold-start refusal, missing parts, lien-blocked sale; check each code is specific, non-destructive and names the next tool.

## Failure-mode matrix

| Failure | Code(s) | Emitted by | Non-destructive? | Next tool |
|---|---|---|---|---|
| Breakdown | `MACHINE_BREAKDOWN` / `MACHINE_OUT_OF_SERVICE` | `createMachinerySystem`, `machineCapabilityVerdict`, `repair_machine` | yes (state mutation is the breakdown itself; not a rollback path) | `repair_machine`, `schedule_maintenance` |
| Empty tank | `FUEL_EMPTY`, `FUEL_RESERVE_LOW` | `machineCapabilityVerdict`, `createMachinerySystem`, `lowFuelReserveObservation` | yes — pause before wear/hours | `refuel` |
| Overdue calibration | `SPRAYER_UNCALIBRATED` notice; over-application stamped on effect | `applyCalibrationConsequences` | n/a — consequence, not refusal | `calibrate_equipment` |
| Uncertified applicator | `NOT_CERTIFIED`, `REGULATORY_BLOCK` | `registry-work-order-activation.ts`; scheduler `qualifiesOperator` | yes — no state mutation | `manage_workforce` (`certify`), `hire_worker` |
| Drift/wind | `LABEL_VIOLATION` (`WIND_SPEED`, `DRIFT_OFF_TARGET`, `BUFFER` …) | `checkStandardSprayBlocks`, `checkZoneSprayBlocks`, `checkApplicationLabel` | yes — returns before any state mutation | recompute timing/setup; `spray_field` retry |
| Bee hazard | `POLLINATOR` warning / `LABEL_VIOLATION` (strict) | `applySprayLabelChecks`; `manage_sprayer notify` is the pollinator-notice path | yes | `manage_sprayer notify` |
| Grounded field | `FROZEN_GROUND`; trafficability pause in `createMachinerySystem` | machinery system | yes — order paused, field state untouched | `get_field_status`; retry |
| Cold-start refusal | `COLD_START_REFUSED` | `machineCapabilityVerdict` | yes | `refuel` (winter grade) |
| Missing parts | `PARTS_UNAVAILABLE` (yard) / `partsStatus: ordered` (dealer, adds delay) | `repair_machine` | yes — refuses before cash moves | `manage_shop` order parts / `repair_machine` dealer |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` | yes | `pay_off_lien`, `release_lien` |
| No capable unit | `NO_CAPABLE_EQUIPMENT`, `MACHINE_NOT_DELIVERED`, `DUE_SERVICE`, `MACHINE_LAID_UP`, `MACHINE_OUT_OF_SERVICE` | `machineCapabilityVerdict`, `createSprayWorkOrder` | yes | `buy_machine`, `schedule_maintenance`, `unlay_machine`, `repair_machine` |
| Tank/mix/setup | `SPRAYER_SETUP_OUT_OF_BOUNDS`, `TANK_MIX_TOO_LARGE`, `TANK_MIX_INCOMPATIBLE`, `EXPIRED_STOCK`, `INSUFFICIENT_INVENTORY` → `QUEUED` | `createSprayWorkOrder` | yes | `order_input`, adjust setup |

## Rollback / non-destructiveness

- `createSprayWorkOrder` performs all label/stock/cash/setup checks before `createOperationWorkOrder`; any refusal returns `{ state, code, data }` with the original state (no inventory, hours or cash moved).
- `activateOperationWorkOrder` validates capability and capacity before mutating the order to `reserved`; a failed activation leaves the order `queued` with an enabling tool (or drops an out-of-scope proposal).
- `buy_machine` rejects `LEAD_TIME_EXCEEDS_HORIZON` / `TIER_NOT_QUALIFIED` before posting; a failed check leaves cash unchanged.
- A thrown handler error is classified by `classifyToolError` (`VALIDATION_ERROR` vs `HARNESS_ERROR`) and the dispatcher rejects the call; `invokeBatch` treats each call atomically.
- The dispatcher caches idempotent call results and locks repeated failing calls (`LIMIT_REACHED`, `lockedUntilPhase`), so a repeated rejection cannot mutate state.

## Gate verdicts

- **Observable/recoverable**: yes — every enumerated rejection names the next tool.
- **Non-destructive**: yes — source-verified that refusal paths return the input state before mutation.

## Stage verdict

**Fully functional (static)**.

## Findings

None open in this stage.

