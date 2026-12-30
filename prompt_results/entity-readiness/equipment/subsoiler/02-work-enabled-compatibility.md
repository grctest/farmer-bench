# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional** — a `till` work order binds the subsoiler
to a ≥150 hp tractor, requires the attachment, refuses an underpowered
tractor, and charges the 0.5 h attach/switch time.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Work-order schema | `tools/registry/scheduler.ts#start_work_order` (`schemaWithExtraArgs`) | `operation` string (default `till`); `depthCm` 0.1–20, `passes` 1–3, attachment aliases | source-verified |
| Operation whitelist | `tools/registry-work-orders.ts#createOperationWorkOrder` | `WORK_ORDER_OPERATIONS` check before append | source-verified |
| No-till policy | `engine/tillage-policy.ts#tillageSystemForbids` + registry-work-orders `TILLAGE_SYSTEM_CONFLICT` | `no_till`/`strip_till` refuse `till` before an order is appended | source-verified |
| Attachment required | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`mountedOperation`) | a bare tractor cannot claim `till`; `IMPLEMENT_INCOMPATIBLE` names `configure_machine` | source-verified |
| Horsepower floor | `engine/machinery.ts#checkMachineConfigure` + `machineCapabilityVerdict` | returns `IMPLEMENT_INCOMPATIBLE` with `implement needs 150 hp but the power unit offers …` | source-verified |
| Attachment activation | `tools/registry-work-order-activation.ts` | quote `tractorImplement` + `requiredPowerHp` disclosure; `attachmentArg` must resolve an owned unit; `UNKNOWN_MACHINE`/`MACHINE_OUT_OF_SERVICE`/`DUE_SERVICE`/`MACHINE_LAID_UP` gates | source-verified |
| Attach/switch time | `engine/machinery.ts#ATTACH_SWITCH_HOURS` (0.5) + `SWITCH_TRAVEL_KMH` (8) | `checkMachineConfigure` returns `switchHours` 0.5 and `switchKm` 4.0; activation adds `switchHoursPending` + `totalDistanceKm`; `configure_machine` charges the same | source-verified |
| Width authority | `tools/registry-work-orders.ts#planOperationCapacity` | 3 m subsoiler row supplies width 3 m and 5 kph; caller `implementWidthM`/`speedKmh` are ignored and echoed in `ignoredArgs` | source-verified (committed-artifact: SUB-01 test) |
| Shadow registration | `tools/registry.ts#TOOL_BY_NAME` | duplicate tool names throw at construction | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order`, `activate_work_order`, `configure_machine`,
   `buy_machine`, `lease_machine` are all provider-visible (phases M/A/E).
2. **Reachable** — the agent buys/leases the subsoiler, optionally attaches it
   with `configure_machine { attachmentId: 'subsoiler' }`, creates a `till`
   order and activates it; the 150 hp tractor is already owned.
3. **Executed** — activation resolves the attachment, calls
   `checkMachineConfigure` (hp + capability + 0.5 h switch) and
   `machineCapabilityVerdict` on every tick; dispatch pauses an order whose
   machine is unavailable.
4. **Effective** — an underpowered tractor (e.g. `utility_tractor_75`) is
   refused with `IMPLEMENT_INCOMPATIBLE`; the work-order capacity comes from
   the catalog's 3 m width and 5 kph.
5. **Observable** — the rejection data carries `requiredPowerHp` (150) and
   `enablingTool: configure_machine`; `get_work_order_capacity` reports the
   bound plan.
6. **Settled** — the order persists its `configuredAttachmentId` and the
   tractor its `attachmentId`/`configure.attachmentId`; switch hours consume
   the field-hour budget before the first pass.
7. **Repeatable** — re-binding a different implement recomputes the switch
   time; a laid-up or grounded subsoiler pauses the order with the matching
   enabling tool.

## Notes

- `checkMachineConfigure` is called both at `configure_machine` and at
  activation, so a misconfigured pairing cannot be bypassed by skipping the
  configure step.
- A caller-supplied attachment id must resolve to an *owned* unit; the
  subsoiler cannot "work unattached" while the fleet holds any till-capable
  implement.
