# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see the resolved ruleset and spatial flags, and can it pass explicit standard flags through the public surface?

## What exists

- `RunConfigState` is stamped into canonical state by `applyRunConfigToState` (`src/farmbench/engine/run-config.ts:413-476`): `resolveRunConfig` returns `rulesetId: 'realism_v1'`, `spatial: resolveSpatialConfig(...)`, `livestock`, difficulty, observability and feature flags (`run-config.ts:214-300`).
- `resolveSpatialConfig` (`run-config.ts:118-132`) accepts a `Partial<SpatialConfig>` and fills from `SPATIAL_DEFAULTS` (`run-config.ts:89-93`).
- `RulesetId` is the single literal `'realism_v1'` (`src/farmbench/engine/state/advanced-systems-state.ts:17-18`), enforced by `assertAdvancedSystemsState` (`state/invariants-advanced-systems.ts:413`).
- The agent can read run config through observation/state-backed tools; the resolved ruleset is part of `FarmState.runConfig`.

## What is missing

- No CLI flag and no tool argument sets `cellM`, `zonesEnabled` or `gridEnabled`. A search of `src/farmbench/cli/` for spatial/cellM/ruleset finds nothing; the only surface is programmatic `createRun({ spatial })` / `resolveRunConfig({ spatial })` in code.
- There is nothing named `STANDARD_SPATIAL` or `REALISM_SPATIAL` to pass. An agent cannot request a "standard" variant, and there is no `parseRulesetId`.
- `zonesEnabled`/`gridEnabled` are visible in state but have no effect (stage 5).

## Assessment

The agent can see the resolved config but cannot pass explicit spatial flags through the public tool/CLI surface; only a code caller can. That makes the persona's action unavailable in a normal session.

Runtime behavior: **not re-probed**.
