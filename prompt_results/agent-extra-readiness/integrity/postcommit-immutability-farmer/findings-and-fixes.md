# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: post-commit change errors are untyped plain `Error`s

- Where: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` throws `new Error(\`ledger posting ${posting.id} changed after commit\`)` (and the event twin), not a `PersistedDataError` with a stable code.
- Why it matters: callers cannot distinguish tamper/divergence from an I/O failure by code, and the operator sees no remediation.
- Fix: throw `PersistedDataError('ROW_HASH_MISMATCH', ...)` (or a new `POST_COMMIT_MUTATION` code) and include the run id, row id and the branch/rollback hint.

## F2 — LOW: retained rows can reject a divergent branch with an opaque failure
- Where: `truncateRunAfter` retains ledger/event rows (documented), so a rolled-back run that later mints the same posting id with different content hits the equality guard.
- Why it matters: immutability wins, but a legitimate branching workflow can be blocked without explanation.
- Fix: include the retained row's tick and a "retained from an earlier branch" reason in the error, or namespace posting ids by branch/session so a new branch cannot collide.

## F3 — LOW: no committed tamper probe
- Where: no artifact records a modified row being rejected; the guarantee is covered by unit tests and code.
- Fix: add a probe that flips one byte in `payload_json`, asserts `ROW_HASH_MISMATCH`, and records the output beside the reference artefacts.

## F4 — LOW: one migration rewrites a committed column
- Where: migration v10 backfills `state_snapshot.state_hash` with `UPDATE state_snapshot SET state_hash = ? WHERE id = ?` (`run-store.ts` lines ~1035–1050).
- Why it matters: it is a digest backfill of the same payload, not a content rewrite, and it runs inside the versioned migration transaction; recorded as an accepted exception rather than a violation.

## Verdict

Committed ledger and event rows are immutable and tamper-evident on both the write and read paths; no mutation path exists.
