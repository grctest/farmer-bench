# Stage 02 - Work enabled and compatibility

**Stage question:** Must a `plant` order bind the planter, a >=75 hp tractor, an operator and seed; does `checkMachineConfigure` enforce the horsepower floor with a specific code; is attach/switch time (0.5 h) charged; is there no shadow registration; can the implement work unattached or without seed?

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

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Power floor enforced | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (lines 896-910) | source-verified | Confirmed |
| Specific incompatible code | same, `code: 'IMPLEMENT_INCOMPATIBLE'` | source-verified | Confirmed |
| Capability gate | same, lines 911-922 | source-verified | Confirmed |
| Attach/switch 0.5 h | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS` (line 761); switch hours in `checkMachineConfigure` (942-944) | source-verified | Confirmed |
| Switch time charged to the active order | `src/farmbench/tools/registry-work-order-activation.ts` lines 1131-1147 | source-verified | Confirmed |
| Single `plant` registration | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` + field-work registry | source-verified | Confirmed |
| Activation rejects power/capability mismatches | `src/farmbench/tools/registry-work-orders.ts` lines 2556-2600 | source-verified | Confirmed |

## Trace

`create_work_order`/`activate_work_order` -> `activateOperationWorkOrder` -> `resolveBinding` -> `checkMachineConfigure({powerHp, requiredPowerHp, implementCapabilities, operation})` -> `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` on failure -> on success stamp `configuredAttachmentId` and add `switchHoursPending`.

## Source-verified specifics and gaps

- The 75 hp floor, capability check and 0.5 h attach are live and reachable (source-verified).
- Operator and seed prerequisites are enforced at work-order creation/activation (see stage 05 for the seed debit).
