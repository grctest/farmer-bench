# Stage 3 — Work enabled and compatibility

**Question:** Is `stone_pick` a real work order that binds a 75 hp tractor, charges 0.5 h attach + 8 kph travel, derives 3 ac/h, and refuses double-booking?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `stone_pick` work-order operation | `WORK_ORDER_OPERATIONS` `scheduler/work-orders.ts:72` | source-verified | Pass |
| 75 hp floor, specific rejection | `checkMachineConfigure` `machinery.ts:832` | source-verified | Pass |
| Attach 0.5 h, travel 8 kph | `ATTACH_SWITCH_HOURS` `:761`; `SWITCH_TRAVEL_KMH` `:766` | source-verified | Pass |
| 3 ac/h from catalog literal | `registry-work-orders.ts:987-995` | source-verified | Pass |
| Rate scaled by condition | `scheduler/index.ts:1030` | source-verified | Pass |
| Busy/grounded/laid-up refused | `registry-work-order-activation.ts:1044`, `:1340`, `:1354` | source-verified | Pass |

## Trace

`start_work_order` → `createOperationWorkOrder` (`registry-work-orders.ts:386`) → `activate_work_order` → `activateOperationWorkOrder` → hp/capability gate → reserve/activate → switch hours → `advanceWorkOrder`.

## Specifics and gaps

- The picker is tractor-mounted (`fuel_capacity_l: null`); the tractor is the power unit.
