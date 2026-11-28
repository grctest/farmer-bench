# 03 — Scheduling, energy cost and stage weights

**Docs:** `lat.md/land-water.md#Irrigation timing and hazards`. **Source:** `engine/water-rights.ts` (`irrigationVolumeLitres`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `frostPlantingGate`), `engine/water-operations.ts:322` (`advanceWaterOpsNight`), `tools/registry/water-operations.ts#manage_water_ops`, `engine/variable-irrigation.ts#setVariableIrrigation`, `engine/sensor-irrigation.ts`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Irrigate within volume cap | `irrigationVolumeLitres` + `checkIrrigationFeasibility` enforce | guarded |
| Stage-weighted scheduling | `irrigationStageWeight` present | guarded |
| Energy cost charged | `irrigationEnergyCostCents` derives from state | guarded |
| Frost arm in Evening for Night order | `manage_water_ops` arms; `advanceWaterOpsNight` executes at Night | guarded |
| `set_variable_irrigation` | registered in `variable-irrigation.ts` | guarded |

## Verdict

**HELD.** All cited symbols present in their cited files. No fix recommended.
