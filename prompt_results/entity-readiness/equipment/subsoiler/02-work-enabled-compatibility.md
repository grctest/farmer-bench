# Stage 2: Work enabled and compatibility

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `till` is a live work-order operation; `configure_machine`, `start_work_order`, `activate_work_order` registered once |
| Reachable | PASS | 150 hp tractor bindable; operator and field required; domain/phase gates admit |
| Executed | PASS | power gate in `checkMachineConfigure` at both configure and activation; `IMPLEMENT_INCOMPATIBLE` refusal |
| Effective | PASS | attachment stamped on order and machine; 0.5 h switch charged |
| Observable and recoverable | PASS | `get_machinery_status` discloses attachment, delivered/grounded/phase; `configure_machine` is the enabling tool |
| Settled and durable | PASS | switch hours/distance stamped on the bound order; persisted across tick |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`checkMachineConfigure` (`engine/machinery.ts:849`) enforces the catalog horsepower floor: when `nextAttachmentId` is set and `powerHp < requiredPowerHp`, it returns `IMPLEMENT_INCOMPATIBLE` with the specific reason "implement needs 150 hp but the power unit offers N hp". A 75 hp tractor therefore cannot bind the subsoiler (a 150/300 hp tractor can). Capability mismatch (`till` not in `implementCapabilities`) is refused the same way. The same check runs at `configure_machine` (`tools/registry/machinery-configure.ts#configureMachineToolEntry`) and again at `activate_work_order` (`tools/registry-work-order-activation.ts:1462`), so a caller cannot bypass the floor by skipping the standalone configure step.

`start_work_order` refuses a `till`/`roll` order with no attachment when a tractor implement exists (`registry-work-order-activation.ts:1272`, `IMPLEMENT_INCOMPATIBLE` + `enablingTool: 'configure_machine'`). Activation stamps `configuredAttachmentId` / `powerUnitId` and the machine's `attachmentId` (lines 1084–1155), and charges `ATTACH_SWITCH_HOURS = 0.5` plus `check.switchKm` (8 kph default `SWITCH_TRAVEL_KMH`, here resolved from the catalog `working_speed_kph = 5`) onto the newly activated order's `totalDistanceKm` / `remainingDistanceKm` / `switchHoursPending`. Scheduler debits the pending switch hours before productive work (`engine/scheduler/index.ts:1092–1102`).

`resolveFleetBinding` refuses an unattached/unknown, out-of-service, grounded, laid-up, lease-expired, undelivered or service-overdue machine before binding. `machineryToolEntries` exposes exactly one acquisition and attachment path; `configureToolEntries` is a barrel alias to the same object (not a shadow registration). The 3 m implement cannot work unattached, and `TILLAGE_SYSTEM_CONFLICT` from `registry-work-orders.ts:967` refuses a no-till field (stage 9/11).

## Entity-specific checks

- Subsoiler `crop_scope` is empty — it is a soil implement, not crop-scoped; header crop-scope checks do not apply.
- `assertOperationCoverage` confirms at least one machine chain for `till`; no second shadow `till` tool entry exists (registry name uniqueness asserted in `tools/registry.ts:908`).

## Findings

- No stage-specific finding. See [SUB-DRAFT-CAPACITY](../findings-and-fixes.md) for the separate work-order capacity gap (stage 5).

Back to the [pack index](../README.md).
