# Stage 4 — Guard invocation

Question: trace `assertNoCatalogReferences`; is it actually called on commit and reload?

## What works

- Live callers (grep, source-verified): `src/farmbench/engine/facade.ts` lines 219 (`createRun`), 269 and 279 (`restoreRun`, before and after the structuredClone), 303 (`snapshot`), 345 (after `detachCatalogReferences` in `endPhase`), 383 (`applyFieldZones`); and `src/farmbench/runner/dispatcher.ts` lines 417 (session creation) and 1625 (every tool commit whose state changed).
- The restore path deliberately checks *before* cloning so a shared reference is not hidden by the clone (documented at `facade.ts#restoreRun`).
- A violation throws a `TypeError`; the dispatcher converts it to a rejected `VALIDATION_ERROR` envelope with `INVARIANT_VIOLATION`.

## What is broken or missing

- Persisted snapshot reads do not call it (`snapshot-storage.ts#parseSnapshotRow`), because it needs the catalog bundle; a JSON-decoded state cannot share identity with a live catalog object, so this is structurally safe rather than a gap (F2).

## Evidence

- Source-verified: `facade.ts`; `dispatcher.ts`; `snapshot-storage.ts`.
