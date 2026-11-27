# Configuration

Scope: ruleset and spatial/detail resolution, defaults, rejection of unknown values, and whether explicitly passing standard flags changes a standard run.

## Reachable

- `parseRulesetId` (`src/farmbench/engine/run-config.ts:58`) accepts `standard`/`realism_v1` and throws `RangeError` on any other value. Probe: `bogus` → `--ruleset must be one of standard, realism_v1.`
- `parseSpatialCellM` (`run-config.ts:66`) accepts `1|5|10`, rejects `7`; `parseLivestockDetail` (`:75`) accepts `herd|cohort|individual`, rejects `bogus`.
- `STANDARD_SPATIAL` (`run-config.ts:37`) = `{cellM:10, zonesEnabled:false, gridEnabled:false}`; `REALISM_SPATIAL` (`:44`) = `{cellM:1, zonesEnabled:true, gridEnabled:true}`.
- `resolveSpatialConfig` (`run-config.ts:90`) forces zones/grid off for `standard` even when `cellM:1` is passed (probe: `{cellM:1,zonesEnabled:false,gridEnabled:false}`), and honours `1|5|10` for realism.
- `resolveLivestockDetail` (`run-config.ts:111`) defaults to `cohort` for realism, `herd` for standard, and **returns any valid override regardless of ruleset** (`:115-124`).
- `resolveRunConfig` (`run-config.ts:190`) rejects unknown ruleset/difficulty/observability; `applyRunConfigToState` (`:283`) stores the resolved config on `state.runConfig` (`:336`), which is inside the hashed state.

## Not reachable / caveats

- `createRun` builds a config **only when an explicit selection field is supplied** (`facade.ts:91-99`). The no-op default path has `runConfig === undefined`. These two paths produce different state hashes — see [comparability.md](comparability.md).
- `CreateRunOptions` has no top-level `cellM`; a caller using `createRun({cellM:1})` silently ignores it. The CLI correctly maps `--cellM` to `spatial.cellM` (`src/farmbench/cli/commands/run.ts:178-179`).

## Classification

**Guarded** for input validation and spatial defaults. **Partial** for comparability of explicit standard config (finding F3). **Unguarded** for `standard` + non-herd detail override (finding F1/F3).

## Sources

- Design: `lat.md/architecture#Rulesets and comparability`, `lat.md/design-decisions#Realism behind data presence`, `lat.md/catalog#Run configuration`, `lat.md/navigation#Data and configuration`, `lat.md/livestock#Detail levels`.
- Code: `src/farmbench/engine/run-config.ts#parseRulesetId`, `#STANDARD_SPATIAL`, `#REALISM_SPATIAL`, `#resolveSpatialConfig`, `#resolveLivestockDetail`, `#resolveRunConfig`, `#applyRunConfigToState`; `src/farmbench/engine/facade.ts#createRun`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRunConfig` (`:387`).

## Probe evidence

`probe1-config-and-observability.ts` printed all valid/invalid parser outcomes and resolved configs; `resolveLivestockDetail('standard','individual') => individual`. `probe2-comparability.ts` showed implicit vs explicit standard hashes differ on seeds 1 and 2.
