# Stage 4 · Grade formation

## Scope

Does `harvestGrade` consume test weight and protein to set the lot grade, and does the grade that reaches the
lot carry the malting designation?

Design references: `lat.md/crops.md#Yield and harvest#Harvest grading and settlement`,
`lat.md/spatial-realism.md#Field zones`, `lat.md/core-primitives.md#Units`.

## Trace

`src/farmbench/engine/harvest.ts#harvestGrade` (harvest.ts:273-295):

```ts
if (moisturePct > maxMoisturePct) return 'high moisture';
if (testWeightLbPerBu < minTestWeight) return 'light test weight';
if (testWeightLbPerBu >= topGradeFloorLbPerBu) return 'US No. 1';
return 'US No. 2';
```

It consumes **moisture and test weight only**; protein is not a parameter.

- Whole-field composition: `crop-completion-harvest.ts:1446-1464` calls
  `crop-quality.ts#harvestGradeForCrop` (crop-quality.ts:2738-2752) inside
  `worstGrade([crackedDowngrade, maltingGrade, combinedGrade, sproutGrade, quality.grade, moistureGrade])`.
  Protein reaches the lot grade only through the separate `maltingGrade` from `maltingBarleyQuality`.
- Zoned composition: `crop-zones.ts#harvestZone` (crop-zones.ts:1350-1383) builds its own ladder
  (`cracked > 8% → sample`, moisture, test weight, `harvestGrade`), then
  `worstGrade([ladderGrade, input.gradeCeiling])`. No malting/protein term exists.
- Test weight source: `crop-quality.ts#grainTestWeightBand` (crop-quality.ts:2754-2805) and
  `crop-completion.ts#harvestTestWeightLbPerBu` (crop-completion.ts:577-585), stored on the lot as
  `testWeight` (`harvest.ts#harvestToInventory`, harvest.ts:854-857).

## What works

- Test weight is a real, stored measurement, and it moves the grade: the same value is written on the lot and
  fed to `harvestGrade`, so the grade cannot be derived from a throwaway proxy.
- The grade is then priced by the canonical table (`grade-discounts.ts#GRADE_DISCOUNTS`): `US No. 2` −2%,
  `high moisture` −12%, `feed` −12%, `sample` −15%, `malting` 0.
- Zoned harvest prices the same moisture/sprout/DON/exposure factors as the whole-field path through shared
  helpers (`settleZonedHarvest`, crop-zone-commit.ts:307-679).

## What is broken or missing

### 4.1 Protein never reaches `harvestGrade` (by design, but the malting term is missing on the shipped path) (high)

`harvestGrade` has no protein input in either path. In the whole-field path that is compensated by
`worstGrade(..., maltingGrade, ...)`. In the zoned path (`harvestZone`) there is no malting term at all, so a
barley zone lot can never be graded `malting` or `feed` from protein — it only gets `US No. 1/2`,
`high moisture`, `light test weight` or `sample`. This is the grade-formation half of the dead protein chain
(stage 5).

### 4.2 Test-weight band is near-saturated and `light test weight` is unreachable on the whole-field path (medium)

For barley the catalog band is `min=max=48 lb/bu` (`src/farmbench/catalog/data/grain-handling.json`).
`grainTestWeightBand` derives `testWeight = base − 2 + quality × 6 = 46 + 6q` and
`minTestWeight = base − 2 = 46`, `topGradeFloor = min(58, 48) = 48`:

- `q ≥ 0.34` → 48+ → `US No. 1`
- `q < 0.34` → 46–48 → `US No. 2` (−2%)
- `light test weight` requires `< 46`, impossible because the derived value is `≥ 46` by construction.

So test weight only toggles a 2% discount at very low cumulative quality; a 12% moisture discount dominates it.
For corn (`56/56`) the same algebra holds. The `light test weight` branch of `harvestGrade` is dead in the
whole-field path (it can only fire in the zoned path when a caller supplies an explicit lower `testWeight`).

### 4.3 Zone harvest does not stamp protein/germination into its harvest report (high)

`harvestZone` writes `harvestReport: { yieldPotentialPerAcre, biologicalYieldPerAcre,
harvestedYieldPerAcre, cumulativeDailyQuality, qualityHistory, rotorLossPct?, crackedGrainPct? }`
(crop-zones.ts:1414-1424). It carries no `proteinPct` or `germinationPct`, which is exactly what the malting
contract reader requires (stage 5). The whole-field report does carry them
(crop-completion-harvest.ts:1492-1499).

### 4.4 Harvest summary rows are never written for zoned harvests (medium)

`harvest-summary.ts#upsertHarvestSummary` is called only from
`crop-completion-harvest.ts:1707` (whole-field grain) and `crop-completion.ts:1663` (flowers). Since zoned
harvest never calls `applyHarvestCompletion`, the `manage_harvest status` readout returns no rows for the
shipped path, and the documented `testWeightLbPerBu` column is never populated.

## Fix

- Fold a malting term into `harvestZone`'s ladder: `worstGrade([ladderGrade, maltingGrade, input.gradeCeiling])`
  with `maltingGrade` from the same N-program/protein source used by the whole-field path.
- `crop-quality.ts#grainTestWeightBand`: derive the minimum from the published band floor rather than
  `base − 2`, or widen the realized span so `light test weight` is reachable; alternatively make the barley
  band quality-dependent instead of a fixed 48/48.
- `crop-zones.ts#harvestZone`: stamp `proteinPct`/`germinationPct` into `harvestReport` from persisted state.
- `crop-zone-commit.ts#settleZonedHarvest`: call `upsertHarvestSummary` per harvested zone lot.

## Evidence

- File/symbol: `harvest.ts#harvestGrade`; `crop-quality.ts#harvestGradeForCrop`, `#grainTestWeightBand`;
  `crop-completion.ts#harvestTestWeightLbPerBu`; `crop-zones.ts#harvestZone`;
  `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest-summary.ts#upsertHarvestSummary`;
  `grade-discounts.ts#GRADE_DISCOUNTS`.
- Probe: `get_quality_schedule {cropId:'barley', cumulativeQuality:0.7}` →
  `testWeight 50.2` with `min 46`, `topGradeFloor 48` (i.e. `US No. 1`).
