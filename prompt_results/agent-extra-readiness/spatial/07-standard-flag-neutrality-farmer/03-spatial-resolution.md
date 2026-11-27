# Stage 3 — Spatial resolution

`STANDARD_SPATIAL` is the constant actually consumed by run creation, and `resolveSpatialConfig('standard', STANDARD_SPATIAL)` is byte-identical to the implicit default; the flags themselves are recorded but never read by an engine system.

## Live constant and caller chain

- `STANDARD_SPATIAL = {cellM:10, zonesEnabled:false, gridEnabled:false}` and `REALISM_SPATIAL = {cellM:1, zonesEnabled:true, gridEnabled:true}` (`src/farmbench/engine/run-config.ts:44-58`). They are **not** duplicated values: `resolveSpatialConfig` (`:100-117`) selects one as `base` at `:104`; `resolveRunConfig` calls it at `:208`; `createRun` calls `resolveRunConfig` (`src/farmbench/engine/facade.ts:105-131`). The `--seed 1` CLI path is `run.ts:174-183 → dispatcher-scripted.ts:50-59 → createRun`.
- Standard branch at `run-config.ts:109-111` forces `{cellM, zonesEnabled:false, gridEnabled:false}` regardless of overrides; realism branch (`:112-116`) honours overrides. That matches `lat.md/architecture.md#Rulesets and comparability` and `lat.md/design-decisions.md#Realism behind data presence`.
- `--seed 1` probe results: default `resolveSpatialConfig('standard')` = explicit `STANDARD_SPATIAL` = `{cellM:10}` override = `{cellM:10,zonesEnabled:false,gridEnabled:false}`; `resolveSpatialConfig('realism_v1')` deep-equals `REALISM_SPATIAL` (`{cellM:1,zonesEnabled:true,gridEnabled:true}`). All four comparisons returned `true`.

## The flags are advisory, the data is the switch

- `zonesEnabled` and `gridEnabled` have **no live engine reader**. A full `src/` grep finds them only in `run-config.ts` (construction), `state/advanced-systems-state.ts:23-24` (type) and `state/invariants-advanced-systems.ts:394-398` (shape validation). Realism physics is switched by field data presence (`field.gridRef`, `field.zones`) plus `runConfig.rulesetId` in `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:217-222`), consistent with `lat.md/spatial-realism.md` ("Zones and grids exist only behind data presence") but meaning the advertised "spatial flags" do not control physics.
- Edge probe: `createRun({seed:'1', rulesetId:'standard', spatial:{cellM:1, zonesEnabled:true, gridEnabled:true}})` resolves to `{cellM:1,zonesEnabled:false,gridEnabled:false}` and produces **0** `gridRef`s, **0** zones and `gridTickEnabled:false` — physics gating holds. But its opening hash drifts (`6268d7cd…` vs standard `b1305710…`) with identical NAV because `cellM` is stored in `runConfig` (Stage 4).

## What works / what is broken

- Works: constants are live, overrides cannot enable realism zones/grid in a standard run, and realism defaults are exact.
- Broken: passing `cellM` under `standard` is recorded and hashed even though `run-config.ts:97-98` itself says "no engine system reads spatial config in PRE". A flag with no behavioural effect must not reach a hash. Fix: for `rulesetId === 'standard'`, ignore any `cellM` override and return `STANDARD_SPATIAL` verbatim; if an operator needs a non-default cell size for a future run, store it only on the non-scored `FarmRun` provenance.
