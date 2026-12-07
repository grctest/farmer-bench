# Stage 02 — Work enabled and compatibility

**Stage question:** Must a `till` order bind the subsoiler, a >=150 hp tractor, an operator and an eligible field, with a specific underpowered rejection, a 0.5 h attach charge, and no unattached or forbidden-field work?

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
| `till` work-order operation | `engine/scheduler/work-orders.ts:70` | source-verified | true |
| Single start tool | `tools/registry/scheduler.ts:341` | source-verified | true |
| 150 hp floor with hp reason | `engine/machinery.ts:885-900` | source-verified | true |
| Till requires mounted implement | `registry-work-order-activation.ts:1281-1307`; `machine-capability.ts:563-583` | source-verified | true |
| Implement cannot self-power | `machine-capability.ts:585-607` | source-verified | true |
| Attach 0.5 h | `engine/machinery.ts:761` | source-verified | true |

## Trace

`start_work_order` -> `createOperationWorkOrder` (capacity from 3 m and 5 kph) -> `activate_work_order` -> `resolveMachineBinding` -> `checkMachineConfigure` -> scheduler `machine-capability` -> persisted binding.

## Specifics and gaps

- No second `till` registration found.
- The 3 m width cannot be worked without a mounted implement.
