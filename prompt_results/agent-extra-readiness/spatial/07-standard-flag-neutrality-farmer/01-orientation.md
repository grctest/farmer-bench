# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see the resolved ruleset and spatial config, and can it pass an explicit spatial override through the public surface?

## What works

- **source-verified** the resolved config is persisted in `FarmState.runConfig` (`rulesetId`,
  `spatial: { cellM, zonesEnabled, gridEnabled }`, `livestock`, difficulty, observability,
  profile ids) by `facade.ts#createRun` → `applyRunConfigToState`, and the state invariants
  validate it (`invariants-advanced-systems.ts:388-410`).
- **source-verified** the observation is built from state, so the resolved config is part of what the agent can read (the grid status tool additionally reports `cellM` from the field grid ref).
- **source-verified** an explicit spatial override can be passed through the runner API
  (`createRun({ spatial })`, `RunConfigSelection.spatial`) - `facade.ts:153,190-195`,
  `runner/scripted.ts:255`, `runner/dispatcher.ts` createSession options.

## Gaps

- No *tool* passes a spatial override: the CLI parsing (`parseSpatialCellM`) was removed, and the tool registry has no spatial-config argument. An agent playing through tools cannot exercise the override path.

## Fix

- Document that spatial overrides are an embedding/runner option, not an agent tool, or expose a read-only `get_run_config` tool so the agent at least sees the resolved values.
