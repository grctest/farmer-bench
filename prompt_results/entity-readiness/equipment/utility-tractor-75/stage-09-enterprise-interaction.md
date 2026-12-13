# Stage 9 - Interaction with the enterprise it serves

Verdict: **Fully functional for work binding**; the brief's storage-capacity claim is a documentation drift (UT-06).

## Claim under test

The tractor powers T1 implements and provides `transport_machine` to the storage/handling chain;
`storageCapacityAvailable` and work-order binding see the tractor as real capacity;
`hire_contractor` is a genuine fallback when it is out of service; a tractor-dependent job fails
safe rather than completing for free when the machine is grounded.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Tractor is bound as the power unit | `src/farmbench/tools/registry-work-order-activation.ts` 1482+ resolves the bound power unit and attachment; `src/farmbench/engine/machinery-system.ts#workingMachineId` | source-verified |
| `transport_machine` operation | `src/farmbench/engine/scheduler/index.ts` 259, 296, 385, 517; `machine-capability.ts` 771, 1013-1058 | source-verified |
| Storage capacity is not tractor capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780) is `capacity - used` for stored lots; it does not read machinery | source-verified |
| Contractor fallback | `hire_contractor` tool entry (`src/farmbench/tools/registry/machinery.ts`, exported via `registry.ts` 129-133) and `src/farmbench/engine/custom-job-market.ts` | source-verified |
| Grounded job fails safe | activation refuses a grounded/undelivered unit; Night pauses bound orders (`machinery-system.ts` 550-570) rather than completing them | source-verified |
| No free completion | completion is keyed by the order and requires progress hours (`lastProgressHours`); a paused order has none | source-verified |

## Finding UT-06 (Low)

The brief asks whether `storageCapacityAvailable` sees the tractor as capacity. It does not: that
helper is about stored-lot volume, and the tractor's real capacity contribution is work-order
power-unit binding (and `transport_machine`). No code defect - the brief's mental model is off.
Fix: correct the brief; no source change.

## Notes

A grounded tractor is observably refused with `MACHINE_GROUNDED` / a paused order and an
actionable repair tool, and the contractor market remains a priced substitute.
