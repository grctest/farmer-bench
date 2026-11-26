# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

This stage covers `transport_machine`, T3 implement pairing, the T3 power ceiling, attach/header switch mechanics, and whether a binding produces a persisted outcome rather than a notice. Verdict: **partially functional** — configure-time power checks are source-live, but auto-dispatch skips them (F05) and switch time is cosmetic (F04).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| `transport_machine` exposed and a work-order operation | catalog capability; `WORK_ORDER_OPERATIONS` includes it | `catalog/equipment.ts:27`; `engine/scheduler/work-orders.ts:16-39` | source-verified | Exposed | Pass |
| T3 implements require ≤300 hp and are powered | catalog requires-power rows + orphan detection | `catalog/equipment.ts:223-242`; `catalog/data/equipment.json` (T3 rows) | source-verified | Reachable | Pass |
| Power ceiling enforced on explicit configure | `checkMachineConfigure` rejects below required hp/capability | `engine/machinery.ts:463-524`; `tools/registry/machinery-configure.ts:143-160` | source-verified | Effective | Pass |
| Auto-dispatch enforces the same ceiling | verdict checks condition/delivery/caps/header only | `engine/scheduler/machine-capability.ts:68-219`; `engine/scheduler/index.ts:698-710` | source-verified | Effective | **Fail — F05** |
| Attach 0.5 h / header 1 h at 8 kph | constants and `switchKm` computed; only km persisted | `engine/machinery.ts:431-436,514-523`; `machinery-configure.ts:366-390` | source-verified | Executed | **Fail — F04** |
| Header crop-scope check live at configure and activation | `headerCoversCrop` gates both paths | `engine/machinery.ts:527-532`; `machinery-configure.ts:120-138`; `registry-work-order-activation.ts:834-849` | source-verified | Executed | Pass |
| Chosen implement recorded, not caller label | handler stamps `attachmentId`/`configure.attachmentId` from catalog-resolved id | `machinery-configure.ts:59-88,315-334`; `registry-work-order-activation.ts:657-681` | source-verified | Effective | Pass |
| T1/T2 implement accepted without warning | power check passes (300 ≥ required) with no mismatch notice | `engine/machinery.ts:483-497` | source-verified | Observable | **Fail — F05** (no warning) |

## Full trace

**Public tool/action and exact schema.** `configure_machine` (machinery/configure, `M/A/E`) with closed keys `machineId`, `attachmentId`/`attachment_id`, `headerId`/`header_id`, `cropId`/`crop_id`, `operation`, `options`/`optionIds`/`option_ids`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `seedPlateId` (`src/farmbench/tools/registry/machinery-configure.ts:19-27`; `input-schema-fallbacks.json#configure_machine`). Activation uses `activate_work_order` with `machineId`, `attachmentId`, `headerId` (`src/farmbench/tools/registry-work-order-activation.ts:91-149,752-883`). `transport_machine` is an allowed `WORK_ORDER_OPERATIONS` entry and a CDL-gated haul-like operation (`engine/scheduler/index.ts:218,293-313`).

**Registration/availability predicate.** Single `configureMachineToolEntry` at order 47.5 (`registry/machinery.ts:679`), registered once; `activate_work_order` registered once in the scheduler group. No tractor-ownership predicate: a configure call on a not-yet-owned machine returns `UNKNOWN_MACHINE` from state lookup, and activation requires a persisted machine.

**Handler and engine mutation.** `configure_machine` resolves the attachment against the catalog (or a fleet machine's `equipmentId`), checks `headerCoversCrop`, calls `checkMachineConfigure` with the tractor's catalog `power_hp` and the implement's `required_power_hp`, validates factory options by capability, then stamps `machine.attachmentId`, `machine.headerId` and `machine.configure.*` (`machinery-configure.ts:59-88,120-160,171-242,315-336`). Field-edge `switchKm` is added to a bound order's `totalDistanceKm`/`remainingDistanceKm` (`:366-390`); `switchHours` is returned in `data` only (`:414-417`). `activate_work_order` repeats the power/capability check via `resolveMachineBinding` only when an attachment argument is present (`registry-work-order-activation.ts:752-869`).

**Scheduler/Night caller.** Auto-dispatch uses `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-219`), which gates out-of-service, grounding, delivery, catalog-wide capability, spray/harvest bound capability and harvest header crop scope, but not tractor-vs-implement power (F05). `runScheduler` resolves capable machine ids and binds one (`engine/scheduler/index.ts:698-710,740-750`). Progress is `hours × areaRateAcH`; distance is recomputed from total and progress (`engine/scheduler/work-orders.ts:832-861,940-956`), so switch km never delays work (F04).

**Persisted state and invariants.** `MachineState.configure` (`src/farmbench/engine/state/land-state.ts:43-46`) and `WorkOrderState.configuredAttachmentId/configuredHeaderId` persist the pairing. Invariants require bound machine/operator and unique bound ids (`state/invariants.ts:443-466,789-844`); they do not re-check power compatibility.

**Observation/alert.** Rejection codes `IMPLEMENT_INCOMPATIBLE`, `UNKNOWN_IMPLEMENT`, `UNKNOWN_HEADER` are specific and non-destructive (`machinery-configure.ts:76-86,92-137,154-160`). `get_machinery_status` returns `attachmentId`, `headerId`, `calibrationDays` (`registry/machinery.ts:289-290`). A T1/T2 implement on the 300-hp tractor produces no warning — the compatibility check is one-way (F05).

**Ledger/NAV settlement.** Factory options post `equipment` debit / `cash` credit (`machinery-configure.ts:339-359`). Switch time posts no fuel/wear ledger entry because no hours are consumed (F04). No NAV effect from pairing itself.

**Exact source symbols.** `catalog/equipment.ts#EQUIPMENT_OPERATIONS#assertNoOrphanImplements`; `engine/machinery.ts#checkMachineConfigure#ATTACH_SWITCH_HOURS#HEADER_SWITCH_HOURS#SWITCH_TRAVEL_KMH`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `tools/registry-work-order-activation.ts#resolveMachineBinding`; `engine/scheduler/work-orders.ts#advanceWorkOrder`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** Explicit configure enforces the power/crop gates and persists the pairing. Auto-dispatch power gating and the switch-time cost are not implemented as advertised.
