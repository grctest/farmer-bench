# Stage 4 — Future-store probe

Question: open a store newer than `MIGRATIONS`' latest version; is it rejected rather than silently accepted?

## What works

- The writable branch rejects a newer schema with `RangeError` *before* `PRAGMA journal_mode = WAL`, which would otherwise rewrite the header and create `-wal`/`-shm` side files on a store this build cannot understand (`run-store.ts` lines 318–326; `assertSupportedSchemaVersion` lines 883–893).
- The read-only branch calls `assertCurrentSchema`, which rejects both newer and older versions (lines 895–912).
- On any rejection the handle is closed (and the statement cache finalized) before the error is rethrown, with cleanup failures aggregated (lines 327–338).

## What is broken or missing

- Nothing; the future-store probe is fail-closed on both paths.

## Evidence

- Source-verified: `run-store.ts` lines 303–340, 883–912.
