# Stage 4 - Precision water (VRI and fertigation)

Bounded per-zone multipliers and paired irrigation/fertilizer orders, including rollback if the fertilizer leg cannot be booked. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `set_variable_irrigation` and `schedule_fertigation` registered once in the crop/animal expansion group (`M/A/E`) | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Pass |
| VRI bounds | 1..`MAX_VRI_ZONES` distinct zones, each a real zone id with a finite factor 0.5..1.5; else `VALIDATION_ERROR` | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (`:136-180`) | source-verified | Pass |
| VRI persistence | Stores `field.variableIrrigation` and clears any stale `vriSettlement` | `variable-irrigation.ts:169-174` | source-verified | Pass |
| VRI settlement | `settleVariableIrrigation` returns per-zone `effectiveMm = appliedMm x factor` and acres | `variable-irrigation.ts#settleVariableIrrigation` (`:100-120`) | source-verified | Pass |
| Caller zone maps | A caller cannot supply a zone soil-water or moisture map; zone soil water is read from persisted zones and only updated by settlement | `water-rights.ts:1900-1925` | source-verified | Pass |
| Water accounting mismatch | Soil receives the acreage-weighted zone `effectiveMm`, while the permit `usedMl` and pumping energy use `appliedMm` over the whole field. Equal zones at 0.5 waste half the paid water; equal zones at 1.5 deliver 1.5x water while charging 1x | `water-rights.ts:1835,1848-1858,1879-1893`; `variable-irrigation.ts:100-120` | source-verified | F27-01 (High) |
| Fertigation pairing | `schedule_fertigation` creates both an irrigation and a fertilizer order through the shared work-order creators; if the fertilizer leg is refused the pair is not committed | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`; `crop-animal-expansion.ts` (`schedule_fertigation`) | source-verified | Pass |
| Inventory/cash | The fertilizer leg requires input inventory/cash; refusal leaves no irrigation order (paired rollback) | `createFertilizerWorkOrder` | source-verified | Pass |
| Sensor uncertainty | Sensor advice is advisory and does not fabricate hidden moisture | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | source-verified | Pass |

## Notes

- F27-01 remains in current source. The mismatch is two-sided: it over-charges when multipliers average below 1 and under-charges (free water) when they average above 1. Exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
