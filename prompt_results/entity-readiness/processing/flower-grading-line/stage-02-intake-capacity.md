# Stage 2 - Intake and capacity

`processHarvestLot` on `flower_grading` accepts only flower bunch lots, records the source lot, and refuses over-capacity with a specific code. A caller cannot forge grade or quantity.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Wrong crop | `NON_ORNAMENTAL_LOT` | `src/farmbench/engine/postharvest.ts:483-485` | Pass |
| Capacity | daily kg per line | `postharvest.ts:490-526` | Pass |
| Source record | `sourceLotId` | `postharvest.ts:594` | Pass |
| Caller forge | grade from lot state | `postharvest.ts:583-585` | Pass |
| Integer bunches | `kgToLotUnit` | `postharvest.ts:503-518` | Pass |

## Trace

- Only `isFlowerLot(lot) && lot.unit === FLOWER_SALE_UNIT` is accepted on `flower_grading` (`postharvest.ts:482-485`).
- Capacity is 300 kg/day for the flower grading bench; consumed units are derived from remaining kg (`postharvest.ts:499-518`).
- The graded lot keeps `sourceLotId` and `storageQuality` (`postharvest.ts:586-594`).

## Verdict

Fully functional for intake and capacity.
