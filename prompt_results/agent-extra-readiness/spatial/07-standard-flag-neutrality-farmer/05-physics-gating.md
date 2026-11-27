# 5 — Physics gating

An explicit standard flag does not allocate rasters or enable zone/cell physics.

- `[PROBE]` `gridTickEnabled(state)` returned `false` for implicit standard, explicit `STANDARD_SPATIAL`, and explicit standard `cellM:1`; all three opening states had `zones: null` and `gridRef: null` on the seeded field.
- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts:287-292`: `gridTickEnabled` returns false immediately when `state.runConfig?.rulesetId === 'standard'`, otherwise requires both `gridRef` and `zones`. `applyGridTickToState:815` returns the state by reference when disabled.
- `[SOURCE]` `resolveSpatialConfig('standard', …)` forces zones/grid off (`run-config.ts:153-155`); `buildStartingState` only attaches `gridRef`/zones for realism selection (`facade.ts:152-157` passes ruleset/cellM). `lat.md/spatial-realism.md:5` names this gate explicitly.
- `[SOURCE]` `src/farmbench/engine/agronomy.ts:1652` invokes the grid tick at the tail of the agronomy system; with the gate false it is a no-op-by-reference, so no realism system enters the tick.

**Works:** physics gating is genuinely fail-closed; no raster allocation follows any standard flag. **Broken for an agent:** the only visible consequence of `cellM:1` is provenance/hash drift with no gameplay effect, which is a cosmetic seam. **Fix:** keep the gate, but stop stamping `cellM` when the grid is disabled (stage 4 fix) so the flag is a true no-op.
