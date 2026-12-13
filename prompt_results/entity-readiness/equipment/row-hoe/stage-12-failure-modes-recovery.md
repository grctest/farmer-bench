# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| Mud / frost | `TRAFFICABILITY`; `FROZEN_GROUND` pause; wear ×2.5/×1.6 | yes | yes | `manage_work_windows` / `install_tile` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322` |
| Misaligned rows | `ROW_SPACING_MISMATCH` with row spacing | yes | yes | `configure_machine` / different field | `registry-work-order-activation.ts:865-880` |
| Closed canopy | `CANOPY_CLOSED` with stage | yes | yes | earlier timing / `spray_field` | `registry-work-order-activation.ts:881-900` |
| Broadcast crop | `HOE_NON_ROW_CROP` | yes | yes | `spray_field` | `registry-work-order-activation.ts:843-864` |
| Unqualified operator | `OPERATOR_EXHAUSTED` / specialty refusal | yes | yes | `manage_workforce` | `scheduler/index.ts#operatorQualifiedForOperation` |
| Missing tractor | `IMPLEMENT_INCOMPATIBLE` | yes | yes | `configure_machine` | `machine-capability.ts:556-585`, `:785-805` |
| Dry tank | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`, pause `machine refuel — tank dry` | yes | yes | `refuel` | `machine-capability.ts:290-305`; `registry-work-order-activation.ts:978-1020` |
| Grounded | `MACHINE_OUT_OF_SERVICE` + pause | yes | yes | `repair_machine` | `machine-capability.ts:187-198` |
| Overdue service | `DUE_SERVICE` | yes | yes | `schedule_maintenance` | `machine-capability.ts:261-273` |
| Cold start | `COLD_START_REFUSED` | yes | yes | `refuel` (winter diesel) | `machine-capability.ts:276-288` |
| Rejected repair | `UNKNOWN_MACHINE`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` | yes | yes | named tools | `machinery-repair.ts:90-350` |
| Rejected sale | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | yes | yes | `terminate_lease`, `release_lien`, cancel | `machinery.ts:1489-1530` |

| Trace element | Evidence |
|---|---|
| Invariants | `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`). |
| Rollback | `invokeBatch` rolls back state and transcript on the first failure. |
| Idempotency | Content-hash call keys; once-keyed ledger/repair helpers. |
| Evidence class | source-verified. |

## Assessment

Every guard returns a specific code with an enabling tool and leaves state
unchanged. The bad-tool completion is a disclosed consequence (seedbank up,
stand damage, notice), not a silent failure. No path mints cash, duplicates the
asset, half-applies a pass or strands a queued order.

## Gaps

None.
