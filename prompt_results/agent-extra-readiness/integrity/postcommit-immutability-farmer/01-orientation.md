# Stage 1 — Orientation

Question: do observation tools surface committed rows and their integrity metadata before any mutation?

## What works

- The `RunStoreReader` interface publishes `readLedgerEvidence`, `readEventEvidence` and `listEventEvidenceWithSeq`, all of which verify each row's digest on read (`src/farmbench/persistence/run-store.ts` lines 178–182; `snapshot-storage.ts#readLedgerRows`/`#readEventRows`).
- The CLI `verify-run` command re-checks the state hub, manifest and archive (`src/farmbench/cli/commands/verify-run.ts`), and replay/timeline commands read the committed rows.
- The observation exposes posting/notice summaries with ids, so an agent can see committed rows.

## What is broken or missing

- Row hashes are not exposed to the agent in the observation (only the verified payloads); integrity metadata is operator-facing. Minor.

## Evidence

- Source-verified: `run-store.ts` lines 178–182; `snapshot-storage.ts` lines 270–300.
