# Architecture

FarmBench layers deterministic simulation, agent tooling, persistence, and benchmark orchestration.

The engine owns state transitions, the runner owns agent interaction, providers own model I/O, and season owns multi-attempt evaluation. Persistence and validity cut across all of them. See [[simulation#Simulation core]], [[tools#Agent tools]], [[scoring#Scoring and benchmark]], [[persistence#Persistence]], and [[catalog#Catalogs and run configuration]].

Two files anchor the layering: [[src/farmbench/engine/facade.ts#createRun]] (with [[src/farmbench/engine/facade.ts#endPhase]] and [[src/farmbench/engine/facade.ts#snapshot]]) is the engine's run-lifecycle boundary and [[src/farmbench/runner/dispatcher.ts#invokeTool]] is the tool-invocation boundary. [[scripts/check-architecture.ts#LAYER_ORDER]] encodes the layer order `core < catalog < engine < {tools, runner} < {providers, season} < cli/public` and treats persistence and validity as cross-cutting leaf-only consumers. The gate currently enforces upward-import rules for `engine` sources only: engine files may not import `tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity`, or `cli`. Higher-layer rules are computed for tests but not yet enforced, and the script records the remaining known upward edges as separate refactor work. Seasons add an outer loop around this: [[src/farmbench/season/orchestration.ts#orchestrateSeason]] preflights providers, executes attempts with a hard concurrency cap, and writes sealed manifests, preserving harness failures as evidence while excluding non-rankable attempts from model medians. See [[season-workflows#Season workflows]] for that layer's own lifecycle.

## Module layers

Engine, runner, tools, providers, season, persistence, catalog, and validity each own one concern.

The dependency direction is catalog → engine → tools/runner → providers/season, with persistence below the engine so state writes never import observation views. Cross-layer rules live in [[simulation#Farm state and invariants]] and the architecture gate script.

[[scripts/check-architecture.ts#LAYER_ORDER]] lists nine layers and [[scripts/check-architecture.ts#LAYER_RANKS]] ranks them: `tools` and `runner` share rank 3, `providers` and `season` share rank 4, and `cli` and `public` share rank 5. [[scripts/check-architecture.ts#forbiddenSegmentsFor]] returns the engine's explicit eight-segment denylist for engine files and the table-derived upward rule for every other layer. [[scripts/check-architecture.ts#isForbiddenImport]] also lets node:/bun: builtins through, so platform imports never trip the gate. Key crossing points for callers are [[src/farmbench/engine/facade.ts#createRun]] for run creation, [[src/farmbench/engine/facade.ts#endPhase]] for phase advancement, [[src/farmbench/runner/dispatcher.ts#invokeTool]] for tool calls, and [[src/farmbench/season/orchestration.ts#orchestrateSeason]] for multi-attempt seasons. The engine denylist includes `observe`, so a state transition cannot import the agent-facing observation layer; the dependency points the other way through [[src/farmbench/engine/observe.ts#buildObservation]], which reads an already-settled state.

## Run lifecycle

A run moves from catalog load to creation, interactive phases, persistence, scoring, and archival.

[[src/farmbench/catalog/loader.ts#loadCatalogBundle]] loads the validated bundle once. [[src/farmbench/engine/facade.ts#createRun]] builds the opening [[src/farmbench/engine/state/types.ts#FarmState]] from the catalog and run config. Each agent phase ends in [[src/farmbench/engine/facade.ts#endPhase]], which runs [[src/farmbench/engine/tick.ts#runTick]] and caches via [[src/farmbench/engine/facade.ts#snapshot]]. [[src/farmbench/persistence/run-store.ts#openRunStore]] commits phases, and [[src/farmbench/engine/scoring.ts#scoreFarmRun]] plus [[src/farmbench/persistence/archive.ts#writeRunArchiveManifest]] close out the run.

`createRun` resolves the single-mode config before building the opening state and always stamps it through [[src/farmbench/engine/run-config.ts#applyRunConfigToState]]; for a given seed the forced fields are identical and only weatherSeed varies. `endPhase` drives [[src/farmbench/engine/tick.ts#runTick]], which caches the stateless system set in [[src/farmbench/engine/facade.ts#SYSTEM_SET_CACHE]] under the key `catalog.hash:competitorPresent` — `1` when the catalog supplies competitors, `0` otherwise. [[src/farmbench/engine/systems.ts#createStandardSystems]] and [[src/farmbench/engine/systems.ts#catalogSystemOptions]] derive the set from catalog options; `catalogSystemOptions` accepts a ruleset id but does not use it, and the sole ruleset is `realism_v1`, so ruleset id is not part of the key. The cache holds 16 entries and is cleared wholesale when full. Validation runs on Night close or under `FARMBENCH_VALIDATE=always`.

## Rulesets and comparability

Every run shares one pinned realism system set, one seed-addressed RNG, and one leaderboard.

[[src/farmbench/engine/run-config.ts#RunConfigSelection]] has no ruleset or compounding switch; [[src/farmbench/engine/run-config.ts#resolveRunConfig]] always resolves `rulesetId: 'realism_v1'`. [[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] pins `cellM: 1` with zones and grid on, [[src/farmbench/engine/run-config.ts#resolveLivestockDetail]] defaults to `individual`, and difficulty only changes capital, event frequency and observation fidelity. [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] fixes the single frozen system set and [[src/farmbench/engine/tick.ts#assertSameSystemSet]] rejects added or dropped systems. [[src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection]] is a no-op defensive guard; the leaderboard still rejects cross-season records and duplicate runs.

Every run uses the same single realism mode: 1 m zones and grid, individual livestock detail, and unconditional advanced gates. [[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] pins the spatial settings and [[src/farmbench/engine/run-config.ts#resolveRunConfig]] forces the config; there is no selection flag.

[[src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS]] is `cellM: 1, zonesEnabled: true, gridEnabled: true`; `resolveSpatialConfig` still admits only 1, 5 or 10 metres and `resolveLivestockDetail` accepts `herd`, `cohort` or `individual` but defaults to `individual`. Difficulty tiers change starting capital, parcel quality and event frequency, never physics or scoring.
