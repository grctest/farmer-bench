# Path 1: pin at creation

Objective 1 - `createRun` records the catalog hash and refuses a mismatched
hash at open.

## Intended behaviour

`lat.md/catalog-loaders.md` and `lat.md/architecture.md` (Run lifecycle): the
catalog is loaded once, validated, and content-hashed; the run carries that
hash. `lat.md/provenance-integrity.md` (Cross-linking): provenance ties
catalog, rules, scoring, engine build and model settings to one result.

## Source evidence

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` (202-419) loads every
  shipped catalog, validates cross-references, and attaches
  `hash: hashCatalogBundle(bundle)` (415-416).
- `src/farmbench/catalog/loader.ts#hashCatalogBundle` (421-456) folds every
  catalog domain plus `hashCatalogProvenance()` into one `canonicalHash`, so a
  changed constant changes the hash.
- The process cache is fingerprint-checked on every load
  (`catalogFingerprint`, 163-180: sorted path + mtime + size + content digest),
  so a changed file invalidates the cache even in a live process.
- `src/farmbench/engine/facade.ts#createRun` (146-228) resolves the config from
  the catalog (151-189), builds and stamps state (190-196), and returns
  `catalogHash: catalog.hash` (221-227).
- `src/farmbench/persistence/run-manager.ts#createManagedRun` stores it in
  `run_meta.catalog_hash` (`run-store.ts:328-347`, insert at 330-346).
- `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (53-74) stores
  `catalogHash` in `manifest.json`; `#verifyRunManifest` (77-135) re-compares it.

## Assessment

Recording: **pass** - the hash is content-derived and stored in three places
(store meta, manifest, result provenance).

Refusing at open: **partial**. `src/farmbench/engine/facade.ts#restoreRun`
(260-288) does refuse - `if (options.catalogHash !== catalog.hash) throw new
TypeError(...)` (262-266) - but `restoreRun` has no caller outside the facade
(grep over `src`). The open paths that are actually used (`openRunStore` /
`readRun`, `run-store.ts:271-395`) do not know about any catalog, and the
session constructors that follow them do not compare the pin (see
[02-no-hot-swap.md](02-no-hot-swap.md)).

Runtime not re-probed.
