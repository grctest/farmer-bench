# Stage 3 - Configuration and mount

Verdict: **Partial** (source-verified). The blade validates against the bound
loader, charges 0.5 h switch with 8 kph travel, and refuses a non-`grade`
sub-task with an actionable code. It can also be stamped as a free label with no
fleet record.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| 0.5 h switch, 8 kph travel | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#checkMachineConfigure` | source-verified |
| Catalog travel speed first | `#travelSpeedKphFor` (blade `working_speed_kph` is null, so 8 kph fallback) | source-verified |
| Self-propelled, no power requirement | row `mount: self_propelled`, `required_power_hp: null` | source-verified |
| `dig`/`lift`/`carry` refused on the blade | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`: `WRONG_ATTACHMENT` "skid_loader_blade cannot dig; suitable: grade" unless `misuseOverride` (+25% hours) | source-verified |
| Switch time charged to a live order | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` adds `switchKm`/`switchHoursPending` and operator hours | source-verified |
| Attachment need not be owned | same handler stamps `attachmentId` from `fleetMachine?.equipmentId ?? attachmentArg` with no ownership requirement | source-verified |

## Trace

`configure_machine` (order 47.5, `M/A/E`) -> `checkMachineConfigure` ->
`constructAttachmentGate` -> stamp `attachmentId`/`configure.attachmentId` ->
charge switch time to the bound order. Persisted state and invariants as in the
bucket audit. Observation: `get_machinery_status` shows the stamp. Ledger: only
optional factory-option prices post.

## Gaps

- `EQ-M1` (Medium): unowned label accepted. See
  [findings-and-fixes.md](findings-and-fixes.md).
- The stamped label feeds `requiredAttachmentId` matching and work-order width
  without a fleet record (stage 4).
