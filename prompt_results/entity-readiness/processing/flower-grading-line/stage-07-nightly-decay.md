# Stage 7 - Nightly decay and shelf life

Stored flower quality decays nightly from persisted holding conditions, and graded lots are aged by the postharvest Night pass. Decay reaches price through the discounted grade.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Night storage decay | `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts:1218,1275-1300` | Pass |
| Flower decay | grade/turgor/damage/vase life | `crop-quality.ts:1282-1300` | Pass |
| Graded shelf life | `advancePostharvestNight` | `src/farmbench/engine/postharvest.ts:676-742` | Pass |
| Night caller | `labor-system.ts:501` | Pass |
| Price linkage | `GRADE_DISCOUNTS` | `grade-discounts.ts:61-64` | Pass |

## Trace

- Flower decay recomputes grade, turgor, damage and remaining vase life from the cooler condition and holding conditions (`crop-quality.ts:1282-1300`).
- Graded lots use `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` and a 0.6 haircut (`postharvest.ts:680-741`).
- A downgraded grade prices lower through `GRADE_DISCOUNTS` at settlement.

## Verdict

Fully functional for decay and shelf life.
