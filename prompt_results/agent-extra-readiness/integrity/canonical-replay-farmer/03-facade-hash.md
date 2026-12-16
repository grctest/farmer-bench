# Stage 3 — Facade hash

Question: trace `stateHash` and confirm it delegates to the canonical hash rather than a divergent path.

## What works

- `src/farmbench/engine/facade.ts#stateHash` is literally `return canonicalHash(state);` with the comment "Hashes the current canonical state without a stale identity cache" (source-verified, lines 442–448).
- `writeRunManifest` uses the same `canonicalHash(state)` for the manifest's `stateHash`, and `snapshot-storage.ts#writeSnapshotImpl` uses `sha256HexUtf8(canonicalStringify(state))` - same serializer, raw-byte digest - so the three agree on content.

## What is broken or missing

- `lat.md/persistence.md` says "`stateHash` delegates to `canonicalHashCached`", but the code calls the uncached `canonicalHash` (and `lat.md/design-decisions.md#Immutable state` says uncached). Documentation drift only; the uncached path is the conservative one (F1).

## Evidence

- Source-verified: `facade.ts` lines 442–448; `run-manifest.ts#writeRunManifest`; `snapshot-storage.ts#writeSnapshotImpl`. Committed-artifact: `lat.md/persistence.md`.
