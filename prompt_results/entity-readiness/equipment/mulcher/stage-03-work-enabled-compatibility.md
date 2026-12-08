# Stage 3 — Work enabled and compatibility

**Question:** Are `mulch` and `terminate_cover` real work orders that bind a 75 hp tractor, charge 0.5 h attach + 8 kph travel, derive 8 ac/h, and refuse double-booking?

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
| `mulch`/`terminate_cover` in scheduler operations | `WORK_ORDER_OPERATIONS` `src/farmbench/engine/scheduler/work-orders.ts:72` (`terminate_cover` `:76`, `mulch` `:81`) | source-verified | Pass |
| 8 ac/h published rate overrides width plan | `src/farmbench/tools/registry-work-orders.ts:987-995` | source-verified | Pass |
| 75 hp floor with specific rejection | `checkMachineConfigure` `machinery.ts:832` | source-verified | Pass |
| Attach 0.5 h, travel 8 kph | `ATTACH_SWITCH_HOURS` `:761`; `SWITCH_TRAVEL_KMH` `:766` | source-verified | Pass |
| Operator qualification / crew hours bind or queue | `activateOperationWorkOrder` `registry-work-order-activation.ts` | source-verified | Pass |
| Busy/grounded/laid-up cannot be double-booked | `registry-work-order-activation.ts:1044`, `:1340`, `:1354` | source-verified | Pass |

## Trace

`start_work_order`/`terminate_crop` → `createOperationWorkOrder` (`registry-work-orders.ts:386`) → `activate_work_order` → `activateOperationWorkOrder` → hp/capability gate → reserve/activate → switch hours → scheduler `advanceWorkOrder` (rate scaled by `machineWorkRateFactor` at `scheduler/index.ts:1030`).

## Specifics and gaps

- 8 ac/h is a catalog literal for the mulcher; the width-based plan is replaced by the published rate.
- The mulcher must be the bound attachment for `mulch`; `terminate_cover` clears the same capability/hp gate but is then refused by the crop-scope check because the mulcher publishes `crop_scope: []` (NEW-01 in findings-and-fixes.md; `machine-capability.ts:519-556`, source-verified).
