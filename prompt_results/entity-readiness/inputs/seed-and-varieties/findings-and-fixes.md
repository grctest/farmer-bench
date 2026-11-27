# Findings and fixes — `seed-* / variety ids`

## F-01 — Prompt SKU count stale (Low)
`seed.json` contains 17 SKUs, not 15.
- **Fix.** Update the design docs / prompt to 17 and note the two flower SKUs.
- **Positive regression.** Catalog lint reports 17 seed products.
- **Negative regression.** No SKU silently dropped from the count assertion.

## F-02 — Population does not reach the persisted stand (High)
`seedPopulationForCrop` is called only at crop-completion.ts:943 for canola; `phenology.ts#createCropStand` has no population argument. The published population is a catalog claim, not stand state.
- **Fix.** Thread `seedPopulationForCrop(crop).plantedSeedsPerAcre` (or final stand) into `CropStandInput` at crop-completion.ts:1012 and crop-zones.ts:497, and use it in emergence/yield.
- **Positive regression.** Two rates on the same crop produce different persisted stand populations and yields.
- **Negative regression.** A rate outside the published band is rejected or discounted observably.

## F-03 — `realism/seed_skus.json` is a stub (Medium)
The file contains one boolean rule, no SKU rows.
- **Fix.** Populate with the 17 SKUs and validated populations, or delete the file if it is not a live authority.
- **Positive regression.** Loader rejects a catalog SKU absent from the realism table.
- **Negative regression.** No silent fallback to a default population.

## F-04 — Variety coverage incomplete (Medium)
9 catalog + 13 engine variety rows do not cover all 17 crops (notably the two flower crops and potato in the engine path).
- **Fix.** Add one catalog variety per CROP_IDS entry or publish the uncovered set in `provenanceGaps`.
- **Positive regression.** `rankVarietiesCanonical` returns at least one row for every crop.
- **Negative regression.** Uncovered crops disclose the gap instead of an empty list.

## Non-findings
Ordering, integer quantity, supplier lead, deposit, delivery, inventory lot, crop-identity gate and consumption dedupe are all source-live and at-most-once.
