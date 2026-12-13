# Stage 9 - Interaction with the enterprise it serves

Verdict: **Fully functional for work binding**; one brief drift (RT1-06).

## Claim under test

The tractor powers T2 row-crop implements and provides `transport_machine` to grain handling;
storage capacity and work-order binding see it as capacity; `hire_contractor` is a genuine
fallback; a tractor-dependent job fails safe when grounded.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Bound as the power unit | `src/farmbench/tools/registry-work-order-activation.ts` 1482+; `src/farmbench/engine/machinery-system.ts#workingMachineId` | source-verified |
| `transport_machine` operation | `src/farmbench/engine/scheduler/index.ts` 259, 296, 385, 517; `machine-capability.ts` 771, 1013-1058 | source-verified |
| Storage capacity is not tractor capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780) reads stored lots, not machinery | source-verified |
| Contractor fallback | `hire_contractor` entry (`src/farmbench/tools/registry/machinery.ts`, re-exported at `registry.ts` 129-133); `src/farmbench/engine/custom-job-market.ts` | source-verified |
| Grounded job fails safe | Night pauses bound orders (`machinery-system.ts` 550-570); no progress hours -> no completion | source-verified |

## Finding RT1-06 (Low)

The brief treats `storageCapacityAvailable` as if it saw tractor capacity. It is a stored-volume
helper; the tractor's real capacity contribution is work-order binding and `transport_machine`.
No source defect. Fix: correct the brief.

## Notes

A grounded or undelivered tractor is refused at activation and its bound order pauses with a
named recovery tool; the contractor market remains a priced substitute.
