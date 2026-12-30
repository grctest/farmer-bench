# System contracts for explicit standard-flag neutrality

This document maps the documented guarantees to live code and callers.

## Ruleset comparability

`lat.md/architecture.md#Rulesets and comparability` and
`lat.md/design-decisions.md#Realism behind data presence` state that every run
shares one pinned realism system set, one seed-addressed RNG and one
leaderboard, and that spatial defaults are `cellM: 1` with zones and grid on.

- `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` — line 85; declares
  `{ cellM: 1, zonesEnabled: true, gridEnabled: true }`.
- `src/farmbench/engine/run-config.ts#resolveSpatialConfig` (line 115) —
  applies overrides over `SPATIAL_DEFAULTS` and clamps `cellM` to `1|5|10`.
  Live callers: only `resolveRunConfig` (line 209).
- `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 205) — returns
  `rulesetId: 'realism_v1'`, `spatial`, `livestock: { detail: 'individual' }`
  and difficulty/observability. Live callers: `createRun` in
  `src/farmbench/engine/facade.ts:152`, `resolveRunConfig` in
  `src/farmbench/season/attempt.ts:92`, re-exported through
  `src/farmbench/public/engine.ts`.
- `src/farmbench/engine/run-config.ts#applyRunConfigToState` (line 411) —
  stamps capital, land multiplier, extreme pack and `runConfig` onto opening
  state. Live caller: `createRun` (`src/farmbench/engine/facade.ts:199`).

## Spatial single mode

`lat.md/spatial-realism.md` states there is no standard/realism toggle and
that `gridTickEnabled` is true when a field carries a grid ref and zones.

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (line 612) —
  `state.fields.some(field => field.gridRef !== undefined && field.zones !== undefined)`.
  It takes only `state`, ignores `state.runConfig.spatial` entirely, and is
  the sole gate used by `applyGridTickToState` (line 1588).
- `src/farmbench/engine/scenario.ts#buildStartingState` (line 522) — always
  attaches a 1 m `gridRef` and two zones (`attachRealismZonesToField`,
  line 734). Its `StartingStateOptionsWithLegacySelectors` type still accepts
  `rulesetId` and `cellM`, but comments state they no longer select anything.
- `src/farmbench/engine/facade.ts#createRun` (lines 193-198) still forwards
  `config.spatial.cellM` into `buildStartingState`, where it is discarded. The
  stored opening grid is always 1 m.

## Tick ordering and system-set assertion

`lat.md/simulation.md#Tick ordering` and
`lat.md/design-decisions.md#Comparability contracts`:

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (line 26) — sixteen
  fixed slots.
- `src/farmbench/engine/tick.ts#runTick` (line 83) — calls `assertSameSystemSet`
  when `expected` is supplied, then `validateSystemOrder`.
- `src/farmbench/engine/tick.ts#assertSameSystemSet` (line 131) — throws on any
  missing or extra system name.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` (line 85) — accepts
  `_rulesetId` and `_runConfig` but does not read them, so neither ruleset nor
  spatial config can add or drop a system.

## Scoring and observation

- `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1408) — NAV-only
  breakdown; it does not accept or return `stateHash`.
- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) — observation
  views; `state.runConfig` is only read there for `weatherSeed` (lines 768,
  772). Ruleset/spatial are not part of the default observation.
- `src/farmbench/tools/registry/foundation.ts` — `get_run_config` (order 135,
  line 216), `runConfigReport` (line 953) and handler (line 1344) return
  `state.runConfig`, which includes `rulesetId` and `spatial`.

## Provenance

`lat.md/architecture.md#Rulesets and comparability` names
`src/farmbench/runner/results.ts#adapterConfigDigest` (line 726) and
`detectAdapterDrift` as the comparability gate. The digest includes
`spatialCellM` (line 748) from provenance, whose fallback is
`SPATIAL_DEFAULTS.cellM` (line 604). It does not include the full spatial
config nor `stateHash`.
