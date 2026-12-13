# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| 28-day lead not cleared | `MACHINE_NOT_DELIVERED` with availability | yes | yes | wait | `machine-capability.ts:225-245` |
| Too late for the window | `LEAD_TIME_EXCEEDS_HORIZON` / late-planting refusal | yes | yes | earlier order | `machinery.ts:995-1010`; `latePlantingWindowVerdict` |
| Wrong crop scope | `CROP_SCOPE_MISMATCH` with crop and scope | yes | yes | `plant_field` on a potato field | `machine-capability.ts:810-840` |
| Tier not certified | `TIER_NOT_QUALIFIED` | yes | yes | `manage_workforce` certify | `equipment-acquisition.ts:38-50` |
| No seed inventory | order stays queued with `order_input` recovery | yes | yes | `order_input` | `scheduler/index.ts:1419-1455` |
| Mud / frost | `TRAFFICABILITY`, `FROZEN_GROUND` pause, wear ×2.5/×1.6 | yes | yes | `manage_work_windows` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322` |
| Unqualified operator | `OPERATOR_EXHAUSTED` / specialty refusal | yes | yes | `manage_workforce` | `scheduler/index.ts#operatorQualifiedForOperation` |
| Dry tank | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`, pause `machine refuel — tank dry` | yes | yes | `refuel` | `machine-capability.ts:290-305` |
| Grounded | `MACHINE_OUT_OF_SERVICE` + pause | yes | yes | `repair_machine` | `machine-capability.ts:187-198` |
| Overdue calibration / service | `DUE_SERVICE`; `PLANTER_UNCALIBRATED` population debit | yes | yes | `schedule_maintenance`, `calibrate_equipment` | `machine-capability.ts:261-273`; `machinery-system.ts:1265-1290` |
| Cold start | `COLD_START_REFUSED` | yes | yes | `refuel` winter diesel | `machine-capability.ts:276-288` |
| Rejected repair / sale | specific codes before writes | yes | yes | named tools | `machinery-repair.ts:90-350`; `machinery.ts:1489-1530` |

| Trace element | Evidence |
|---|---|
| Invariants | `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`). |
| Rollback | `invokeBatch` rolls back state and transcript on the first failure. |
| Idempotency | Content-hash call keys; once-keyed ledger/repair helpers; seed settled once (`seedSettled`). |
| Evidence class | source-verified. |

## Assessment

Each guard returns a specific code with an enabling tool and leaves state
unchanged. No path mints cash, duplicates the asset, half-applies a planting or
strands a queued order; a seed shortage keeps the order queued with a recovery
action rather than failing it.

## Gaps

None.
