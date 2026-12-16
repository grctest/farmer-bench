# Findings and fixes - bin and silo steward

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F42-02 - Medium - Generic bin-to-bin move compares root lots to capacity without unit conversion

- **Evidence (SV):** `src/farmbench/engine/storage-logistics.ts#transferGrainLot` (lines 920-951) sums `candidate.quantity` and compares `occupied + lot.quantity > capacity` in raw units. Root intake elsewhere converts through `#rootQuantityCwt`/`#rootOccupancyCwt` (`src/farmbench/tools/registry/storage.ts`, `store_root_crop`). A root lot in `t` against a `cwt` capacity is off by a factor of 20 (1 t = 20 cwt).
- **Impact:** a move can overfill a bin (hidden over-capacity) or be wrongly refused; capacity gauges then disagree with occupancy.
- **Fix:** normalize both sides with `rootQuantityCwt` when either lot or structure is a root weight unit, exactly as `store_root_crop` does, or route moves through the same resolver.
- **Positive regression:** moving 10 t into a 1,000 cwt bin reports 200 cwt occupied.
- **Negative regression:** a 60 t lot is refused by a 1,000 cwt bin.

## M-42-3 - Low (recharacterised) - Prep multiplier keys on stamp/bait and treats nearly-empty bins as unprepped

- **Evidence (SV):** `#binPrepSpoilageMultiplier` returns the unprepped multiplier whenever `storedQuantity <= max(1, capacity * BIN_PREP_EMPTY_FRACTION)` even if the bin was freshly prepped and baited; the prep tool enforces the same empty threshold before charging 2,500 cents. The emptiness rule exists in two places rather than one shared predicate.
- **Impact:** a prepped bin holding a small quantity loses its prep benefit; if the two thresholds ever diverge, a paid prep could be useless or a non-empty prep allowed.
- **Fix:** extract one `binIsEmptyEnough(structure, storedQuantity)` used by both, and apply the prep multiplier to any stored quantity (the empty check belongs only at prep time).
- **Positive regression:** prepping an empty bin then storing 100 bu yields the prepped multiplier.
- **Negative regression:** an unprepped bin yields the unprepped multiplier regardless of fill.

## F42-03 - Low - Aeration fan cost is a flat constant

- **Evidence (SV):** `src/farmbench/tools/registry/storage.ts#AERATION_FAN_COST_CENTS_PER_HOUR` is 120 regardless of bin size or airflow. `aerateGrainLot` caps hours per call but not per day.
- **Impact:** large bins are undercharged and repeated calls can run the fan indefinitely.
- **Fix:** scale fan cost by airflow and bin capacity, and add a daily airflow-hour cap.
- **Positive regression:** a larger bin with the same hours costs more.
- **Negative regression:** exceeding the daily cap is refused.
