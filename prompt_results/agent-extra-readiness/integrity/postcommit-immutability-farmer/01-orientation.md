# Stage 1 - Orientation

Do observation tools surface committed rows and their integrity metadata before any mutation?

## What works

- `get_observation` (`src/farmbench/tools/registry/observe.ts:337`, built by `observe.ts:3336`) exposes the clock, ledger summary, notices and events derived from committed state, so the agent sees what has been committed before acting.
- The `RunStore` reader slice exposes verified normalized rows: `readLedgerRows`/`readEventRows` (`run-store.ts:579-582`) verify per-row digests before returning anything.
- `snapshot`/`stateHash` (`facade.ts:435-449`) give the agent-visible canonical digest of the current state, which is the same digest persisted with each snapshot.
- Run inspection is read-only by construction: `inspectRun` exposes a `RunStoreReader` with no write methods (`lat.md/persistence-formats.md#Run lifecycle helpers`).

## What is missing

- There is no tool that reports per-row ledger/event integrity metadata (row hash, watermark) to the agent; integrity is enforced at the store boundary and surfaced only as a typed error when it fails. That is sufficient for fail-fast, but an agent cannot proactively audit a row before acting.

## Verdict

Functional.
