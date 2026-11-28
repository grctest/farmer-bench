# Stage 8 — Winter lay-up and cold start — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: lay-up 8,500¢ | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:1496` |
| source-verified: Night lay-up/odometer all rulesets | `engine/machinery-system.ts:520-529` |
| source-verified: cold start 0.25, exposure ≤8%/night ≤6 | `engine/machinery.ts#coldStartFailureRisk:1307`, `#machineColdExposureLossPct:1331` |

## Trace

`lay_up_machine` posts 8,500¢ once; the Night pass calls `applyMachineLayUp`, `applyMachineOdometer` and `applyMachineColdExposure` unconditionally in `standard`, including spray-system protection. Summer diesel in a freeze yields 0.25 cold-start risk; exposure loss caps at 8% per night and 6 exposures from persisted state. Prior doc drift fixed (F-EQ-02 resolved). Evidence class: **source-verified**; no dispatcher probe.
