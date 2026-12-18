# Gate 3 — Progressive and bounded

**Gate verdict: Partial.** Progression exists with explicit clamps on the hay/forage loops and on stand age, but the stand-age floor is unreachable and the zoned stand has no progression because it is removed at the first harvest.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `manage_forage` (`mow/rake/bale`, `test`, `budget`, `status`); `harvest_field`; Night passes |
| Registration/availability predicate | M/A/E phase, no prerequisite domain |
| Handler | `forageToolEntries` → `applyForageWorkOrderCompletion`; harvest completion hooks |
| Engine mutation | Windrow curing/rain (`cureWindrowDay`), lot spoilage/combustion (`advanceForageNight`), storage ageing (`advanceStoredCropQuality`), stand GDD/quality (`advanceCropStandTick`) |
| Scheduler/Night caller | `advanceForageNight` (`labor-system.ts:536`); `advanceStoredCropQuality` at Night (`agronomy.ts:2194-2201`); market system co-storage stamps |
| Persisted state | `ForageFieldRecord.{moisturePct,qualityPct,rainHits,status}`, `ForageLotRecord.{quantityKg,qualityPct,combustionRiskPct,unsaleable}`, `InventoryLotState.{grade,storageQuality.storageLossPct}` |
| Observation/alert | `forageAlerts`: ready-to-bale, rain-hit windrow, combustion risk per lot, feed-budget shortfall (`forage.ts:1682-1736`) |
| Recovery action | Bale at the right moisture; sell/dry; test; terminate |
| Buyer/disposal gate | see gate 8 |
| Ledger/NAV settlement | combustion loss posts `losses`/`inventory`; spoilage is cash-neutral quantity/value loss |
| Exact source symbols | `src/farmbench/engine/forage.ts#cureWindrowDay`, `#advanceForageNight`, `#FORAGE_COMBUSTION_MAX_LOSS_SHARE`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#alfalfaStandAgeFactor`; `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |
| Evidence class | source-verified |

## Bounds and clamps

| Quantity | Bound | Source |
|---|---|---|
| Windrow quality floor | 35 | `cureWindrowDay` (`forage.ts:583-588`) |
| Windrow moisture | 12–90% | `cureWindrowDay` (`forage.ts:579-581`) |
| Lot quality floor | 30 | `advanceForageNight` (`forage.ts:892-897`) |
| One-night combustion loss | ≤ 20% of lot (`0.02 + risk/400` capped at 0.2) | `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (`forage.ts:147`, `839-843`) |
| Combustion risk | 0 at ≤18% moisture, rising linearly to 100 at 22% | `baleForage` (`forage.ts:1120-1131`) |
| Storage spoilage | monthly band by storage (barn 0.5%, field 4%, bag 1.5%, bunker …), ×1.6 above 22% moisture, capped 0.95 | `FORAGE_STORAGE`, `advanceStoredCropQuality` (`crop-quality.ts:1376-1408`) |
| Stand-age factor | `clamp(1-(age-1)×0.08, 0.65, 1)` | `alfalfaForageQuality`/`alfalfaStandAgeFactor` (`crop-quality.ts:595-598`) |
| Forage feed factor | `clamp((0.55+q×0.45)×ageFactor − delay×0.02, 0.4, 1.05)` | `forageMaturityFeedFactor` (`crop-quality.ts:1982-1999`) |

## Progression results

| Scenario | Progression | Verdict |
|---|---|---|
| Repeated rain on a windrow | Each rain day +9 moisture, −6 quality (floor 35), `rainHits` increments; bale price takes `foragePriceFactor` 0.85 rain haircut plus delay decay to 0.75 | Bounded and progressive |
| Wet bale stored | Nightly combustion draw on isolated `forage.combustion` stream plus storage spoilage; one hit burns ≤20% | Bounded and progressive |
| Stand age over seasons (whole-field) | Age factor 1.00 → 0.92 → 0.84 → 0.76; at day 365 night of year 4 the stand is deleted (`advanceFieldCrop`), so 0.65 is never reached | **Floor unreachable** |
| Stand age over seasons (zoned) | No stand-age term reaches `advanceZoneTick`; the stand is gone after cut 1 regardless | **Not progressive** |
| Delayed cut | Delay penalty 0.8%/day after day 3 in `alfalfaForageQuality`; feed factor −2%/day, floor 0.4 | Progressive |

## Notes

- `alfalfaForageQuality`'s stand-age term is reached only through `harvestQualityOverlay` at cut time; the stand is removed at age 4 so the worst reachable factor is 0.76.
- `lat.md/crop-operations.md` states "Alfalfa stands lose 12% per year past age one down to 0.65"; the source is 8% per year (`crop-quality.ts:597`). This is committed-artifact documentation drift against source-verified code (finding M3).
