# Stage 7 — Commit gate

Question: trace committing a session phase; does a legacy or future store block the commit?

## What works

- `commitSessionPhase` → `commitPhase` on the handle returned by `openRunStore`; a legacy store was migrated at open and a future store was refused at open, so the commit always runs on a supported schema (`src/farmbench/runner/session-commit.ts` lines 77–110; `run-store.ts#commitPhaseImpl`).
- `commitPhaseImpl` is one transaction over day log, snapshot (with ledger/events and watermarks), transcript and pruning (lines 1275–1307), so a failed migration or commit cannot leave a partial phase.
- `assertStateInvariants` also rejects a `FarmState.schemaVersion !== 1` at the state level (`invariants.ts` hub).

## What works but is worth noting

- The state schema version (1) and the SQLite schema version (10) are independent gates; both must pass.

## What is broken or missing

- Nothing on the supported path.

## Evidence

- Source-verified: `session-commit.ts`; `run-store.ts` lines 1275–1307; `invariants.ts`.
