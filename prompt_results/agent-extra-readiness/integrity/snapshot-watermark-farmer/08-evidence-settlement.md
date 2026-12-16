# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show cursors advancing once, or can rollback or replay rescan drop records?

## What works

- The commit transaction, the watermark reset on rollback and the content-addressed insert together make cursor advancement exactly-once and replay lossless by construction.
- `verify-run` re-checks the stored state, manifest and archive, so an operator can validate the final artifact.

## What is broken or missing

- No committed rollback/replay probe records the behaviour end to end; the reasoning is source-verified only. A runtime probe was not possible here: the Bun runtime is not installed in this environment.

## Evidence

- Source-verified: `run-store.ts#commitPhaseImpl`, `#truncateRunAfterImpl`; `snapshot-storage.ts#persistLedgerAndEvents`.
