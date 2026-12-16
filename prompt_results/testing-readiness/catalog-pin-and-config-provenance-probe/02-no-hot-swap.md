# No hot swap

## What the design promises

- `lat.md/catalog.md#Catalog cache`: a fingerprint including per-file content digest invalidates the cache; a fresh rebuild still produces the same canonical content hash.
- `lat.md/state-seams.md#Catalog references`: state is forbidden from embedding catalog objects, so a catalog edit cannot silently change a stored run.

## What the code does (source-verified)

- `catalogFingerprint` hashes `path:mtimeMs:size` plus content per `.json` file under `data/`, so a same-size, same-mtime edit still invalidates.
- A live `FarmRun` holds the loaded `catalog` object; rewriting the JSON on disk does not mutate it. A subsequent `loadCatalogBundle()` returns a new bundle with a new hash, but the running session keeps its own reference.
- `assertNoCatalogReferences` runs at dispatch and commit boundaries, and `detachCatalogReferences` clones any catalog leaf that a productive system (notably events) embedded, preserving canonical bytes.
- `verifyRunManifest` and `restoreRun` compare the stored hash against the currently loaded catalog, so a swapped file is detected before a replay/verification can trust it.
- The replay CLI (`src/farmbench/cli/commands/replay.ts`) reads persisted snapshots through the run store and does not re-price from the catalog; `verify-run` loads the catalog and checks the manifest hash, which is where a swap becomes visible.

## Verdict

PASS. Mid-season swap cannot reprice the live run, and replay/verification detects the mismatch.
