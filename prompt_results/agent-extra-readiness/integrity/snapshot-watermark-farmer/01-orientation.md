# Stage 1 — Orientation

Question: do observation tools surface current watermark/cursor values before a commit?

## What works

- The store's `RunStoreReader` exposes day-log/snapshot/transcript reads and `get_run_store`-style evidence; replay and timeline commands consume committed rows (`lat.md/cli-and-operations.md#Replay and reporting`).
- `checkpointRun` returns the day-log/snapshot/transcript ids for a later `truncateRunAfter` (`src/farmbench/persistence/run-store.ts` lines 152–171).

## What is broken or missing

- Posting/event watermarks are not agent-visible; they are internal cursors. That is appropriate, but it means an agent cannot observe cursor drift directly - only through replay results.

## Evidence

- Source-verified: `run-store.ts` lines 152–183.
