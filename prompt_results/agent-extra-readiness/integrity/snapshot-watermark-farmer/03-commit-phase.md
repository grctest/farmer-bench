# Stage 3 — Commit phase

Question: trace `commitSessionPhase`; does it advance the cursor exactly once per successful commit?

## What works

- `src/farmbench/runner/session-commit.ts#commitSessionPhase` slices the unpersisted transcript, calls `store.commitPhase(...)`, merges the returned checkpoint ids, and advances `persistedTranscriptLength` only after success (source-verified, lines 77–110).
- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` wraps everything in `db.transaction(() => { day log; snapshot (ledger/events + watermarks); transcript; prune })` (lines 1275–1307). Either the whole commit lands or nothing does, so the cursor cannot advance without its rows.

## What is broken or missing

- Nothing; retries are idempotent (day-log dedupe by payload, snapshot dedupe by `(run_id, tick, state_hash)`, ledger/event inserts `DO NOTHING`).

## Evidence

- Source-verified: `session-commit.ts` lines 77–110; `run-store.ts` lines 1275–1307.
