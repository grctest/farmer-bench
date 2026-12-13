# Stage: configuration and comparability

Docs: `lat.md/architecture.md` (Rulesets and comparability),
`lat.md/spatial-realism.md`, `lat.md/livestock.md` (Detail levels).

## What the source shows

### One mode, no ruleset switch
`RunConfigSelection` (`src/farmbench/engine/run-config.ts:23-53`) has no
`ruleset` field. `resolveRunConfig` (`:210-304`) returns
`rulesetId: 'realism_v1'` unconditionally (`:241`), `SPATIAL_DEFAULTS` is
`{cellM: 1, zonesEnabled: true, gridEnabled: true}` (`:89-93`), and the CLI
exposes no ruleset, cell-size or livestock-detail flag
(`lat.md/cli-and-operations.md:15`). The prompt's `--ruleset realism_v1
--cellM 1 --livestock-detail individual` is therefore the *only* configuration,
not a selectable one.

### Spatial overrides are still validated
`resolveSpatialConfig` (`run-config.ts:119-131`) admits only 1/5/10 m and
defaults zones/grid on. `createRun` passes `options.spatial` through
(`src/farmbench/engine/facade.ts:151-153`) and builds the opening state with the
resolved `cellM` (`:190-196`).

### Livestock detail option is ignored
`resolveLivestockDetail` (`run-config.ts:135-147`) validates `herd|cohort|
individual` and defaults to `individual`, but `resolveRunConfig` never calls it:
line 243 hard-codes `livestock: { detail: 'individual' }`. `createRun` forwards
`options.livestockDetail` into the selection (`facade.ts:154-156`) and
`runScriptedFarmYears` forwards its option too
(`src/farmbench/runner/scripted.ts:255-257`), so callers believe they can select
`herd` or `cohort`, but nothing downstream observes the choice. This is the
silent-ignore pattern the ignored-argument policy forbids. See RVF-01.

### Comparability surface
`assertSameSystemSet` (`src/farmbench/engine/tick.ts:127-141`) compares system
names exactly; `validateSystemOrder` (`:144-163`) rejects unknown, duplicate or
out-of-order systems. `mixedRulesetRejection` remains a defensive no-op because
only one ruleset exists (`lat.md/architecture.md:29`). The leaderboard still
rejects cross-season and duplicate runs. Standard-vs-realism hash comparison is
structurally no longer possible from the CLI: there is no standard mode to
compare against. See RVF-02.
