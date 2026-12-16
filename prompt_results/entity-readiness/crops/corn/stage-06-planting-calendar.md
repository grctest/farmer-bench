# Stage 6 - Planting calendar: right, too early, too late

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | planting work-order tool |
| Reachable | pass | window and soil-temperature gate published before booking |
| Executed | pass | replant rebinds seed, labour and machine as a new order |
| Effective | pass | early/late slopes and void factor change stand fitness |
| Observable | pass | planting-window deadlines name `plant_field` |
| Settled | pass | fitness persists on the stand |
| Repeatable | pass | prevented-planting paths share the calendar |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Corn optimum day 121, 0.004 early / 0.009 late | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | source-verified |
| 10 C soil gate | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` | source-verified |
| Post-deadline void factor 0.7 | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | source-verified |
| Deadline alert | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` | source-verified |
| Late/void stand fitness | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
