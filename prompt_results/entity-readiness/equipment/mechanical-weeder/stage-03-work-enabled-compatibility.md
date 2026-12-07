# Stage 3 — Work enabled and compatibility

**Question:** Is `weed` a real work order that binds a 75 hp tractor, charges 0.5 h attach + 8 kph travel, scales capacity by condition, and refuses double-booking?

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
| `weed` work-order operation | `scheduler/work-orders.ts:72` | source-verified | Pass |
| 75 hp floor, specific rejection | `checkMachineConfigure` `machinery.ts:832` | source-verified | Pass |
| Attach 0.5 h, travel 8 kph | `ATTACH_SWITCH_HOURS` `:761`; `SWITCH_TRAVEL_KMH` `:766` | source-verified | Pass |
| Capacity from width/speed/efficiency | `registry-work-orders.ts:860`; `physics.ts:98` | source-verified | Pass |
| Condition slows progress | `machineWorkRateFactor` `machinery.ts:374`; `scheduler/index.ts:1030` | source-verified | Pass |
| Busy/grounded/laid-up refused | `registry-work-order-activation.ts:1044`, `:1340`, `:1354` | source-verified | Pass |

## Trace

`start_work_order` → `createOperationWorkOrder` → `activate_work_order` → hp/capability gate → reserve/activate → switch hours → `advanceWorkOrder`.

## Specifics and gaps

- The weeder is tractor-mounted (`fuel_capacity_l: null`).
