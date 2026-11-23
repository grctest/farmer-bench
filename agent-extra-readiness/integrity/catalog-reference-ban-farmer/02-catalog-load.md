# Stage 2 — Catalog load

## Question

Does a catalog bundle have a stable identity independent of state, and is that identity actually used to bind a run to a bundle version?

## Intended contract (docs)

`lat.md/catalog.md#Catalog bundle:7-11` says `loadCatalogBundle` assembles every domain table, `buildCatalogBundle` validates, and `hashCatalogBundle` computes a content hash that pins the exact data every run started from. `lat.md/catalog.md#Catalog cache:19-23` says `{ fresh: true }` bypasses the cache while preserving the same content hash. `lat.md/provenance-integrity.md#Cross-linking:31-34` says catalog, rules, scoring, and model settings are tied to one result.

## What works

- `src/farmbench/catalog/loader.ts#hashCatalogBundle:337-371` hashes an explicit, fixed list of 30 domain tables with `canonicalHash`, so the digest is independent of object key insertion order and of run state.
- Seed-1 probe: `catalog check` → `catalogHash: 22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb`; two independent loads agree (`hashStableAcrossFreshLoad: true`); reversing every plain-object key order preserves the hash (`hashStableAcrossKeyReorder: true`).
- Editing a register changes the hash: renaming `crops.crops[0].name` and changing `products.products[0].base_price.amount_cents` both produced different digests. The product-price edit changed the hash from `22b2ffe4…` to `2bfecfc4…`.
- The hash is recorded in real provenance structures: `src/farmbench/engine/facade.ts#createRun:158` sets `catalogHash: catalog.hash`; `src/farmbench/persistence/run-store.ts:359,379` stores and returns `catalog_hash`; `src/farmbench/persistence/run-manifest.ts:103` re-checks `manifest.catalogHash`; `src/farmbench/runner/results.ts:532` binds it into result provenance; `scripts/catalog_lint.ts` exposes it via `catalog check`.

## What is broken or missing for an AI agent

- **The hash is recorded but not enforced on the normal reload path.** The only equality check is inside `src/farmbench/engine/facade.ts#restoreRun:197-201` (`options.catalogHash !== catalog.hash` → throw). The whole-repo search for `restoreRun` finds only the definition, two public barrel re-exports (`public/engine.ts:769`, `public/engine-core.ts:72`), and tests — no production caller. `run-store.ts#readLatestSnapshot:371-384` returns `meta.catalogHash` as metadata but never loads a catalog to compare it. `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76` takes no catalog argument at all.
- **The recorded hash can go stale while the run is live.** `FarmRun` holds the catalog object itself (`facade.ts:64`). In the seed-1 probe, mutating `run.catalog.crops…gdd.to_maturity_c_days` in place changed `hashCatalogBundle(run.catalog)` from `22b2ffe4…` to `3633f99c…` while `run.catalogHash` stayed `22b2ffe4…` (`recordedCatalogHashStale: true`). No production code recomputes or re-checks it.
- **The agent cannot act on the hash:** it is absent from observation and tools (stage 1).

## Fix

1. Call `restoreRun` (or an equivalent `assertCatalogHash(run.catalogHash, catalog.hash)`) at the persistence read boundary in `run-store.ts#readLatestSnapshot` and `snapshot-storage.ts#readSnapshotImpl`, passing the loaded catalog and the stored `catalog_hash`.
2. Make `endPhase` (`facade.ts:232`) recompute `hashCatalogBundle(run.catalog)` when catalog data can change mid-process, and fail closed on divergence instead of carrying a stale `catalogHash`.
3. Surface the hash through the stage-1 `get_catalog_version` tool so the persona can compare it before a cross-session resume.

## Evidence citations

`src/farmbench/catalog/loader.ts#hashCatalogBundle:337-371`; `src/farmbench/engine/facade.ts#createRun:90,158`, `#restoreRun:195-219`; `src/farmbench/persistence/run-store.ts:359,371-384`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76`; `--seed 1` probe fields `catalogIdentity.*`, `mutationFixed.baseHash/editedHash`, `liveObject.recordedCatalogHashStale`.
