# Stage 9 - Interaction with the enterprise it serves

Verdict: **Fully functional for work binding**; one brief drift (RT3-06).

## Claim under test

The tractor powers T3 implements and provides `transport_machine`; storage capacity and work-order
binding see it as capacity; `hire_contractor` is a genuine fallback; a tractor-dependent job fails
safe when grounded.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Bound as power unit | `src/farmbench/tools/registry-work-order-activation.ts` 1482+; `machinery-system.ts#workingMachineId` | source-verified |
| `transport_machine` | `src/farmbench/engine/scheduler/index.ts` 259, 296, 385, 517; `machine-capability.ts` 771, 1013-1058 | source-verified |
| Storage capacity is not tractor capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780) | source-verified |
| Contractor fallback | `hire_contractor` (`machinery.ts`; re-exported `registry.ts` 129-133); `custom-job-market.ts` | source-verified |
| Grounded fails safe | `machinery-system.ts` 550-570; no progress hours -> no completion | source-verified |

## Finding RT3-06 (Low)

`storageCapacityAvailable` is a stored-volume helper, not a machinery-capacity view; the tractor's
real contribution is work-order binding and `transport_machine`. No source defect - correct the
brief.
