# Step 5 — Navigation reachability

`lat.md/navigation.md` now opens with an explicit hop-based navigation contract (`:9`) and contains 11 distinct narrow source-symbol links, including `facade.ts#endPhase`, `tick.ts#runTick` / `#CANONICAL_SYSTEM_ORDER`, `scoring.ts#scoreFarmRun`, `orchestration.ts#orchestrateSeason`, `registry.ts#TOOL_REGISTRY`, `dispatcher.ts#invokeTool`, `run-store.ts#openRunStore`, `providers/session.ts#runProviderDay`, and `catalog/loader.ts#loadCatalogBundle`. [source-verified]

## Remaining one-hop gaps

The following symbols are named in prose or in other sections but are not reachable as a narrow link from a task-family paragraph: [source-verified]

- `facade.ts#snapshot` — run-lifecycle family; add beside `endPhase` / `runTick`.
- `tick.ts#assertSameSystemSet` — mentioned in prose at `navigation.md:19` but not linked.
- `validity/gates.ts#evaluateValidityGates` — benchmark/validity family.
- `dispatcher.ts#invokeToolCore`, `tool-codes.ts#canonicalToolCode` — tool family.

## Fix

Add the five narrow links to their existing task-family paragraphs; do not create new sections and do not renumber the file. [proposed, not applied]
