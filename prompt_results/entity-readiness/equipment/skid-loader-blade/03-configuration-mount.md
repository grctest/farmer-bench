# Stage 3 — Configuration and mount

**Stage verdict: Partially functional (source-verified).** Binding, switch time
and the attachment-mismatch gate work; the provider-facing configure schema
misses the two load/suitability keys the handler reads, and `start_work_order`
ignores `attachmentId`. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

`configure_machine` / `checkMachineConfigure` binds `skid_loader_blade` with a
0.5 h switch and 8 kph switch travel, treats it as `self_propelled` with no
separate power requirement, and refuses a job needing a different attachment
with an actionable path.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Configure tool exposed | pass | source-verified | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (order 47.5, phase `M/A/E`, domain `machinery`) |
| Binding requires an owned fleet record | pass | source-verified | local `resolveFleetBinding` in the same file: absent id → `UNKNOWN_MACHINE` with `enablingTool: 'buy_machine'` |
| Attachment health / status gates | pass | source-verified | `resolveFleetBinding`: out-of-service → `MACHINE_OUT_OF_SERVICE`; lease expired → `MACHINE_NOT_DELIVERED`; laid up → `MACHINE_LAID_UP` (`unlay_machine`); grounded → `MACHINE_OUT_OF_SERVICE`; undelivered; overdue service → `DUE_SERVICE` (`schedule_maintenance`) |
| Self-propelled mount accepted | pass | source-verified | `configure_machine` mount check only fires when `mount !== 'self_propelled'` and `boundEquip.kind !== mount`; the blade is `self_propelled` |
| No power requirement | pass | source-verified | `required_power_hp: null` in the catalog row; `checkMachineConfigure` skips the hp comparison for null/undefined |
| Capability check | pass (when operation named) | source-verified | `checkMachineConfigure` refuses an attachment whose `capabilities` lack the supplied `operation` (`IMPLEMENT_INCOMPATIBLE`, "implement cannot perform …") |
| Loader suitability gate | partially reachable | source-verified | `checkMachineConfigure` runs `constructAttachmentGate` only when `subTask` is given **or** `operation` is one of `grade/dig/lift/carry`; the blade is suitable for `grade` only |
| Switch hours 0.5 | pass | source-verified | `ATTACH_SWITCH_HOURS = 0.5` in `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Switch travel 8 kph → 4 km | pass | source-verified | `SWITCH_TRAVEL_KMH = 8`; `travelSpeedKphFor('skid_loader', catalog)` returns the fallback 8 (loader `working_speed_kph` null); `switchKm = 0.5 × 8 = 4` |
| Switch time charged to a live order | pass | source-verified | handler adds `switchKm` to `totalDistanceKm`/`remainingDistanceKm` and `switchHours` to `switchHoursPending` (capped at `MAX_SWITCH_HOURS_PENDING`), and charges the operator via `updateWorkerDay`; otherwise returns `plannedOnly: true` |
| Provider schema admits the bind args | pass | source-verified | `exportToolSchemas()` for `configure_machine` includes `machine_id`/`machineId`, `attachmentId`, `operation`, `headerId`, `options`/`option_ids`, `seedPlateId`, `implement_weight_kg`, `tyre_pressure_kpa`, `ballast_kg` |
| Provider schema admits `subTask` / `actualLoadT` | **fail** | source-verified | neither key is in `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` nor in the generated `configure_machine` schema, so a provider cannot send them (BLF-06) |
| Mismatch refusal is actionable | pass | source-verified | `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts`) returns `IMPLEMENT_INCOMPATIBLE` with `requiredAttachmentId` and `enablingTool: 'configure_machine'` (or `buy_machine` for `attachmentKind`) |
| Job remembers its attachment | **fail** | source-verified | `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) reads `requiredAttachmentId`/`attachmentKind` but never records a caller `attachmentId` on a `construct_structure` effect (BLF-H1) |

## End-to-end trace

- **Exposed** — one `configure_machine` entry; the blade is verified to be a
  provider-visible name via `exportToolSchemas`.
- **Reachable** — the blade must already be owned (buy/lease); the loader must
  be delivered and serviceable; no tier gate on configure.
- **Executed** — `checkMachineConfigure` normalizes `operation` into
  `effectiveSubTask` when it is `grade|dig|lift|carry`; on success the handler
  stamps `attachmentId` on the machine and `machine.configure.attachmentId`.
  `preWorkQuote` reports burn/repair at the new configuration.
- **Effective** — subsequent activation sees the stamped attachment
  (`machineCapabilityVerdict` uses `binding.attachmentId ?? order.configuredAttachmentId ?? machine.attachmentId ?? machine.configure.attachmentId`).
- **Observable** — the `configure_machine` result returns `attachmentId`, `switchHours`,
  `switchKm`, `attachChanged`, `plannedOnly`/`affectedOrderId`, `preWorkQuote`;
  `get_machinery_status` exposes `attachmentId` and `configure`.
- **Settled and durable** — no cash posts for a plain bind; the switch trip
  adds paid operator hours (through `updateWorkerDay`) and order distance, both
  persisted. `configure` survives ticks.
- **Repeatable** — a second bind with the same attachment yields
  `attachChanged: false`, `switchHours: 0`, `switchKm: 0`.

## Notes

- BLF-02 history: the prior report said "configure-before-bind refused". Current
  source now deliberately allows a single-capability attachment to be
  configured before a work order (see the tool description), but two committed
  tests still assert the old refusal
  (`tests/unit/asset-fixes-machinery.test.ts` SLB-004 and
  `tests/unit/final-equip-skidloader.test.ts` "configure_machine requires an
  operation"). That contradiction is recorded as BLF-06 and is a
  `committed-artifact` conflict, not verified by running tests.
- No runtime probe was performed.
