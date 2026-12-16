# Stage 5 — Mutation probe

Question: attempt to rewrite a committed row through any public path and observe whether it is rejected.

## What works

- No code path issues `UPDATE`/`DELETE` against the `ledger` or `events` tables (grep over `src/farmbench`: zero matches). The only `UPDATE` statements nearby are `run_meta` watermarks and a one-time migration backfill of `state_snapshot.state_hash`.
- `truncateRunAfter` explicitly retains content-addressed ledger/event rows (documented on `RunStore.truncateRunAfter`, `run-store.ts` lines 158–171).
- A rolled-back and re-run branch that produces a different posting under the same id is rejected by the equality guard rather than silently overwritten (this is the immutability guarantee, though it can surprise a branching operator).

## What is broken or missing

- The rejection is a bare `Error` surfaced as a storage failure; there is no typed code or agent-visible explanation that the retained row belongs to an earlier branch (F1, F2).

## Evidence

- Source-verified: grep for table mutations; `run-store.ts` lines 158–171; `snapshot-storage.ts` lines 180–225.
