# Ruleset contract, system order, season seeds, version pins

Docs: `lat.md/architecture.md#Rulesets and comparability`; `lat.md/scoring.md#Season orchestration`; `lat.md/season-workflows.md#Planning`; `lat.md/public-api.md#Versioning`.
Source: `engine/run-config.ts`, `engine/tick.ts`, `engine/systems.ts`, `season/manager.ts`, `version.ts`, `public-api`.

## Observed (source-verified)

### One ruleset, one config stamp

`resolveRunConfig` always resolves `rulesetId: 'realism_v1'`; there is no ruleset or compounding switch in `RunConfigSelection`. `SPATIAL_DEFAULTS` pins 1 m cells with zones and grid on. Legacy records that omit the ruleset id still load because absent extended keys are canonically omitted (`lat.md/design-decisions.md#Realism behind data presence`), so physics does not change for them.

### System order

`CANONICAL_SYSTEM_ORDER` fixes sixteen slots; `assertSameSystemSet` rejects any missing or extra system and `validateSystemOrder` rejects unknown/duplicate/out-of-order systems before state changes (`tick.ts`). A divergent system set throws rather than silently changing physics.

### Season seeds

- `effectiveSeedFor(baseSeed, runNumber)` returns the base seed verbatim for run 1 and `${baseSeed}:replicate:${n}` otherwise (`season/manager.ts:161-168`), so every model sees the same effective seed set.
- `assertCommonSeasonSeedSet(previous, next)` compares ordered arrays and throws "Season attempts cannot reseed, reroll, or reorder a committed seed set" (manager.ts:170-188).
- `commitEffectiveSeedSet` fingerprints the full per-attempt seed set for V1 fairness evidence (`lat.md/season-workflows.md#Planning`).

### Version pins

`src/farmbench/version.ts` currently holds `VERSION = '0.1.1'`, `ENGINE_VERSION = '0.1.1'`, `SCHEMA_VERSION = 1`. `ENGINE_VERSION` is stamped into result provenance as `engineBuildHash` and `cliRunnerIdentity`; a change invalidates replay hashes by design.

## Verdict

**Guarded**. One doc drift: `lat.md/public-api.md#Versioning` says both version constants are `0.1.0`.
