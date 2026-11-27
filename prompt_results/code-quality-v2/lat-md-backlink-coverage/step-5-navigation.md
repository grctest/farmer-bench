# Step 5 — Navigation reachability

`lat.md/navigation.md` is the task-to-module entry point; a subsystem is "reachable" when a future agent can get from a task description to the exact source symbol via its links.

## Current coverage (source-verified)

| Task family | Navigation section | First source symbols named |
|---|---|---|
| Simulation / state | `navigation.md#Simulation and state` (:11-19) | `facade.ts#endPhase`, `tick.ts#runTick`, `tick.ts#CANONICAL_SYSTEM_ORDER` |
| Tools / agent behavior | `navigation.md#Tools and agent behavior` (:21-29) | `registry.ts#TOOL_REGISTRY`, `dispatcher.ts#invokeTool` |
| Scoring / seasons / validity | `navigation.md#Scoring, seasons, and validity` (:31-39) | `scoring.ts#scoreFarmRun`, `orchestration.ts#orchestrateSeason` |
| Domain systems | `navigation.md#Domain systems` (:41-49) | domain docs only (no direct symbol link) |
| Persistence / providers | `navigation.md#Persistence and providers` (:51-59) | `run-store.ts#openRunStore`, `session.ts#runProviderDay` |
| Data / configuration | `navigation.md#Data and configuration` (:61-69) | `loader.ts#loadCatalogBundle`, `run-config.ts#resolveRunConfig` |

## Gap

The anchors `facade.ts#snapshot`, `tick.ts#assertSameSystemSet`, `dispatcher.ts#invokeToolCore`, `dispatcher.ts#isSuccessfulEnvelope`/`#isFailedEnvelope`, `scoring.ts#terminalLiquidationBeatsHolding`, `validity/gates.ts#evaluateValidityGates` and `tool-codes.ts#canonicalToolCode` are described in domain/graph prose but are **not** first-hop links from `navigation.md`. An agent starting from "why is my snapshot hash stale?" or "which gate blocks publication?" must hop through `design-decisions`, `scoring` or `error-model` first.

## Proposed navigation edits (text only, not applied)

- In `navigation.md#Scoring, seasons, and validity`, add `evaluateValidityGates` as the first symbol for "publication rules" and keep `scoreFarmRun`/`orchestrateSeason` for scoring/season.
- In `navigation.md#Simulation and state`, add `facade.ts#snapshot` beside `endPhase` and `tick.ts#assertSameSystemSet` beside `runTick`.
- In `navigation.md#Tools and agent behavior`, add `dispatcher.ts#invokeToolCore` for guard-order/round-limit work and `tool-codes.ts#canonicalToolCode` for result-code work.
- Do **not** add a new top-level navigation section; the existing six families already cover every subsystem named in `lat.md/lat.md`.
