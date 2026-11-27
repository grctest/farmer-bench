# Stage 1 — Orientation

**Design claim.** `lat.md/state-seams.md#Catalog references`: state is forbidden from embedding catalog objects so a catalog edit cannot silently rewrite a stored run; `lat.md/catalog-domains.md`: catalogs are the data contract.

**Source-verified state/observation.**
- `buildObservation` (`engine/observe.ts:2280`) surfaces operational state (fields, herds, work orders, finance) but has no view that distinguishes a *stored id* from a *catalog definition*. `lat.md/state-model.md#Core and extensions` documents that `FarmState` stores ids and keys; there is no `get_catalog_binding` tool in `tools/registry/**`.
- The facade exposes the binding: `FarmRun.catalogHash` (`engine/facade.ts:190`) and `snapshot(run).stateHash` (`:385-393`), and `restoreRun` checks `options.catalogHash !== catalog.hash` (`facade.ts:229-233`), but these are not surfaced in `Observation`.
- Enabling tools resolve correctly: `tools/input-schema-fallbacks.ts` supplies handler keys so the agent's calls reach the same handlers regardless of spelling; notices carry `enablingTool` hints.

**What works.** State shapes are id-based by construction (`src/farmbench/engine/state/types.ts`, seam modules documented in `lat.md/state-seams.md`), so the agent's normal actions copy ids, not objects.

**What is broken/missing.** The agent cannot observe the catalog hash or which state fields are catalog references, so it cannot independently confirm stage 5's "catalog edit did not change my run" from inside a season.

**Fix.** Add `get_catalog_binding` returning `{catalogHash, stateHash, catalogObjectRefs: sharedCatalogReferences(state, catalog).length}` and an `integrity` block in `Observation` carrying `catalogHash`.

**Evidence class:** source-verified. No runtime probe run.
