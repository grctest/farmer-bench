# Pin at creation

## What the design promises

- `lat.md/catalog.md#Catalog bundle`: `hashCatalogBundle` pins the exact data a run started from; `restoreRun` refuses a snapshot whose stored hash differs from the loaded catalog.
- `lat.md/provenance-integrity.md#Manifest and result sealing`: provenance binds catalog and rules hashes.

## What the code does (source-verified)

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` loads/validates the bundle and `#hashCatalogBundle` canonicalizes every table into one content hash. The process cache is keyed by a fingerprint of sorted path, mtime, size and content per JSON file, and reconciles a cached bundle against its stored hash before reuse (`lat.md/catalog.md#Catalog cache`).
- `src/farmbench/engine/facade.ts#createRun` resolves the catalog once (`options.catalog ?? loadCatalogBundle()`), builds the opening state and returns a `FarmRun` carrying `catalog` and `catalogHash: catalog.hash` (223, 283).
- `src/farmbench/engine/facade.ts#restoreRun` (258-290) throws `TypeError('run snapshot catalog hash does not match loaded catalog')` when `options.catalogHash !== catalog.hash`, and re-checks `assertNoCatalogReferences` before and after cloning.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` compares the manifest's `catalogHash` with the caller's catalog hash and the state hash with `canonicalHash(state)`.

## Verdict

PASS. The pin is content-addressed and enforced at both restore and verification.
