# Stage 6 — Serialization

Does a serialized/reloaded snapshot contain ids, not embedded catalog objects?

**What works (`source-verified`).** `src/farmbench/engine/facade.ts#restoreRun` (`:223-250`) deep-isolates with `structuredClone`, checks references before cloning (`:236`) and after (`:246`), and rejects a catalog hash mismatch (`:229`). `writeSnapshotImpl` (`snapshot-storage.ts:62-107`) canonicalizes state once for JSON + hash; `assertNoCatalogReferences` at `facade.ts:274,316-322` covers commit/tick boundaries. `lat.md/state-model.md` documents serialization/reload.

**What is broken/missing (`source-verified`).** `parseSnapshotRow` (`snapshot-storage.ts:328-350`) verifies only `state_hash` and invariants; the catalog hash is checked in `restoreRun` and `verifyRunManifest` (`run-manifest.ts:112`), not per snapshot row. A raw snapshot reader cannot detect the bundle version (F4).

**Fix.** Persist `catalog_hash` per snapshot row (migration) and compare it in `parseSnapshotRow`. See F4 in `findings-and-fixes.md`.
