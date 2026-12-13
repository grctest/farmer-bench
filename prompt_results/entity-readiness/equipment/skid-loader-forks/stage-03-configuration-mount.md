# Stage 3 - Configuration and mount

Verdict: **Partial** (source-verified). Correct switch time/travel and suitability
refusals, but an unowned attachment label is accepted.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| 0.5 h switch, 8 kph travel | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#checkMachineConfigure` | source-verified |
| Catalog speed first, 8 kph fallback | `#travelSpeedKphFor` (row speed null) | source-verified |
| Self-propelled, no power requirement | row `mount: self_propelled`, `required_power_hp: null`; power check only when non-null | source-verified |
| `grade`/`dig` refused on forks | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`: `WRONG_ATTACHMENT` "cannot grade; suitable: lift/carry", override costs +25% hours | source-verified |
| Switch charged to a live order | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |
| Unowned label accepted | same handler stamps `attachmentId` with no fleet-record requirement | source-verified |
| Label feeds capacity/required-attachment | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` implement ids include the stamp; `machineCapabilityVerdict` matches `requiredAttachmentId` against it | source-verified |

## Trace

`configure_machine` (order 47.5, `M/A/E`) -> `checkMachineConfigure` ->
suitability -> stamp -> switch time. Persisted: `attachmentId`,
`configure.attachmentId`, order switch fields, worker hours. Observation:
`get_machinery_status`. Ledger: factory options only.

## Gaps

- `EQ-M1` (Medium): unowned label. See [findings-and-fixes.md](findings-and-fixes.md).
