# 06 — Tamper evidence

Check that an altered row fails integrity verification rather than being silently accepted.

**Verdict:** Yes at the read boundary — altered snapshot, ledger and event rows are blocked with typed errors, and integrity failures propagate as hard failures (not logs). The caveat is that the verification command does not recompute ledger/event row hashes, and the agent cannot observe integrity state.

## Docs that define intent

- [[lat.md/provenance-integrity.md#Snapshot integrity]]: "A mismatch raises `PersistedDataError` instead of returning suspect state."
- [[lat.md/persistence-formats.md#Persisted JSON]]: `PersistedDataError` carries `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`; "a NULL hash now fails closed."
- [[lat.md/validity.md]]: integrity is surfaced on read.

## Implementation (`source-verified`)

- Snapshot: `parseSnapshotRow` recomputes SHA-256 over the canonical state; a mismatch or null hash throws `PersistedDataError('STATE_HASH_MISMATCH', ...)` (`src/farmbench/persistence/snapshot-storage.ts:356-383`).
- Ledger/event: `parseHashedRow` recomputes SHA-256 over the canonical decoded payload; a mismatch or null hash throws `PersistedDataError('ROW_HASH_MISMATCH', ...)` (`snapshot-storage.ts:253-275`).
- Fail-closed propagation: `commitPhaseImpl` wraps writes in `db.transaction` and smoke path has no catch around `commitSessionPhase` (`src/farmbench/runner/session-commit.ts`, `src/farmbench/runner/phase-advance.ts` — no `try/catch`), so a write-time guard throws out of the live dispatcher loop. On the read side, `runRunCommand`/`replay`/`verify-run` catch and return a non-zero exit (`src/farmbench/cli/commands/replay.ts:118,550`, `verify-run.ts:58`), never silently accepting.

## Runtime evidence (`runtime-probed`)

`probes/probe-postcommit.seed1.ts` (seed 1; each tamper applied to an isolated copy of the committed SQLite store):

| Tamper | Detection | Result |
|---|---|---|
| `UPDATE ledger SET payload_json = ...` (changed memo) | `store.readLedgerEvidence(runId)` | **blocked: `ROW_HASH_MISMATCH`** |
| `UPDATE state_snapshot SET state_json = json_set(...cashCents, 999999999)` | `store.readLatestSnapshot(runId)` | **blocked: `STATE_HASH_MISMATCH`** |
| `UPDATE events SET payload_json = ...` (`name: 'TAMPERED'`) | `store.readEventEvidence(runId)` | **blocked: `ROW_HASH_MISMATCH`** |

None of the altered rows were accepted silently.

## Gaps

1. **`verify-run` does not recompute ledger/event row hashes (F4).** `runVerifyRun` (`src/farmbench/cli/commands/verify-run.ts`) calls `store.readRun` (latest snapshot), `verifyRunManifest`, and `verifyRunArchiveManifest`. A tampered `ledger`/`events` row is caught by `readLedgerEvidence`/`readEventEvidence`, but `verify-run` never calls them; it only benefits from the whole-file archive digest when an archive manifest exists.
2. **The agent cannot observe integrity state (F2).** No tool returns a `verified` flag, row hash, or `PersistedDataError` code. Integrity failures are surfaced to the operator/server, not to the agent's tool envelope, so an agent cannot confirm a committed record is intact.
3. **Snapshot/ledger cross-check runs only on migration (F1).** `snapshotRowHashes` / `backfillRowHashes` are migration-only; normal reads never reconcile snapshot-embedded postings with the normalized rows.

## Fix

1. In `src/farmbench/cli/commands/verify-run.ts`, add `store.readLedgerEvidence(runId)` and `store.readEventEvidence(runId)` plus a snapshot/ledger reconciliation check; report any `PersistedDataError` code in the failure output.
2. Add an agent-visible integrity summary (see `01-orientation.md` F2) that exposes `verified` and row counts without exposing raw payloads unnecessarily.
3. Add a runtime reconciliation check on snapshot read (see `findings-and-fixes.md` F1).
