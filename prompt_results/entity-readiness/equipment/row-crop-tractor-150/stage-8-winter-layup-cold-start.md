# Stage 8 — Winter lay-up and cold start — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: lay-up 8,500¢ | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:1496` |
| source-verified: Night lay-up/odometer all rulesets | `engine/machinery-system.ts:520-529` |
| source-verified: cold start 0.25, exposure ≤8%/night ≤6 | `engine/machinery.ts#coldStartFailureRisk:1307`, `#machineColdExposureLossPct:1331` |

## Trace

`lay_up_machine` sets `layUpRequested` and posts 8,500¢ once; the Night pass calls `applyMachineLayUp`, `applyMachineOdometer` and `applyMachineColdExposure` unconditionally in `standard`. Summer diesel in a freeze yields `coldStartFailureRisk` 0.25; `machineColdExposureLossPct` caps at 8% per night and 6 exposures a year from persisted grade/freeze/exposure state. The prior doc drift is fixed (F-EQ-02 resolved). Evidence class: **source-verified**; no dispatcher probe.
