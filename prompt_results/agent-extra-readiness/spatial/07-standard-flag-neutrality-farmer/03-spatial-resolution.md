# 3. Spatial resolution

Goal: drive `resolveSpatialConfig` with an explicit override matching
`SPATIAL_DEFAULTS`; is the result identical to the implicit default?

## What works

- `resolveSpatialConfig` (`src/farmbench/engine/run-config.ts:115`) fills each
  missing field from `SPATIAL_DEFAULTS` and validates `cellM ∈ {1, 5, 10}`.
- Runtime probe: `resolveSpatialConfig(SPATIAL_DEFAULTS)` hashes equal to
  `SPATIAL_DEFAULTS`, and `resolveRunConfig(catalog, {})` vs
  `resolveRunConfig(catalog, { spatial: { ...SPATIAL_DEFAULTS } })` produced
  the same `spatial` object and the same config hash.
- `SPATIAL_DEFAULTS` is the real source of the implicit values: it is read at
  `run-config.ts:118,124,125` inside `resolveSpatialConfig` and at
  `runner/results.ts:604` as the provenance fallback. It is not a duplicated
  literal.

## What is broken

- `resolveSpatialConfig` accepts non-default overrides (`cellM: 5|10`,
  `gridEnabled: false`, `zonesEnabled: false`) and `resolveRunConfig` stores
  them verbatim in `state.runConfig.spatial`. So "the result is identical to
  the implicit default" is only true when the override actually matches.
  There is no single-mode rejection of a divergent override at this seam.
- `resolveRunConfig` stores the resolved spatial config, but nothing reads it
  except the invariant check and `get_run_config` (see stage 5). The resolved
  value for a non-default override is therefore *not* the effective spatial
  resolution of the run.
- `createRun` passes `config.spatial.cellM` to `buildStartingState`
  (`facade.ts:193-198`), but `buildStartingState`
  (`scenario.ts:522`) discards it: the opening field always gets a 1 m grid
  (`attachRealismZonesToField(..., undefined, ...)`, line 734). So `cellM: 5`
  is resolved, stored, hashed, and never applied.

## Fix

- Since the design is one realism mode, make `resolveSpatialConfig` either
  (a) ignore overrides and always return `SPATIAL_DEFAULTS`, or
  (b) throw a `RangeError` when an override disagrees with
  `SPATIAL_DEFAULTS`, and remove `spatial` from `RunConfigSelection` /
  `CreateRunOptions`. Do the same for `gridEnabled`/`zonesEnabled`.
- If the override is intentionally kept as provenance, wire it through
  `buildStartingState` and `gridTickEnabled` so it is real, and add tests
  proving hash divergence matches physics divergence.
