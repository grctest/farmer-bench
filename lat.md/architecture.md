# Architecture

FarmBench layers deterministic simulation, agent tooling, persistence, and benchmark orchestration.

The engine owns state transitions, the runner owns agent interaction, providers own model I/O, and season owns multi-attempt evaluation. Persistence and validity cut across all of them. See [[simulation#Simulation core]], [[tools#Agent tools]], [[scoring#Scoring and benchmark]], [[persistence#Persistence]], and [[catalog#Catalogs and run configuration]].

## Module layers

Engine, runner, tools, providers, season, persistence, catalog, and validity each own one concern.

The dependency direction is catalog → engine → tools/runner → providers/season, with persistence below the engine so state writes never import observation views. Cross-layer rules live in [[simulation#Farm state and invariants]] and the architecture gate script.

Key entry points are [[src/farmbench/engine/facade.ts#createRun]] for run creation, [[src/farmbench/engine/facade.ts#endPhase]] for phase advancement, [[src/farmbench/runner/dispatcher.ts#invokeTool]] for tool calls, and [[src/farmbench/season/orchestration.ts#orchestrateSeason]] for multi-attempt seasons.

## Run lifecycle

A run moves from catalog load to creation, interactive phases, persistence, scoring, and archival.

[[src/farmbench/catalog/loader.ts#loadCatalogBundle]] loads the validated bundle once. [[src/farmbench/engine/facade.ts#createRun]] builds the opening [[src/farmbench/engine/state/types.ts#FarmState]] from the catalog and run config. Each agent phase ends in [[src/farmbench/engine/facade.ts#endPhase]], which runs [[src/farmbench/engine/tick.ts#runTick]] and caches via [[src/farmbench/engine/facade.ts#snapshot]]. [[src/farmbench/persistence/run-store.ts#openRunStore]] commits phases, and [[src/farmbench/engine/scoring.ts#scoreFarmRun]] plus [[src/farmbench/persistence/archive.ts#writeRunArchiveManifest]] close out the run.

## Rulesets and comparability

Standard and realism runs share code but never share leaderboards or physics assumptions.

The default `standard` ruleset uses whole-field and herd-level behavior with legacy-identical hashes. The opt-in `realism_v1` ruleset enables sub-field zones, grid truth, and cohort or individual livestock detail. [[src/farmbench/engine/run-config.ts#parseRulesetId]] rejects unknown rulesets, [[src/farmbench/engine/run-config.ts#STANDARD_SPATIAL]] and [[src/farmbench/engine/run-config.ts#REALISM_SPATIAL]] pin spatial defaults, and [[src/farmbench/engine/tick.ts#runTick]] throws on system-set divergence so silent physics changes break loudly instead of skewing scores.
