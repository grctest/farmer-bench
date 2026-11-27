# Stage 1 — Orientation

An agent can read the resolved run config and the farm observation, but it cannot set spatial flags through the tool surface; an implicit standard run even reports `runConfig: null` rather than the resolved standard config.

## What the agent sees

- `get_run_config` (`src/farmbench/tools/registry/foundation.ts:122`, dispatched at `:694`, implemented by `runConfigReport` at `:539-548`) returns `configId`, `difficulty`, `observabilityLevel`, `perturbationProfile` and the raw `state.runConfig ?? null`.
- `--seed 1` probe: implicit run → `runConfig: null`; explicit `--ruleset standard --cellM 10 --livestock-detail herd` → the full config including `rulesetId: 'standard'`, `spatial: {cellM:10, zonesEnabled:false, gridEnabled:false}`, `livestock: {detail:'herd'}`, `profileIds: ['difficulty:standard','observability:full']`.
- `get_observation` is live (`src/farmbench/tools/registry/observe.ts:251-272`) and delegates to `buildObservation` (`src/farmbench/engine/observe.ts:777`). The probe found **no** `ruleset` string anywhere in the observation: `observationMentionsRuleset: false`. The agent cannot confirm its ruleset from the briefing alone.
- `lat.md/tools.md#Observations` promises a compact view of fields, orders, alerts, deadlines and NAV; it does not promise a ruleset field, so this is a gap for *this* persona rather than a general observation defect.

## How flags enter the surface

- Operator flags are declared in `RUN_SPECS` (`src/farmbench/cli/commands/run.ts:12-74`): `--ruleset`, `--cellM`, `--livestock-detail`, parsed at `:174-183` and forwarded to `runDispatcherNoopYears`/`runScriptedFarmYears` at `:188-227`. `parseCliOptions` rejects unknown flags (`src/farmbench/cli/args.ts:38-40`); the `--seed 1 --ruleset bogus` probe exited 2 with the closed-vocabulary message.
- There is no `set_run_config` tool: the 403-tool registry probe found `get_run_config` and `get_observation` but no setter. `src/farmbench/tools/input-schema-fallbacks.ts` (and its generated `.json`) contain no `ruleset`, `cellM`, `spatial` or `run_config` key, so no generated schema can carry flags either.
- This is defensible — run config is immutable by design (`lat.md/catalog.md#Run configuration`) — but it means the persona's comparison is an operator/CLI exercise, not something the agent can do with tools after creation. The public *engine* API does export `resolveRunConfig` (`src/farmbench/public/engine.ts:768`), so library callers can stage both runs.

## What works / what is broken

- Works: flags are parseable, validated and visible after creation; `get_run_config` is reachable through the dispatcher on a `--seed 1` session.
- Broken: implicit standard reports `runConfig: null`, so the tool cannot tell the agent that defaults resolved to standard; `buildObservation` omits the ruleset entirely. The agent cannot assert "I am on canonical standard" from its own observation.
- Fix: make `runConfigReport` call `resolveRunConfig(state's catalog, {})` when `state.runConfig` is absent so both arms report the same resolved config, and add `rulesetId`, `spatial` and `livestockDetail` to `buildObservation`'s compact view.
