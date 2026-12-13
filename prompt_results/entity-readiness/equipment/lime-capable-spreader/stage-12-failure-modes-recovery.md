# Stage 12: Failure modes and recovery

Verdict: **Functional** for the engine guards; one recovery gap is carried from stage 10 (**LIME-INVENTORY-OVERSOLD**).

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| Seven-day lead not cleared | `MACHINE_NOT_DELIVERED` with `availableDay`/`availableYearIndex` | yes | yes | wait / `get_machinery_status` | `machine-capability.ts:225-245` |
| Order too late for the horizon | `LEAD_TIME_EXCEEDS_HORIZON` | yes | yes | earlier `buy_machine` | `machinery.ts:995-1010` |
| No kit / kit-less spreader | `LIME_SPREADER_REQUIRED` | yes | yes | `configure_machine` / `buy_machine` | `registry-work-order-lime.ts:132-167`; `machine-capability.ts:731-764` |
| No lime inventory (booking) | `INSUFFICIENT_INVENTORY` with requested/available tons | yes | yes | `order_input` | `registry-work-order-lime.ts:106-116` |
| Lime consumed by another order | `TypeError` at completion → `HARNESS_ERROR` | no (not a tool code) | state rolls back, but the order can stay stuck | none disclosed | `crop-operations.ts:741-745` |
| Mud / frost | `TRAFFICABILITY` at booking, `FROZEN_GROUND` pause, wear ×2.5/×1.6 | yes | yes | `manage_work_windows` / `install_tile` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322` |
| Unqualified operator | `OPERATOR_EXHAUSTED` / specialty refusal | yes | yes | `manage_workforce`, rest | `scheduler/index.ts#operatorQualifiedForOperation` |
| Dry tank | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`; pause `machine refuel — tank dry` | yes | yes | `refuel` | `machine-capability.ts:290-305`; `registry-work-order-activation.ts:978-1020` |
| Grounded | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) + pause | yes | yes | `repair_machine` | `machine-capability.ts:187-198` |
| Overdue service | `DUE_SERVICE` | yes | yes | `schedule_maintenance` | `machine-capability.ts:261-273` |
| Cold start | `COLD_START_REFUSED` | yes | yes | `refuel` (winter diesel) | `machine-capability.ts:276-288` |
| pH at ceiling | `LIME_AGRONOMIC_WINDOW_CLOSED` | yes | yes | different field / soil test | `registry-work-order-lime.ts:168-175` |
| Rejected repair | `UNKNOWN_MACHINE`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` | yes | yes | named tools | `machinery-repair.ts:90-350` |
| Rejected sale | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | yes | yes | `terminate_lease`, `release_lien`, cancel | `machinery.ts:1489-1530` |

| Trace element | Evidence |
|---|---|
| Invariants | `assertStateInvariants` on post-invoke state in `src/farmbench/runner/dispatcher.ts`. |
| Rollback | `invokeBatch` rolls back state and transcript on the first failure. |
| Idempotency | Content-hash call keys; once-keyed ledger and repair helpers. |
| Evidence class | source-verified. |

## Assessment

Every guard except the lime-inventory race returns a specific code with the enabling tool and leaves state unchanged. No path mints cash, duplicates an asset, half-applies lime or strands an order in the ordinary flows; the dispatcher commits only after the guard chain. The one exception is the unreserved lime inventory: a legitimate second order can reach completion without enough tonnes and throws instead of pausing.

## Gaps

- **LIME-INVENTORY-OVERSOLD** (stage 10).
- No other gap.
