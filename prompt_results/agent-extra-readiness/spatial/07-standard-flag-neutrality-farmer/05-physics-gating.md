# Stage 5 — Physics gating

Question: confirm an explicit spatial override (for example `gridEnabled: false`) does not
silently change the hash while leaving zone/cell physics running.

## Verdict

**CONFIRMED DEFECT — the suspected seam is live in this checkout and is broader than the prior
audit reported.** All three spatial flags are hashed but inert; `cellM` is inert too.

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (lines 606–610) is a real gate: it
  returns false only when no field carries both `gridRef` and `zones`. Every opening carries both
  (`scenario.ts:729–750`), so the grid tick runs unconditionally in the single mode.
- `applyGridTickToState` (lines 1580–1613+) gates on `gridTickEnabled` at line 1581 and reads
  `field.gridRef.cellM` at line 1601 (not a config flag). Reserved kernels, strict-LOD and shard
  parity are read from `state.runConfig` at lines 1582–1588 — those opt-ins are live inside the
  system.
- `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRunConfig` (lines 504–508)
  accepts `cellM ∈ {1,5,10}` and any booleans for `zonesEnabled`/`gridEnabled`, so a false flag
  passes validation and is persisted.

## What is broken (confirmed seam, full live-caller chain)

1. **Override entry and hash stamp.** `ScriptedRunOptions.spatial` (`runner/scripted.ts:132`) →
   `createRun({ spatial })` (`scripted.ts:189`) → `facade.ts#createRun` (`:151–189`) →
   `resolveRunConfig` (`run-config.ts:202–296`, `resolveSpatialConfig` at `:206`) →
   `applyRunConfigToState` (`:405–468`, `runConfig: config` at `:466`) → `canonicalHash(state)`
   (`facade.ts#stateHash:443–445`). The override is therefore part of the hashed state.
2. **No physics consumer reads the flags.**
   - `gridTickEnabled` (`grid-tick.ts:606–610`) checks only `field.gridRef` and `field.zones`.
     A grep of `src/` for `.spatial.gridEnabled` / `.spatial.zonesEnabled` finds **no consumer**
     outside the type, invariant, resolver and facade stamp.
   - `applyGridTickToState` (`:1601`) reads `field.gridRef.cellM`, never `runConfig.spatial.cellM`.
   - `buildStartingState` (`scenario.ts:540–750`) ignores `options.cellM` entirely; it calls
     `attachRealismZonesToField(..., undefined, ...)` at `:740–743`, so `field.gridRef.cellM`
     stays 1 (`buildGridRefForField` default at `:513`) even when the override resolves to 5 or 10.
   - `scoreFarmRun` (`scoring.ts:1291+`) never reads `runConfig.spatial` (grep: no matches); NAV
     is priced from actual field/zone state.
   - `src/farmbench/engine/livestock.ts:546–547` is the only *other* run-config fidelity consumer
     (livestock detail), not a spatial one.
3. **Observed consequence (static derivation).** With `--seed 1`, `createRun({ spatial:
   { gridEnabled: false } })` produces a state whose `stateHash` differs from the implicit-default
   run (the `runConfig.spatial.gridEnabled` byte changes), while `gridTickEnabled` still returns
   true, the grid tick still allocates and advances rasters, zone code still runs, and NAV is
   unchanged. `zonesEnabled: false` behaves identically. `cellM: 5/10` also changes the hash and
   the provenance field `spatialCellM` (`season/attempt.ts:421–423`, `runner/results.ts:602`) but
   leaves the real grid at 1 m — so the manifest can *misreport* the resolution.

This is the reverse of the intended guarantee: an explicit flag is not live (cannot gate physics),
not observable in effect, yet does change the comparability hash. `lat.md/spatial-realism.md` says
"there is no standard/realism toggle" and `lat.md/design-decisions.md#Realism behind data
presence` says the config is forced — so the correct behavior is either to **refuse** non-default
overrides or to **honour** them, never to hash an inert value.

## Fix

Choose one authority and make it explicit:

- **Option A (make flags live):** pass `config.spatial` into `buildStartingState` (`facade.ts:190–195`
  already passes `cellM`; fix `scenario.ts:740–743` to use it), apply `zonesEnabled`/`gridEnabled`
  to zone/grid attachment, and make `gridTickEnabled` and zone commit paths read the flags from
  `state.runConfig.spatial`. Keep equal-to-default overrides hash-neutral (they resolve identically).
- **Option B (refuse inert overrides):** in `resolveSpatialConfig`, reject any override whose
  value differs from `SPATIAL_DEFAULTS` with a coded error, so no inert flag can ever enter hashed
  state. Then remove `zonesEnabled`/`gridEnabled` from the persisted `SpatialConfig` (derive them
  at read time) or document them as `true`-only invariants.
- Either way, make `spatialCellM` in `season/attempt.ts` and `runner/results.ts` derive from
  `field.gridRef.cellM` (the physical truth), not from `runConfig.spatial.cellM`.

## Evidence

**source-verified** — live-caller chain above; grep of `src/` for all spatial flag consumers;
`lat.md/spatial-realism.md`, `lat.md/design-decisions.md#Realism behind data presence`. No runtime
probe was run; the hash/physics delta is derived from the stamped `runConfig` and the gate bodies.
