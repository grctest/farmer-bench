# Stage 1 - Orientation

**Question:** do observation tools surface stored catalog ids distinctly from catalog definitions?

## What works

- The run object keeps the catalog and the state apart: `FarmRun` has `state` and `catalog`/`catalogHash` as separate fields (`src/farmbench/engine/facade.ts` lines 117-124). State never carries the bundle.
- `buildObservation(state, options)` is a state-only projection (`src/farmbench/engine/observe.ts` lines 4013-4019); `buildObservationContext(state, options)` (`observe-views.ts` lines 4494-4497) and `v6ObservationViews(state, seed)` (`observe.ts` line 221) also take no catalog. The observation therefore cannot hand the agent a catalog row as if it were state.
- Catalog lookups happen at read time from the tool context: `ToolInvocationContext.catalog` (`src/farmbench/tools/registry-types.ts` line 47) is populated from `session.run.catalog` (`src/farmbench/runner/dispatcher.ts` line 1538). A tool resolves an id (crop, product, machine) against the bundle without storing the resolved object.
- State seam modules hold no catalog row types. A grep of `src/farmbench/engine/state/**` for every type exported by `catalog/schemas.ts` finds only `opening-scenarios.ts` (uses `LoadedCatalogBundle` to build the opening) and `invariants.ts` (reads grain-handling JSON for validation), never a state field typed as a catalog row.
- `get_observation` (`src/farmbench/tools/registry/observe.ts` lines 312-360) returns the observation plus evidence status and rumours. `input-schema-fallbacks` is the argument-schema surface (`toolArgSchema`, `fallbackArgKeysFor`), not a data channel; it contains no catalog rows.

## What is broken or missing for an AI agent

- **No catalog identity in the observation (F5).** The agent sees ids such as `productId`, `cropId`, `machineId`, but never the run's `catalogHash` or catalog provenance. It cannot tell which catalog version its ids are being resolved against, which is exactly the question a catalog-edit session needs to answer. The operator UI gets `catalogHash` (`sessions/manager.ts` line 677); the agent does not.
- The observation's `catalogues` view is engine code constants (for example `BENEFICIAL_PROFILES`, `observe.ts` lines 363-374), not the loaded JSON catalog. That is fine for gameplay, but it means the word "catalogues" in the observation does not mean "the catalog this run is pinned to"; an agent could over-read it.

## How to fix

- Add a compact `catalogIdentity` block to the opening observation (or a read-only `get_run_status` tool) carrying the short bundle hash and provenance id, sourced from `FarmRun.catalogHash` and `catalog.provenance`.
- Keep returning ids only for state records; do not inline catalog rows.

## Evidence

- Source-verified: `facade.ts` (FarmRun), `observe.ts` (`buildObservation`, `v6ObservationViews`), `observe-views.ts` (`buildObservationContext`), `dispatcher.ts` line 1538, `registry-types.ts` line 47.
- Docs-verified: `lat.md/state-seams.md#Catalog references` (state is forbidden from embedding catalog objects); `lat.md/state-model.md` (FarmState is a stable core plus extensions).
