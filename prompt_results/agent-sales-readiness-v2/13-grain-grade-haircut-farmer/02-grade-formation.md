# Stage 2 — Grade formation

**Question:** how is grade written onto a harvested or stored lot, and can the agent read
it back?

## What the design docs say

- `lat.md/crops.md#Yield and harvest#Harvest grading and settlement` (lines 78–82):
  harvest completion turns a mature stand into graded lots; `harvest.ts#harvestGrade`
  checks moisture first and test weight second against the 15.5% / 54 lb floor and the
  58 lb top-grade floor; `harvest.ts#harvestToInventory` is "the single lot-mint choke
  point".
- `lat.md/crops.md#Crop quality and rotation memory` (lines 104–110): stored quality ages
  nightly through `crop-quality.ts#advanceStoredCropQuality`.

## What the code shows

- Harvest completion builds the grade as a worst-wins ladder:
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` lines
  1446–1464: `worstGrade([crackedDowngrade, maltingGrade, combinedGrade, sproutGrade,
  quality.grade, harvestGradeForCrop(...)])`, or `sample` when PHI is violated.
  `harvestGradeForCrop` is `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`,
  delegating to `src/farmbench/engine/harvest.ts#harvestGrade`.
- The lot is minted by `src/farmbench/engine/harvest.ts#harvestToInventory`
  (`grade: input.grade ?? null`, line 901) with `valueCentsPerUnit` from
  `crop-completion-harvest.ts` lines 1465–1469 (base price × `settledValueFactor` −
  dockage). `settledValueFactor` is a product of quality, grading, contract, malting,
  disease, forage, frost, sprout, over-N, pollination, pest and worker-skill factors
  (lines 1367–1379).
- Zoned harvest has a parallel writer in `src/farmbench/engine/crop-zones.ts` lines
  1350–1409 using the same table for `dockRate`.
- Storage aging: `src/farmbench/engine/market-system.ts` line 248 reads
  `grainGradeAfterStorageDays` (via `advanceStoredCropQuality`,
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` line 1264), so a stored
  lot can be downgraded US No. 1 → 2 → 3 → sample over the year (thresholds at
  `crop-quality.ts#grainGradeAfterStorageDays` lines 2838–2864).
- Readback:
  - `src/farmbench/engine/harvest.ts#readGrainLotQuality` exposes `grade`,
    `moisturePct`, `proteinPct`, `testWeightLbPerBu`, `phiViolated`;
  - the sales slice reads it (`observe-views.ts` line 1267);
  - `manage_harvest status` returns persisted `harvestSummaries` including grade
    (`tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`, `crops.md`
    lines 62–70);
  - `get_spot_quote` returns the resolved pricing grade.

## What works

- One persisted grade on the lot is the input to every reader; there is no second
  in-memory grade authority.
- The grade is formed from state-derived quality signals (moisture, test weight,
  sprout/DON/bruise, disease, PHI), not from caller labels.
- The agent can read grade back from observation, `get_spot_quote`, storage status and
  harvest summaries.

## What is broken or missing for an AI agent

- Nothing blocking. The one nuance: the grade ladder at harvest uses `harvestMoisturePct`
  (pre excess-N uplift, `crop-completion-harvest.ts` line 755) while the lot stores
  `settledHarvestMoisturePct` (line 770, uplift included, line 1441). The comment at lines
  768–769 says the uplifted moisture is deliberately priced later by the wet clock and
  moisture dock, so this is intentional double-book avoidance rather than a defect; it is
  worth documenting so an auditor does not read it as a mismatch.

## How to fix

- No change required. Optional documentation note in `lat.md/crops.md` that grade uses
  field moisture while the persisted lot carries the excess-N-uplifted moisture.

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/harvest.ts#harvestGrade`, `#harvestToInventory`, `#readGrainLotQuality`,
`engine/crop-quality.ts#harvestGradeForCrop`, `#advanceStoredCropQuality`,
`#grainGradeAfterStorageDays`, `engine/crop-zones.ts` (zoned lot writer),
`engine/market-system.ts` (storage aging).
Docs: `lat.md/crops.md`.
