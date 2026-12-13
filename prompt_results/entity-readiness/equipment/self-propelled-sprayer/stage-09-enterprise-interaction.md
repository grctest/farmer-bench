# Stage 9 - Interaction with the enterprise it serves

Verdict: **Fully functional**; one brief drift (SP-06).

## Claim under test

The sprayer is the capacity behind crop protection; calibration failures post to `crop_protection`
and the uncalibrated state publishes a drift notice; `buildObservation` and work-order binding make
that state visible; `hire_contractor` is a genuine fallback; a blocked pass fails safe rather than
applying chemical for free.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Capacity behind crop protection | spray work orders bind the sprayer as the working machine (`src/farmbench/tools/registry-work-order-activation.ts`; `machinery-system.ts#workingMachineId`) | source-verified |
| Calibration waste posts to crop_protection | `machinery-system.ts` 1306-1330 | source-verified |
| Drift notice published | `SPRAYER_UNCALIBRATED` notice (1332-1340); observe view `src/farmbench/engine/observe-views.ts` 3124 (`sprayDriftDecision`) | source-verified |
| Contractor fallback | `hire_contractor` (`src/farmbench/tools/registry/machinery.ts`, re-exported `registry.ts` 129-133); `src/farmbench/engine/custom-job-market.ts` | source-verified |
| Blocked pass fails safe | drift gate returns `PRECONDITION_FAILED` before chemical consumption (`field-work.ts` 391-410); uncertified operator blocks activation (369-397) | source-verified |
| Storage capacity is not sprayer capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (775-780) | source-verified |

## Finding SP-06 (Low)

The brief's `storageCapacityAvailable` expectation does not apply: it is a stored-volume helper,
not a machinery-capacity view. The sprayer's real contribution is work-order binding and
`transport_machine`. No source defect; correct the brief.
