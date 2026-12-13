# Stage 3 - Configuration and mount

Verdict: **Partial** (source-verified). `configure_machine` validates the bucket
against the bound loader and charges a 0.5 h switch with 8 kph travel, and a
mismatched sub-task is refused with `configure_machine` named as the enabling
tool. But the tool stamps the attachment id on the loader without requiring the
bucket to be owned, so the configured state is also reachable as a free label.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Switch time 0.5 h, travel 8 kph | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS = 0.5`, `#SWITCH_TRAVEL_KMH = 8`, used by `#checkMachineConfigure` (`switchHours`, `switchKm`) | source-verified |
| Travel speed resolves catalog speed first | `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (falls back to 8 kph when the catalog row has no speed; the bucket has `working_speed_kph: null`) | source-verified |
| Self-propelled with no power requirement | catalog row `mount: self_propelled`, `required_power_hp: null`; the power check in `checkMachineConfigure` only runs when `requiredPowerHp` is non-null | source-verified |
| Wrong sub-task refused with a path | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` returns `WRONG_ATTACHMENT` ("skid_loader_bucket cannot grade; suitable: dig/lift/carry") unless `misuseOverride` pays +25% hours; `configure_machine` returns the code with the reason | source-verified |
| Switch time is charged to a live order | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` adds `switchKm`/`switchHoursPending` to the bound active order and charges the operator's hours via `updateWorkerDay` | source-verified |
| Attachment need not be owned | `configureMachineToolEntry` resolves `attachmentEquipmentId = fleetMachine?.equipmentId ?? attachmentArg` and stamps `attachmentId`/`configure.attachmentId` with no fleet-record requirement | source-verified |
| Order-capacity planning reads the stamped label | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` builds `implementIds` from `ownedMachine?.attachmentId`/`configure?.attachmentId` and prices width from that catalog row | source-verified |
| Construct verdict accepts the label | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` resolves `attachmentId` from `machine.attachmentId ?? machine.configure?.attachmentId`; the `requiredAttachmentId` comparison passes on the catalog row even when no fleet record exists | source-verified |

## Trace

`configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts`,
order 47.5, domain `machinery`, phase `M/A/E`) -> `checkMachineConfigure`
(`src/farmbench/engine/machinery.ts`) -> loader suitability through
`constructAttachmentGate` -> stamp `attachmentId` + `configure.attachmentId`
on the loader fleet record -> switch travel/time charged to a bound live order.
Persisted state: `MachineState.attachmentId`, `configure.attachmentId`,
`switchHoursPending`, `totalDistanceKm`, worker `hoursWorked`/`payAccruedCents`.
Invariants: `assertStateInvariants` validates unique ids and bound machines.
Observation: `get_machinery_status` publishes `attachmentId` and `configure`.
NAV/ledger: only the optional factory-option price posts; the attachment label
itself has no ledger leg.

## Gaps

- `EQ-M1` (Medium): an unowned attachment id is accepted as configuration and
  then satisfies construct `requiredAttachmentId` matching and work-order
  capacity planning. Only an explicit `attachmentId` at activation is checked
  for ownership. See [findings-and-fixes.md](findings-and-fixes.md).
- The configured attachment also determines which fleet record the machinery
  tick wears and which one the capability gate checks; when no fleet record
  exists, none of those checks apply (stage 9 finding context).
