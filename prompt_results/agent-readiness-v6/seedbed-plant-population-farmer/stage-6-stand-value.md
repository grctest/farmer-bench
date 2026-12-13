# Stage 6 - Stand value

Goal: trace `growingCropValueCents` and `computeNav` against persisted population, seed quality, establishment and stress; thin-stand value disclosed; a queued or proposed order is not valued as a completed stand.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Growing-crop value | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`: zero for failed/non-annual, yield potential × cumulative quality × GDD progress, net price minus harvest cost, repeat-cut flowers by remaining cuts, unhaircut mark | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav`; growing crop priced in its bucket; the 0.85 growing haircut is owned by scoring (`FORCED_LIQUIDATION_HAIRCUTS`) | source-verified |
| Population in value | stand `populationFactor`, `seedQuality`, establishment factors persist on `CropStand` (`phenology.ts#createCropStand`, `:380-425`) and feed `yieldPotential` at planting | source-verified |
| Stress in value | `cumulativeQuality` from `dailyQualityProduct` (`phenology.ts`) | source-verified |
| Thin-stand disclosure | field status surfaces population/target when present (`observe-views.ts:671-672`, `:3336-3397`); target absent by default (F-SP-02) | source-verified |
| Queued order not valued | a proposed/queued work order creates no stand; only `applyPlantCompletion` writes the stand, and seed is charged on bind | source-verified |
| Zone valuation | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` returns null when no live zone stand, so scoring falls back with no double count | source-verified |

## Trace

Bound plant order -> completion -> `createCropStand` with population/quality terms -> agronomy advances GDD/quality -> `growingCropValueCents` -> NAV. A queued order has no stand and contributes nothing.

## Verdict

Functional (source-verified).
