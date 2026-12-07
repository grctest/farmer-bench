# Stage 03 — Work enabled and compatibility

**Stage question:** Is `roll` a real work-order operation that admits a roller hitched to a compatible 75 hp-class tractor, rejects an unmatched/missing power unit, charges 0.5 h attach and 8 kph travel, binds an operator, and cannot claim rolling while leased out, laid up, grounded or committed elsewhere?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| `roll` in work-order operations | `engine/scheduler/work-orders.ts:70` | source-verified | true |
| 75 hp floor via `required_power_hp` | `engine/machinery.ts:885-900`; `equipment.json:554-578` | source-verified | true |
| Roll requires mounted implement | `registry-work-order-activation.ts:1281-1307`; `machine-capability.ts:563-583` | source-verified | true |
| Attach 0.5 h, switch travel 8 kph | `engine/machinery.ts:761`, `:766` | source-verified | true |
| Laid-up machine blocked | `registry-work-order-activation.ts:1351-1360` | source-verified | true |
| Grounded/out-of-service blocked | `registry-work-order-activation.ts:200-212` | source-verified | true |
| Operator qualification gate | `registry-work-order-activation.ts:445-500` | source-verified | true |

## Trace

`start_work_order(operation='roll')` -> `createOperationWorkOrder` (capacity from 6.1 m) -> `activate_work_order` -> `resolveMachineBinding` -> `checkMachineConfigure` (75 hp) -> scheduler `machine-capability` re-check -> persisted order binding.

## Specifics and gaps

- A roller cannot be leased out and used simultaneously: a machine has one binding and `boundMachineIds` blocks sale/auction while bound.
- No shadow `roll` registration found.
