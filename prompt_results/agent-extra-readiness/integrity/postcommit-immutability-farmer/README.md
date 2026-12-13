# Post-commit immutability farmer audit

Agentic-readiness audit of FarmBench through one lens: **a committed ledger posting or event cannot be rewritten after commit**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules; findings cite file/symbol pairs with live-caller chains.

## Overall verdict

**Functional.** Committed ledger postings and events are appended with content-addressed inserts and per-row hashes; a second write with different content for the same id is rejected, and a tampered row fails on read with a typed error that blocks the read. Three Low-severity gaps remain: an untyped error on the post-commit detection path, unverified legacy rows with a null row hash, and the fact that the stored hashes are unkeyed (tamper evidence depends on an external trusted reference).

Counts: **Critical 0, High 0, Medium 0, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Posting commit | [02-posting-commit.md](02-posting-commit.md) | Functional |
| 3. Row parsing | [03-row-parsing.md](03-row-parsing.md) | Functional (`P-02`) |
| 4. Event commit | [04-event-commit.md](04-event-commit.md) | Functional |
| 5. Mutation probe | [05-mutation-probe.md](05-mutation-probe.md) | Rejected in source (`P-01`, `P-03`) |
| 6. Tamper evidence | [06-tamper-evidence.md](06-tamper-evidence.md) | Blocks the read (`P-02`) |
| 7. Replay read | [07-replay-read.md](07-replay-read.md) | Functional (`P-03`) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key call graph (source-verified)

- `persistLedgerAndEvents` (`src/farmbench/persistence/snapshot-storage.ts:142-230`) is called by `writeSnapshotImpl` (`snapshot-storage.ts:68`) and by a backfill (`run-store.ts:1012`); `writeSnapshotImpl` is reached from `commitPhase` inside the store transaction (`run-store.ts:1192-1202`).
- Insert statements are `ON CONFLICT (run_id, posting_id|event_id) DO NOTHING` (`snapshot-storage.ts:164-183`); on a conflict the stored payload/hash is compared and a mismatch throws (`:190-201`, `:209-220`).
- Reads verify rows: `parseHashedRow` (`snapshot-storage.ts:232-249`) backs `readLedgerRows`/`readEventRows` (`:265-284`), exposed on `RunStore` (`run-store.ts:579-582`).
- `parseSnapshotRow` (`snapshot-storage.ts:328-350`) verifies the state hash and runs `assertStateInvariants`.
