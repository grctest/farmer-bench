# Stage 04 — Weather, Celsius GDD and the flowering gate (`cut_flowers`)

## Stage question
Is GDD Celsius (Fahrenheit ×1.8, never ±32), does the per-cut target drive `stageForGdd`/`stageForStandGdd`, does `predictedFloweringDayFor` publish a usable date, and does reaching `flowering` actually unlock a cut (not cut at any stage)?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | weather + field status tools |
| Reachable | Pass | source-verified | daily weather seeded |
| Executed | Pass | source-verified | `gddForDay` in Night tick |
| Effective | Pass | source-verified | `flowerStandHarvestReady` requires `stage==='flowering'` |
| Observable & recoverable | Pass | source-verified | `predictedFloweringDay`, `gddToNextCut`, `floweringHotDays` |
| Settled & durable | Pass | source-verified | gdd accrued persists on stand |
| Repeatable & economical | Partial | source-verified | per-cut reset works; economics stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Celsius GDD formula | `src/farmbench/engine/phenology.ts:439-462` (`gddForDay`) | source-verified | true |
| Fahrenheit→Celsius degree-days use ×1.8 no offset | `src/farmbench/core/units.ts:168-176` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8`) | source-verified | true |
| Flower stand holds at `flowering` once half the target | `src/farmbench/engine/phenology.ts:588-607` (`stageForStandGdd`), `:678-694` | source-verified | true |
| Cut gate requires `flowering` + window + cuts owed | `src/farmbench/engine/flower-contract.ts:130-142` (`flowerHarvestReady`), `phenology.ts:335-345` (`flowerStandHarvestReady`) | source-verified | true |
| Booking enforces the gate | `src/farmbench/tools/registry-work-order-harvest.ts:283-304` | source-verified | true |
| Flowering-heat rule | `src/farmbench/engine/timing-curves.ts:682-688` (cut_flowers 30 C) defined, but `floweringHotDays` is never passed by the only `evaluateFlowerQuality` caller (`crop-quality.ts:872-884`), so `flower-quality.ts:55-66` heat loss is always 0 | source-verified | dead input (NEW-01) |
| Predicted flowering day | `phenology.ts:23-52` (`predictedFloweringDayFor`) | source-verified | true |
| Water stress Ky at flowering | `src/farmbench/engine/yield.ts:215-216,285-289` | source-verified | true |
| Rain/open-bloom damage reaches grade | `crop-completion.ts:1440-1443` passes `rainDamagePct:0`; flower branch `crop-quality.ts:875-884` never reads rain | source-verified | gap (Medium, CF-RAIN-01) |

## End-to-end trace
Night tick → `dailyWeather(seed, day)` → `gddForDay(base=5, upper=30, tMin, tMax)` → `advanceCropStandTick` → `stageForStandGdd` (flower branch pins `flowering` at ≥0.5×target) → `predictedFloweringDayFor` persisted → `get_field_status` publishes. Booking: `harvest_field` → `flowerStandHarvestReady` → `flowerHarvestReady(stage, cuts, expected, day, windows)`. Completion re-checks the same gate (`crop-completion.ts:1390-1400`).

## Source-verified specifics
- A stand cannot be cut at an arbitrary stage: the gate is `stage === 'flowering'`.
- Per-cut GDD is realised by resetting `gddAccrued=0` after each non-final cut (`crop-completion.ts:1577-1589`), so the next cut needs another half-target.
- The prompt's Fahrenheit ±32 warning is satisfied by the shared unit helper (×1.8).

## Gaps
- Rain/wet-bloom damage is not modelled in the flower grade (CF-RAIN-01).
- `predictedFloweringDay` is flagged `advisory: true` (fixed mean GDD/day), not a weather-driven forecast (observation, not defect).
