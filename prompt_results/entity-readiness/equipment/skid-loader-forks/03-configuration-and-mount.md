# Stage 3 — Configuration and mount

Question: does `configure_machine` / `checkMachineConfigure` bind
`skid_loader_forks` with a 0.5 h switch time and 8 kph switch travel, treat it
as self-propelled with no separate power requirement, and refuse a job that
needs a different attachment with an actionable path?

## Verdict gate

**Partially functional** (source-verified): binding, switch time and
required-attachment scoping work; the sub-task suitability / overload / misuse
gate is not reachable through the provider schema.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Exposed — tool | `configure_machine` (domain `machinery`, action `configure`, phase `M/A/E`), generated closed schema admits `machineId`, `attachmentId`, `headerId`, `operation`, `optionIds`, `cropId`, `fieldId`, `seedPlateId`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa` | `src/farmbench/tools/registry/machinery-configure.ts` (`name: 'configure_machine'`); `registry.ts#fallbackInputSchema` | source-verified |
| Registration / availability | In `TOOL_REGISTRY` via `configureMachineToolEntry` (re-exported by `machinery.ts`); admitted in M/A/E; no `available` predicate | `registry.ts#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Switch hours | `ATTACH_SWITCH_HOURS = 0.5`; `attachChanged` when `nextAttachmentId !== currentAttachmentId`; `switchHours = 0.5` | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS`, `#checkMachineConfigure` | source-verified |
| Switch travel | `travelSpeedKphFor(machine.equipmentId, catalog)` reads `working_speed_kph`; `skid_loader` publishes `null` → `SWITCH_TRAVEL_SPEED_KMH = 8`; `switchKm = round(0.5 * 8) = 4` | `src/farmbench/engine/machinery.ts#SWITCH_TRAVEL_SPEED_KMH`, `#travelSpeedKphFor`, `#checkMachineConfigure`; `equipment.json` | source-verified |
| Self-propelled / no power requirement | Forks `mount: self_propelled`, `power_hp: null`, `required_power_hp: null`; `checkMachineConfigure` applies the HP gate only when `requiredPowerHp` is non-null, so the forks imposes no separate power requirement | `equipment.json`; `machinery.ts#checkMachineConfigure` | source-verified |
| Loader mount gate | A `kind: 'loader'` attachment requires a `kind: 'loader'` power unit; a tractor-bound forks yields `IMPLEMENT_INCOMPATIBLE`, enabling `configure_machine` | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Owned fleet only | `resolveFleetBinding` requires an owned machine (by `machineId` or `equipmentId`); unknown → `UNKNOWN_MACHINE` with `enablingTool: 'buy_machine'`; grounded → `MACHINE_OUT_OF_SERVICE`; laid up → `MACHINE_LAID_UP` (unlay); undelivered → `MACHINE_NOT_DELIVERED`; overdue → `DUE_SERVICE` (schedule_maintenance) | `machinery-configure.ts#resolveFleetBinding` | source-verified |
| Configure persistence | Handler stamps `machine.attachmentId` and `machine.configure.attachmentId` to the attachment's catalog `id` (`skid_loader_forks`) | `machinery-configure.ts#configure_machine` | source-verified |
| Switch cost to live order | When a bound active/reserved/paused order exists, `switchKm`/`switchHours` are added to the order (`remainingDistanceKm`, `switchHoursPending`) and worker hours are charged (overtime allowed) | `machinery-configure.ts#configure_machine` | source-verified |
| Wrong-job refusal path | A construct order stamped `requiredAttachmentId: 'skid_loader_forks'` refuses a different effective attachment (`IMPLEMENT_INCOMPATIBLE`, enabling `configure_machine`); `attachmentKind: 'loader'` refuses a non-loader | `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Sub-task suitability gate | `constructAttachmentGate` refuses forks for `grade`/`dig` and allows `lift`/`carry`; **but** the gate is only reached when `subTask` is supplied or `operation` is a sub-task literal; `operation` for construct is `'construct'` (not a sub-task) → not reached | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#ATTACHMENT_CONSTRUCT_SUITABILITY`; `machinery.ts#checkMachineConfigure` | source-verified |
| Provider schema closure | `configure_machine` generated schema omits `subTask`, `actualLoadT`, `misuseOverride`; `validateToolArgs` rejects them with "must NOT have additional properties" (static schema check) | `registry.ts#fallbackInputSchema`; `runner/tool-validation.ts#validateToolArgs` | source-verified |

## Complete trace

- **Public tool**: `configure_machine` (`action: configure`, phase `M/A/E`),
  `{ machineId, attachmentId: 'skid_loader_forks', operation: 'construct' }`.
- **Registration / availability**: `configureMachineToolEntry`, provider
  visible, phase-gated M/A/E; generated closed schema (not hand-written).
- **Handler**: reads `attachmentId`; `resolveFleetBinding` requires owned
  machine; checks mount, catalog capabilities, header scope, factory options;
  calls `checkMachineConfigure`; stamps `attachmentId`/`configure`; charges
  switch time to the bound order when one exists.
- **Engine mutation**: updates `state.machinery.machines[i]` and optionally
  `state.workOrders[i]` switch counters and `state.labour` hours/pay.
- **Scheduler/Night caller**: none directly; switch counters consumed by the
  scheduler when advancing the bound order (`MAX_SWITCH_HOURS_PENDING` cap 8).
- **Persisted state / invariants**: `attachmentId` persisted on the loader;
  work-order references remain valid; uniqueness invariant covers machine ids
  and bound attachments.
- **Observation / alert**: `get_machinery_status` exposes `attachmentId`,
  `configure`; `get_action_capacity` reflects the pairing.
- **Ledger / NAV**: switch time charges worker pay only when an order is bound;
  the attachment itself has its own purchase/NAV (stage 8).
- **Evidence class**: source-verified.

## Gaps recorded

- `F-SLF-02` (High): `subTask`, `actualLoadT`, `misuseOverride` are refused by
  the closed `configure_machine` schema, and `start_work_order` never stamps
  `subTask`/`actualLoadT`. The `constructAttachmentGate` suitability/overload/
  misuse branch is therefore unreachable from the public dispatcher for a
  construct job; only `requiredAttachmentId` / `attachmentKind` scoping is
  enforced end to end.
- `F-SLF-07` (Low): `suitableConstructTasks` in `equipment.json` is not read by
  the gate; `ATTACHMENT_CONSTRUCT_SUITABILITY` is the hard-coded authority.
