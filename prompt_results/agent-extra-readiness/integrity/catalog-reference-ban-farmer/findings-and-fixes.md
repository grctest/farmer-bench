# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — MEDIUM: the value-equality heuristic can reject a legitimate state record

- Where: `src/farmbench/engine/state/catalog-reference.ts#isCatalogObject` (lines 99–108) flags an object when its identity is in the catalog graph **or** its scalar fingerprint matches **or** its row content hash matches; `#assertNoCatalogReferences` runs at the dispatcher commit (`dispatcher.ts` line 1625) without a detach step.
- Why it matters: a handler that builds a plain record with the same field values as a catalog row (e.g. copying a product's price/name into a state record) is rejected with `INVARIANT_VIOLATION` although it holds no reference. Only `endPhase` detaches (`facade.ts` lines 339–345).
- Fix: call `detachCatalogReferences` before the assert in the dispatcher commit (as `endPhase` does), or restrict the commit-time assert to identity and reserve the content heuristic for the phase boundary; either way report the matching basis in the error.

## F2 — LOW: persisted reads rely on structural safety rather than the guard

- Where: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` does not call `assertNoCatalogReferences`.
- Why it matters: JSON decoding cannot preserve object identity, so a held reference cannot survive persistence; the omission is correct but implicit.
- Fix: document on `parseSnapshotRow` that decoded state is reference-free by construction (or pass the catalog in verify paths that already load it).

## F3 — LOW: no committed catalog-edit probe
- Where: no artifact runs a season, edits a register, and re-restores.
- Fix: add a scripted probe asserting `restoreRun` throws on a changed catalog hash and that a same-hash reload produces the identical state hash.

## F4 — LOW: `detachCatalogReferences` runs only at phase boundaries
- Where: `facade.ts#endPhase`; the dispatcher asserts instead of detaching.
- Fix: same as F1 - one boundary policy for tool commits.

## Verdict

The no-live-reference rule is enforced on every boundary, and a catalog edit cannot silently mutate a stored run; the residual issue is a fail-closed false positive at tool commits.
