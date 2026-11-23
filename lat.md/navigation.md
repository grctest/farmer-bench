# Navigation guide

Start here when changing a subsystem: this maps common tasks to the docs and source entry points to read first.

Follow the linked docs before editing; they name the invariants and sync obligations that tests enforce. See [[architecture#Module layers]] for the dependency rules. For the current state of the error, boundary, gate, and API hardening work, start with [[code-quality-improvements]].

## Simulation and state

Changing ticks, clocks, or state shapes starts in the engine facade and tick ordering.

Read [[simulation]] and [[state-model]] first, then open [[src/farmbench/engine/facade.ts#endPhase]] and [[src/farmbench/engine/tick.ts#runTick]]. Any state seam change also requires [[invariants]] and [[state-seams]] updates.

## Tools and agent behavior

Changing tools or dispatch starts in the registry and dispatcher.

Read [[tools]], [[tool-domains]], and [[runner-internals]], then open [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] and [[src/farmbench/runner/dispatcher.ts#invokeTool]]. Tool groups are listed in [[tool-catalog]] and [[tool-plumbing]].

## Scoring, seasons, and validity

Changing scores, manifests, or publication rules touches several layers.

Read [[scoring]], [[season-workflows]], and [[validity]], then open [[src/farmbench/engine/scoring.ts#scoreFarmRun]] and [[src/farmbench/season/orchestration.ts#orchestrateSeason]]. Sealing and integrity rules live in [[provenance-integrity]] and [[validity-evidence]].

## Domain systems

Changing agronomy, animals, finance, or markets starts with the domain doc.

Read [[crops]] and [[crop-operations]] for plants, [[livestock]] and [[livestock-systems]] for animals, [[finance]] and [[finance-night]] for money, and [[events-markets]] plus [[marketing-channels]] for prices. [[scheduler]] explains how field work is executed.

## Persistence and providers

Changing storage, replay, or model I/O starts in these boundary modules.

Read [[persistence]], [[persistence-formats]], and [[provenance-integrity]] for storage, then open [[src/farmbench/persistence/run-store.ts#openRunStore]]. For model I/O read [[providers]] and open [[src/farmbench/providers/session.ts#runProviderDay]].

## Data and configuration

Changing catalogs or run configuration starts in the loaders and run config.

Read [[catalog]], [[catalog-domains]], and [[catalog-loaders]], then open [[src/farmbench/catalog/loader.ts#loadCatalogBundle]] and [[src/farmbench/engine/run-config.ts#resolveRunConfig]]. Ruleset and comparability rules are in [[architecture#Rulesets and comparability]].
