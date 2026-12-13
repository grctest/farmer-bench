# Stage 10: Interaction with the crop and enterprise served

Verdict: **Functional**. Cover termination and mulching move real stand, nitrogen, residue and establishment state.

Trace: `terminate_cover`/`mulch` order completes →
`applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1585`)
→ `applyCoverTermination` (`1436-1530`) or mulch branch (`2100-2160`) →
`terminateIntercrop` (`src/farmbench/engine/intercropping.ts:432-480`) when a
companion remains → persisted field soil/residue/history → later planting reads
`MULCH_BONUS_CROPS` (`src/farmbench/engine/crop-completion.ts:936-950`) →
`buildObservation` delta.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Termination moves cover state | `crop-operations.ts:1488` removes `cropStand`; `intercropping.ts:461-474` marks the intercrop terminated | Yes | source-verified |
| Biomass N credit is booked | `crop-operations.ts:1480-1485` via `applyCoverTerminationNitrogen`; intercrop profile credit `intercropping.ts:459-466` | Yes, through the nutrient pool |
| Residue return | `crop-operations.ts:1490-1495` (+ biomass × 0.6) | Yes | source-verified |
| Field history records the cover | `crop-operations.ts:1497-1508` (`withFieldHistoryOncePerCropYear`) | Yes | source-verified |
| Ecological service credit posts once per field-year | `crop-operations.ts:1510-1530` (5,000¢/ac, watermark) | Yes | source-verified |
| Mulch-before-till earns an establishment bonus | `crop-completion.ts:936-950` (`MULCH_BONUS_CROPS`, +2.5%) | Yes | source-verified |
| Observation reports before/after N and residue | field status stand/soil/residue plus notices | Yes | source-verified |
| Immature cover or wrong field is consequential/refused | `INTERCROP_MIN_TERMINATION_AGE_DAYS` 30 (`intercropping.ts:450-452`); cover N scales with biomass fraction (`crop-operations.ts:1460-1485`); no stand → no credit | Yes | source-verified |
| Persists through `runTick` | field records are persisted state | Yes | source-verified |

## Notes

- Mulching before tillage is the established order that earns the bonus; a mulch after till gets no bonus (`mulchBeforeTill` requires the mulch ordinal to precede the till ordinal).
