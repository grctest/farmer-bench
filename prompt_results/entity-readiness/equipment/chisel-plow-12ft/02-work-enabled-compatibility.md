# Stage 2 — Work enabled and compatibility

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| `till` operation exists once | `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:71`); one entry | no shadow registration; the plow's `capabilities: ["till"]` is the matching machine capability | source-verified |
| `start_work_order` schema | `tools/registry/scheduler.ts:347-400` | `depthCm` 0.1–20, `passes` 1–3, attachment aliases, optional; `createOperationWorkOrder` (`tools/registry-work-orders.ts:833`) | source-verified |
| 150 hp floor | `checkMachineConfigure` (`engine/machinery.ts:894`) | `IMPLEMENT_INCOMPATIBLE` with reason `implement needs 150 hp but the power unit offers 75 hp` | source-verified |
| Capability + mount gate | `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts`) | mounted `till` requires a tractor-mount attachment with `till`; unbound tractor is refused | source-verified |
| Attachment exposed | `configure_machine` (`machinery-configure.ts`) via `machineryToolEntries`, `lay_up_machine` via `machineryToolEntries` | `configureMachineToolEntry` is in the main machinery list at `registry/machinery.ts:1798` | source-verified |
| Attach/switch time | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8`; `checkMachineConfigure` returns `switchHours`/`switchKm`; `activateOperationWorkOrder` stamps `switchHoursPending` | 0.5 h and 4 km travel are charged to the bound order | source-verified |
| No-till refusal | `planTillEffect` / `createOperationWorkOrder` (`tools/registry-work-orders.ts`) + `tillagePolicyFor` | `TILLAGE_SYSTEM_CONFLICT` (`no_till` field cannot take `till`), enabling tool `set_tillage_system` | source-verified |
| Underpowered rejection path | `activate_work_order` → `checkMachineConfigure` | specific code + data, state unchanged | committed-artifact (`equipment-chisel-plow-12ft.test.ts`) |
| Capacity binding | `planOperationCapacity` (`tools/registry-work-orders.ts:584`) | uses published 3.7 m width and `PUBLISHED_WORK_SPEED_KMH = 6` (since catalog speed is null) | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order` (domain `scheduler`, phase `M/A/E`, registry
   order 10) and `activate_work_order` (order 12) are provider-visible. There is
   no separate `till` tool and no duplicate registration. `configure_machine`
   is exposed by `machineryToolEntries`.
2. **Reachable** — with the opening tractor `row_crop_tractor_150` (150 hp) and
   the chisel both in the fleet, an agent can `configure_machine` the plow onto
   the tractor, create a `till` order on the 40-acre field and activate it with
   a free operator (`W-owner` or an employed worker). A underpowered tractor
   (e.g. 75 hp) is rejected at `checkMachineConfigure` before any work starts.
   A no-till field is rejected at order creation; switching the field's tillage
   system via `set_tillage_system` is the disclosed recovery.
3. **Executed** — `createOperationWorkOrder` validates the field, the tillage
   system, the work window, and (when supplied) the depth/passes effect; it
   resolves the configured implement into `configuredAttachmentId`.
   `activateOperationWorkOrder` binds the tractor and operator, runs
   `checkMachineConfigure`, then stamps `switchHoursPending` (0.5 h) and
   `switchKmPending` (4 km) on the order. `machineCapabilityVerdict` runs every
   tick and re-checks the attachment, hp floor, condition, delivery, out-of-service
   and service state.
4. **Effective** — the bound plow's condition and the tractor's condition both
   scale progress via `machineWorkRateFactor`, and the plow's condition drives
   the soil condition factor in `applyFieldOperationCompletion`. The 3.7 m width
   drives the capacity plan. Fuel burn is charged to the 150 hp tractor, not to
   the plow (the plow has no tank).
5. **Observable** — `get_machinery_status` publishes `powerRequirementHp` 150,
   `workingWidthM` 3.7 and the machine list; `buildObservation` exposes field
   `tillageSystem`, `trafficable`, `trafficabilityReason` and alerts, so the
   no-till refusal is predictable before committing.
6. **Recoverable** — the underpowered rejection is `IMPLEMENT_INCOMPATIBLE`
   with the exact hp numbers and is non-destructive; the no-till rejection is
   `TILLAGE_SYSTEM_CONFLICT` with `enablingTool: set_tillage_system`; a missing
   operator or busy machine keeps the order `proposed`/`queued` and is picked up
   by the scheduler rather than silently failing.
7. **Durable** — the binding (`configuredAttachmentId`, tractor `attachmentId`)
   is persisted in state and checked by `assertStateInvariants` (unknown machine
   references and machine install seams are rejected).

## Notes and gaps

- `machineryToolEntries` does not export a separate `attach_implement` tool;
  attachment is folded into `configure_machine`, which is the single provider
  path for the pairing. That is intentional and documented in the tool
  description; no shadow registration was found.
- The chisel has `working_speed_kph: null`, so the engine falls back to the
  generic 6 kph constant instead of a catalog-specific figure (finding
  **CH12-007**).
