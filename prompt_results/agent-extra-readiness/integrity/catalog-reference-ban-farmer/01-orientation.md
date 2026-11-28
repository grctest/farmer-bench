# Stage 1 — Orientation

`lat.md/state-seams.md#Catalog references` states that state stores copied catalog ids, not live objects; `lat.md/catalog-domains.md#Registers and realism data` describes the bundled registers.

**What works (`source-verified`).** `src/farmbench/engine/observe.ts#buildObservation` exposes ids for field work, inventory and work orders; enabling tools resolve via `src/farmbench/tools/input-schema-fallbacks.ts`, so the persona can act.

**What is broken/missing (`source-verified`).** `Observation` has no catalog hash or reference-count field; no `get_catalog_binding` tool is registered. `bundle.hash` (`src/farmbench/catalog/loader.ts:359`) and `sharedCatalogReferences` (`catalog-reference.ts:48-55`) are API-only. The agent cannot distinguish a stored id from a catalog definition or observe the binding. See F3.

**Fix.** Register `get_catalog_binding` returning `{catalogHash, stateHash, catalogObjectRefs}` and add `catalogHash` to `Observation`. See F3 in `findings-and-fixes.md`.
