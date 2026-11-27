# 3 — Spatial resolution

`resolveSpatialConfig` forces zones and grid off under `standard`, but honors a non-default `cellM`, which is the source of hash drift.

- `[SOURCE]` `src/farmbench/engine/run-config.ts:144-161`: base is `STANDARD_SPATIAL` for `standard`; `cellM = override?.cellM ?? base.cellM`; validation admits 1/5/10; for `standard` it returns `{cellM, zonesEnabled:false, gridEnabled:false}` regardless of override booleans.
- `[PROBE]` `resolveSpatialConfig('standard', STANDARD_SPATIAL)` → `{cellM:10,zonesEnabled:false,gridEnabled:false}` (identical to implicit default). `resolveSpatialConfig('standard',{cellM:1,zonesEnabled:true,gridEnabled:true})` → `{cellM:1,zonesEnabled:false,gridEnabled:false}` — booleans forced off, but `cellM` retained as 1.
- `[SOURCE]` Live caller: `resolveRunConfig:255` calls it; `createRun` (`facade.ts:121-150`) resolves config only when `explicitConfig` is true. `explicitSpatial` (`facade.ts:101-105`) is true when `cellM !== 10`, `zonesEnabled:true`, or `gridEnabled:true`; a canonical `{cellM:10,false,false}` override is **not** treated as explicit.
- `[SOURCE]` `isCanonicalStandardConfig:328` requires `config.spatial.cellM === 10`; a `cellM:1` standard config is non-canonical and therefore stamped into state at `facade.ts:158-163`.

**Works:** realism-only booleans cannot leak into a standard run. **Broken for an agent:** `cellM` alone changes provenance/hash without changing physics, so the flag is not behaviorally neutral. **Fix:** either canonicalize `cellM` to 10 whenever zones/grid are off, or document and expose the hash cost explicitly (and add an observation field showing resolved `cellM`).
