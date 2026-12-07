# Stage 02 - Work enabled and compatibility

**Stage question:** Must a `plant` order bind the planter, a >=150 hp tractor, an operator and seed; does `checkMachineConfigure` enforce the higher floor with a specific code; is attach/switch 0.5 h charged; is there no shadow registration; can the 12.2 m implement work unattached or without seed?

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
| 150 hp floor enforced | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (lines 896-910); catalog `required_power_hp: 150` | source-verified | Confirmed |
| Specific code | `IMPLEMENT_INCOMPATIBLE` | source-verified | Confirmed |
| Attach 0.5 h | `#ATTACH_SWITCH_HOURS` (761); `registry-work-order-activation.ts` lines 1131-1147 | source-verified | Confirmed |
| Single `plant` registration | `machineryToolEntries` + field-work registry | source-verified | Confirmed |
| Activation rejects mismatch | `src/farmbench/tools/registry-work-orders.ts` lines 2556-2600 | source-verified | Confirmed |

## Trace

`activate_work_order` -> `activateOperationWorkOrder` -> binding resolver -> `checkMachineConfigure` -> stamp attachment + switch hours.

## Source-verified specifics and gaps

- The 150 hp floor is enforced against the catalog row, and only the 150/300 hp tractors qualify (source-verified). No gap.
