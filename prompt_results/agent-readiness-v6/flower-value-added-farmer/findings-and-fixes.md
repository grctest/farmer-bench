# Findings and fixes - flower value-added farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: Medium 2, Low 1.

## F97-01 - Medium: flower finished-good prices live in code with no catalog rows (VA-06 reproduces)

- Evidence: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` sets `salePriceCentsPerKg` (bouquet 4,200, wreath 3,600, dried 5,800) and the file header at line 52 states the product catalog has no `processed_*` rows yet. `#finishedGoodPriceCentsPerKg` reads the register.
- Impact: prices are provisional and cannot be calibrated or provenance-tracked through the catalog; `validity` coverage cannot see them.
- Fix: add `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` catalog rows (with `estimate`/`low` provenance and bands) and make `finishedGoodPriceCentsPerKg` resolve the catalog row.
- Regression scenarios - positive: a catalog edit changes the payable price. Negative: a caller-supplied price is still ignored.

## F97-02 - Medium: packaging is a boolean cost with no flower state (VA-04 half-resolved)

- Evidence: `processValueAddedBatch` persists `packagingState: { packaged: true, costCents }` (lines 908/999); the tool exposes only a `packaged` flag (line 131); `get_value_added_status` reports `packagingCostCents` only.
- Impact: packaging has no live effect on shelf life, appeal or sale price - it is a label plus a cost, so the "packaging has a live state effect" gate fails.
- Fix: give `packagingState` per-product attributes (sleeve/box/ribbon) and feed them into shelf-life or price multipliers in `finishedGoodPriceCentsPerKg`/`advanceProcessingNight`.
- Regression scenarios - positive: packaged bouquets hold shelf life longer than unpackaged ones. Negative: omitting packaging charges nothing and leaves the base life.

## F97-03 - Low: dried-flower shelf life exceeds much of the horizon

- Evidence: `PROCESSING_LINES.dried_flowers.shelfLifeDays` is 365 against a 365-day run.
- Impact: only a batch produced at the very start can expire within the scored horizon, so the one-time spoilage path is rarely exercised for dried goods.
- Fix: document the horizon relationship, or calibrate a shorter provisional life.
- Regression scenarios - positive: an early dried batch expires once. Negative: a late batch remains saleable and is not haircut.
