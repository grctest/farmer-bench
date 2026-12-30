# 05 — Manifest sealing: does `verifyRunManifest` verify the sealed artifact?

## Contract

`lat.md/persistence.md#Manifests and archives`: `writeRunManifest` seals identity; `verifyRunManifest` "re-checks state and catalog hashes plus provenance on read", returns false for missing/malformed JSON, and surfaces I/O errors. `lat.md/provenance-integrity.md` says `writeRunManifest`/`verifyRunManifest` use `canonicalHash(state)`.

## Source trace

- `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (`run-manifest.ts:88-105`) writes `stateHash: canonicalHash(state)` (`:97`), `catalogHash`, clock-derived `createdAt: manifestTimestampFromClock(state)`, plus provenance labels.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (`run-manifest.ts:112-176`):
  - calls `assertStateInvariants(state)` first (`:119`) and returns `false` on failure;
  - shape-checks via `isRunManifest` (`:42-60`);
  - compares `manifest.runId`, `manifest.stateHash === canonicalHash(state)` (`:154`), `manifest.catalogHash`, and provenance;
  - returns `false` on `SyntaxError`, `INVALID_PERSISTED_DATA`, `ENOENT`/`ENOTDIR`; rethrows other I/O errors.
- Live callers: `run-manager.ts:321` (reconcile), `cli/commands/verify-run.ts:37`, Elysia `routes/runs.ts:228,1035`.

## Probe evidence (`runtime-probed`, seed 1)

| Case | Result |
|---|---|
| Valid manifest verifies | `true` |
| Rewrite manifest twice | byte-identical; `createdAt 2026-03-02T06:00:00.000Z` equals `manifestTimestampFromClock` |
| Wrong `runId` | `false` |
| Wrong `catalogHash` | `false` |
| State cash mutated after sealing | `false` |
| `manifest.stateHash` rewritten | `false` |
| Manifest file missing | `false` |
| Malformed JSON | `false` |
| `createdAt` rewritten to 1999 | **`true`** (finding F3) |

## What works / what is broken

- **Works:** identity, state hash, catalog hash, provenance and invariant validity are all re-derived on read; tampering with the scored fields fails closed.
- **Broken (low):** `createdAt` is shape-checked but never re-derived, so a manifest timestamp can be edited post-seal without failing verification (F3).
- **Note:** invariant failures collapse to `false` (no typed error), but the `verify-run` CLI separately calls `assertStateInvariants` first (`cli/commands/verify-run.ts:29-33`) and prints the message, so the operator path still explains why.

## Fix

Bind `createdAt` in `verifyRunManifest` (compare with `manifestTimestampFromClock(state)`), with an explicit legacy allowance if older wall-clock manifests must stay readable. Add a companion unit test in `tests/unit/persistence/run-manifest.test.ts`.

