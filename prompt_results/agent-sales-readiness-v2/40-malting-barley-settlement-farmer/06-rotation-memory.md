# Stage 6 — Rotation memory: does quality carry forward from prior N and timing decisions?

## What the docs say

- `lat.md/crops.md:104-110`: rotation history and crop-specific quality models turn field
  management into grades and settlement factors; `refinedRotationQualityFactor` reads the
  last four seasons and is clamped 0.72-1.05; malting quality reads the protein band.
- `lat.md/crops.md:58` (Yield and harvest): `soilMemoryYieldFactor` carries legacy
  rotation memory into yield.
- `lat.md/crop-operations.md:23-25`: the N program is spread over thermal time and
  `barleyProteinPctFromNitrogen` links it to quality.

## What the code actually does

Within a season the memory is real:

- Rotation history feeds daily quality: `src/farmbench/engine/agronomy.ts:2038-2046`
  multiplies `refinedRotationQualityFactor(field.fieldHistory, cropId)` into
  `managementQuality`, which folds into `stand.cumulativeQuality`; malting acceptance
  requires `cumulativeQuality ≥ 0.75` (`crop-quality.ts:1970`). Rotation pressure is
  observable as `rotationPathogenPressure` in `get_field_status`
  (`src/farmbench/tools/registry/observability.ts:690-705`).
- Split N passes accumulate on `field.proteinInputs` (`passes`, `nitrogenRateLbAc`,
  `soilNSupplyLbAc`, derived `proteinPct`) in
  `src/farmbench/engine/crop-operations.ts:613-673`, so a later pass sees the whole
  program, and `get_field_status` publishes the persisted protein
  (`observability.ts:743-754`).

Across seasons the memory is broken in both directions:

1. **The N program is never cleared.** `field.proteinInputs` is written only by the
   fertilizer completion. Harvest rebuilds the field by removing `cropStand`
   (`src/farmbench/engine/crop-completion-harvest.ts:453-470`) but leaves
   `proteinInputs`; no rollover or planting path resets it (grep: the only references are
   `crop-operations.ts:618-672`, `crop-completion-harvest.ts:979-990`,
   `observability.ts:745-752` and the invariant reader
   `src/farmbench/engine/state/invariants-foundation.ts:108-120`). Next year's barley crop
   therefore inherits last year's N passes: if the agent applies no N, the old protein
   spec still grades the crop; if it applies more, the passes sum across years.
2. **Stored germination never decays for malting/feed lots.**
   `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` early-returns for
   `lot.grade === 'malting' || lot.grade === 'feed'` (lines 1519-1543) before the
   `storedGermination` / `decayedGerminationPct` block (lines 1557-1627), so
   `lot.germinationPct` stays at its harvest value while the comment claims it decays in
   storage. The lot still ages by days (`grainGradeAfterStorageDays`, malting → feed at
   180 effective days, 120 for storage-sensitive barley, lines 2838-2863), but the
   germination number read by refusal/settlement is stale.
3. **The settlement claim reads a different germination than the refusal.**
   `markets-specialty.ts:1455-1469` passes `report.germinationPct` (harvest value) to the
   claim, while `lotQualityPricingInputs` (`market-sale-paths.ts:185-232`) passes
   `lot.germinationPct` into the refusal; `holdingDays` is never supplied by any caller,
   so the refusal's holding-decay term is always zero.

## What works / what is broken / fix

- Works: rotation pressure is observable and reaches the malting quality threshold;
  in-season split-N memory is persisted and displayed.
- Broken: cross-season N memory leaks forever, and stored germination quality does not
  decay for exactly the lots that need it.
- Fix: clear `proteinInputs` in the post-harvest field rebuild (and assert it in the
  invariant); move the malting/feed germination decay before the early return; read one
  germination value (persisted lot value) in both claim and refusal and pass
  `holdingDays`.
