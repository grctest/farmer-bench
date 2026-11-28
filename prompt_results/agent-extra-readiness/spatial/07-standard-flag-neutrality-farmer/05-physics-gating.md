# Stage 5 — Physics gating

An explicit standard flag does not allocate rasters or enable zone/cell physics. `[SOURCE]`

## Gate

`src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:287-292` returns `false` when `state.runConfig?.rulesetId === 'standard'`, otherwise requires at least one field with both `gridRef` and `zones`. `applyGridTickToState:815` returns the input state by reference when disabled, so standard hashes are untouched. `[SOURCE]`

## Call chain

`src/farmbench/engine/agronomy.ts` (tail of the agronomy system, after scheduler / before livestock) → `applyGridTickToState:809`. `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) contains no realism-only system; zone crop growth is `advanceAllZones` called from `agronomy.ts:1570` only for fields carrying zone stands (absent under standard). `[SOURCE]`

## Verdict

PASS — no rasters, no zone systems, no `GRID_LOD_DOWNGRADE` notice enter a standard tick, independent of flags. The doc promise in `lat.md/spatial-realism.md#Grid truth:17` holds.
