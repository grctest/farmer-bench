# 1. Orientation

Goal: under `--seed 1`, can the agent see the resolved ruleset and spatial
config, and can it pass an explicit spatial override through the public
surface?

## What works

- The run carries a complete resolved config. `createRun`
  (`src/farmbench/engine/facade.ts:152`) resolves through
  `resolveRunConfig` and stamps the result onto `state.runConfig` via
  `applyRunConfigToState` (`run-config.ts:411`).
- An agent can read it. `get_run_config` (order 135,
  `src/farmbench/tools/registry/foundation.ts:216`) is in the available tool
  set (verified: 520 tools, includes `get_run_config`) and `runConfigReport`
  (line 953) returns `state.runConfig`.
- Runtime probe (seed 1): `get_run_config` returned `OK` with
  `rulesetId: "realism_v1"` and
  `spatial: {"cellM":1,"zonesEnabled":true,"gridEnabled":true}`.
- The test surface/API surface accepts an explicit spatial selection:
  `createRun({ seed, spatial })` and `RunConfigSelection.spatial` are real
  options, and `src/farmbench/seed...` (`runner/scripted.ts:208`) also
  forwards `options.spatial`.

## What is missing for an AI agent

- The agent's tool surface has **no** tool that accepts a spatial override,
  a ruleset id, or a run-config mutation. The spatial selection exists only at
  run-creation time (`createRun`), i.e. for the harness/operator, not for the
  agent inside the session. `configure_*` and `define_management_zones` tools
  mutate farm state, not the run config. This matches the single-realisms design
  (no toggle), but it means an agent cannot "pass an explicit spatial override"
  through its own tool calls; `get_run_config` is read-only.
- The default observation builder (`src/farmbench/engine/observe.ts:5509`)
  does not expose ruleset or spatial config; the agent has to know to call
  `get_run_config`. That is acceptable discoverability but not automatic
  orientation.
- CLI run flags (`src/farmbench/cli/commands/run.ts`) deliberately do not
  expose spatial flags (`lat.md/cli-and-operations.md`), so an operator cannot
  drive an override through `farmbench run` either. Only direct `createRun`
  callers can.

## Fix

- Either document that spatial selection is create-time-only and remove it
  from the public selection surface (consistent with the single-mode claim),
  or add a small read-only `get_run_config` field note clarifying that
  `gridEnabled`/`zonesEnabled` are provenance-only (see findings F1/F2).
- Not a blocker for this lens: the agent is oriented correctly via
  `get_run_config`.
