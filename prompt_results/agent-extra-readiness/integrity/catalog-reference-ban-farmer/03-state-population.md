# Stage 3 — State population

**Design claim.** `lat.md/state-seams.md#Catalog references`: tools that copy catalog data into state store only ids, never object references; `detachCatalogReferences` clones leaves at the commit boundary.

**Source-verified implementation.** `src/farmbench/engine/state/catalog-reference.ts`:
- `collectObjectReferences` (`:5-32`) walks arrays, Maps, Sets and plain object values by identity, deduplicating in a `Set`;
- `catalogObjectSet` (`:38-45`) caches the catalog's object graph in a `WeakMap` keyed by bundle identity;
- `sharedCatalogReferences` (`:48-55`) intersects state and catalog object sets;
- `detachCatalogReferences` (`:76-132`) replaces any shared object with `structuredClone`, recursively over arrays/Maps/Sets/plain objects, preserving canonical bytes while making state self-contained.

`engine/facade.ts#endPhase` wraps the tick result in `detachCatalogReferences(runTick(...), run.catalog)` at `:316-321` and then asserts the guard at `:322`. `createRun` calls `assertStateInvariants` and `assertNoCatalogReferences` at `:185-186`.

**Live callers of `detachCatalogReferences`.** Only `facade.ts:316` (grep confirms a single site). It is a commit-boundary detacher, not a general helper.

**What works.** Productive systems (notably events) can build records from catalog leaves; the tick detaches them so the persisted state holds clones. Storage remains id-based for the rest of state.

**What is broken/missing.** The guard/detacher operate on **object identity** against the currently loaded bundle. If a state object came from a *different* instance of the same catalog (e.g. after `clearCatalogCache` + reload in tests, or a second bundle loaded from a different data dir), it would not be in the WeakMap set and would pass as a normal plain object. `detachCatalogReferences` would likewise not clone it. There is no structural (shape-based) check.

**Fix.** After the identity check, add a structural scan that rejects state objects whose keys match a catalog table row shape outside whitelisted state fields, or always serialize+parse state at the commit boundary (`structuredClone` already does this in `restoreRun`, but not in `endPhase`).

**Evidence class:** source-verified. No runtime probe run.
