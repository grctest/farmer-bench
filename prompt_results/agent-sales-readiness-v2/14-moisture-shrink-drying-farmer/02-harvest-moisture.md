# Stage 2 — Harvest moisture

**Question:** trace `drydownMoisture` from field conditions into the lot and check whether the agent can observe it.

## What the source shows

- **The field model that actually stamps the lot is `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`** (L602–691), called by `src/farmbench/engine/crop-completion-harvest.ts` L755 and `src/farmbench/engine/crop-zone-commit.ts` L336. It reads the stand's own GDD history for maturity, generates the post-maturity weather days from the run seed, resolves humidity, and prices drydown through `src/farmbench/engine/harvest-moisture.ts#calibratedFieldDrydownRate` and `#estimateCalibratedHarvestMoisturePct`. It is weather-driven, not a flat rate.
- The settled moisture is written onto the lot at `crop-completion-harvest.ts` L1441 (`moisturePct: settledHarvestMoisturePct`) and drives `harvestGradeForCrop` (`crop-quality.ts` L2738), harvest loss (`moistureCoupledHarvestLossPct`), shatter, and the `high moisture` grade.
- **`src/farmbench/engine/harvest.ts#drydownMoisture` (L248–269) is a different helper**: a flat 0.5%/day subtraction floored at 8%. Its only caller is `harvest.ts#moistureSettlementPreview` (L1033), which is called by `observe-views.ts` L1311 and `tools/registry/logistics.ts` L1918. It never touches a lot.
- The observation surfaces the settled moisture through `src/farmbench/engine/observe-views.ts#harvestExplainView` (`qualitySplit`), which calls the same `estimateHarvestMoisture` as harvest completion (lat.md `crops#Harvest grading and settlement`).

## Fixed-seed probe

Not separately probed; the chain is fully source-verified. The seed-1 `grade_moisture_settlement` committed scenario starts from a lot at 16% moisture, and `settle_elevator` priced the moisture (shrink + drying) as described in stages 5–6.

## Verdict

**Works for the calibrated model; the named helper is a decoy.** An agent can observe harvest moisture (field explain block, lot `moisturePct`, saleable-lot slice). `drydownMoisture` does not carry field conditions into the lot; it is a flat-rate preview that, at its only call sites, is invoked with zero days and returns the input unchanged. The documentation at `lat.md/crops.md` ("harvest grade and moisture come from `harvestGrade` and `drydownMoisture`") overstates it.

## Gap and fix

- Rename `drydownMoisture` to `flatRateDrydownMoisture` (or delete it), and have `moistureSettlementPreview` accept a stand/field and call `estimateHarvestMoisture` when it wants a real projection. At minimum stop publishing `projectedMoisturePct` when `drydownDays` is 0, since it is then just a copy.

## Evidence

Source-verified: `engine/crop-completion.ts#estimateHarvestMoisture`, `engine/crop-completion-harvest.ts` (L755, L1441), `engine/crop-zone-commit.ts` (L336), `engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `engine/harvest.ts#drydownMoisture`, `#moistureSettlementPreview`, `engine/observe-views.ts#harvestExplainView`.
Committed-artifact: `lat.md/crops.md` "Harvest grading and settlement".
