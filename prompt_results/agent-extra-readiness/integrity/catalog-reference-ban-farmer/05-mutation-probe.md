# Stage 5 — Mutation probe

## Question

If a catalog register is edited between sessions, does a stored run's behavior change — and can a held reference silently mutate it?

## Intended contract (docs)

`lat.md/state-seams.md#Catalog references:33` promises "a catalog edit cannot silently change a stored run." `lat.md/catalog.md#Catalog bundle:11` says bundle hashing pins the exact data every run started from so edits are visible in provenance and comparability. The persona does not hand-edit state or inject objects; it edits the catalog only.

## What works

- A register edit is visible in bundle identity: product `straw-bedding` base price `12 → 1000011` changed the hash `22b2ffe4… → 2bfecfc4…`, and a rehashed edited bundle (`edited.hash = hashCatalogBundle(edited)`) restores cleanly through `restoreRun` when called directly: `restoreSucceeded: true`, `stateHashSame: true`, `idsSame: true`. The stored `productId` strings and state hash are unaffected by the price edit itself.
- The hash-mismatch branch does throw when the catalog hash argument disagrees with `catalog.hash` (`TypeError: run snapshot catalog hash does not match loaded catalog`), so the helper is not inert when invoked.

## What is broken or missing for an AI agent

- **The catalog array alias silently mutates stored state.** Probe sequence: advance 200 seed-1 phases → `state.events[0].affectedSystems === catalog.events.events[23].affected_systems` (one shared object) → edit only the catalog side with `catEvent.affected_systems.push('__CATALOG_EDIT_INJECTED__')`. Result: `state.events[0].affectedSystems` became `['apiary','livestock','agronomy','__CATALOG_EDIT_INJECTED__']` with no tool call, and the marker appears in `state.events[0]`'s serialized statement (`events.ts:316` builds `affected systems: ${event.affectedSystems.join(', ')}`).
- **The mutation is invisible to the runtime hash.** `stateHash(state)` stayed `b28cddf2…` while a fresh `canonicalHash(state)` became `3c418b2a…` because `src/farmbench/engine/facade.ts#stateHash:328-330` uses the identity-keyed `canonicalHashCached` (`SNAPSHOT_CACHE`/`NAV_CACHE` identity pattern, `facade.ts:34,312-324`). A hash-valid snapshot therefore does not prove byte-valid state after an in-place catalog edit.
- **The guard would have caught it but is never called** (stage 4). `assertNoCatalogReferences` on the 200-tick state throws `TypeError: farm state embeds 1 catalog object reference(s)`.
- The `get_input_market` probe showed no output change from a product-price edit (`toolBefore` and `toolAfter` both `{"available":0,"discountCents":0}`), i.e. not every catalog register is live on every tool path — but the event alias is unambiguously live.

## Fix

1. Apply the stage-3 fix (`affectedSystems: [...definition.affected_systems]`) so a catalog edit cannot reach state at all.
2. Wire `assertNoCatalogReferences` into the commit boundary (stage 4) so any future alias fails before persistence.
3. Make `stateHash` compute a fresh canonical hash at commit/snapshot boundaries (or invalidate `canonicalHashCached` when catalog data changes), so provenance hashes reflect post-edit state.
4. Add a seed-1 regression probe that edits a catalog array in place after mid-season and asserts both `sharedCatalogReferences(...) === []` and `stateHash(state) === canonicalHash(state)`.

## Evidence citations

`src/farmbench/engine/events.ts#createEventSystem:137`, `#event statement:314-316`; `src/farmbench/engine/facade.ts#stateHash:328-330`, `#restoreRun:195-219`; `src/farmbench/core/canonical.ts#canonicalHashCached`; `--seed 1` probes `silentMutation.before/after`, `mutationFixed.*`, `hashCache.*`, `observable.eventStatementUsesAffectedSystems`.
