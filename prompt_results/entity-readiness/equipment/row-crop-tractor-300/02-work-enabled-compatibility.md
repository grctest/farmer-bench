# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`, order 47.5) and catalog `transport_machine` operation registered once. |
| Reachable | PASS | `resolveFleetBinding` requires an owned, serviceable, delivered, non-laid-up, non-lease-expired, non-overdue machine; enabling codes name fixes. |
| Executed | PASS | Handler calls `checkMachineConfigure` and stamps the pairing; verdict shared with scheduler dispatch via `machineCapabilityVerdict`. |
| Effective | PARTIAL | Compatible implements reach persisted crop/haul outcomes; no over-power advisory (RT3-OVERPOWER-NO-WARN). |
| Observable and recoverable | PASS | `IMPLEMENT_INCOMPATIBLE`, `MACHINE_LAID_UP`, `CROP_SCOPE_MISMATCH` with `configure_machine` enabling tool. |
| Settled and durable | PASS | Switch hours charged to bound active order; attachment/header ids persisted; invariants validate installed field/rate. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Public tool / exact schema.** `configure_machine` reads `machineId`, `attachmentId`, `headerId`, `cropId`, `operation`, `subTask`, `actualLoadT`, `misuseOverride`, `options`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `fieldId`.
- **Registration / availability.** Single registry entry; phase `M/A/E`; no state prerequisite.
- **Handler.** `resolveFleetBinding` (`machinery-configure.ts`) validates both attachment and header against owned fleet and catalog; header must be `kind: 'header'`; `headerCoversCrop` checks `crop_scope`; `checkMachineConfigure` receives `powerHp` from the power unit's catalog `power_hp` (300) and `requiredPowerHp` from the implement's catalog row — so under-powered pairings are refused with `IMPLEMENT_INCOMPATIBLE` (`machinery.ts#checkMachineConfigure`, lines 913–927). Switch hours: `ATTACH_SWITCH_HOURS` 0.5 + `HEADER_SWITCH_HOURS` 1, switch distance at `travelSpeedKphFor(...)` catalog speed (30) with `SWITCH_TRAVEL_KMH` 8 fallback (lines 959–974).
- **Engine mutation.** Chosen implement/header ids are stamped on the machine (`machine.attachmentId`, `machine.headerId`, `machine.configure`), not taken from a caller label; switch time is charged to a bound active order.
- **Scheduler/Night caller.** `machineCapabilityVerdict` (`scheduler/machine-capability.ts`) applies the same power gate at activation and dispatch (lines 781–798), refuses a bare tractor for `till/roll/weed` without a mounted implement (lines 565–588), refuses an implement bound with no power unit (lines 590–610), and checks crop scope (lines 801–819). `activateOperationWorkOrder` threads the verdict into `activateWorkOrder`.
- **Persisted state / invariants.** Attachment/header/configure stamps on machine; `state/invariants.ts` validates installed field and application rate (lines 1489–1501), unique bound machines (1441).
- **Observation/alert.** `get_machinery_status` publishes `attachmentId`, `headerId`, `configure`, `installedOptions`, `workingSpeedKph`, `powerRequirementHp`, `cropScope`.
- **Ledger/NAV.** Factory-option price posts to cash; no NAV change from configuration itself.
- **Exact symbols.** `machinery.ts#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#HEADER_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#travelSpeedKphFor`, `#headerCoversCrop`; `machinery-configure.ts#configureMachineToolEntry`, `resolveFleetBinding`; `scheduler/machine-capability.ts#machineCapabilityVerdict`; `catalog/equipment.ts#validateMachine`.

## Entity-specific checks

- `transport_machine` is a live operation (`EQUIPMENT_OPERATIONS`, `WORK_ORDER_OPERATIONS`) handled by the scheduler/scheduler-capacity (`index.ts`, `capacity.ts`), not a decorative capability.
- The 300 hp unit can power the T3 `beet_defoliator_lifter` (200 hp) and `planter_16row` (150 hp); a 75/150 hp tractor is refused for those implements by the catalog-derived gate.
- Header `mount: combine` is a runtime refusal (`checkMachineConfigure`, lines 943–954); `row_crop_tractor_300` is `mount: self_propelled`, `kind: tractor` so it cannot take a combine header.
- A compatible implement drives a persisted crop/haul outcome through the scheduler (e.g., `crop-completion.ts#applyCropWorkOrderCompletion`), not a notice alone.
- A T1/T2 implement is accepted on the 300 hp tractor without an over-power warning — RT3-OVERPOWER-NO-WARN.

## Findings

- `RT3-SPEED-SCOPE` **Low** — 30 kph catalog rating governs switch travel only (Open).
- `RT3-OVERPOWER-NO-WARN` **Low** — lower-tier implement binds without warning (Open).

Back to the [pack index](README.md).
