# Snapshot watermark farmer audit

Agentic-readiness audit of FarmBench through one lens: **append cursors advance exactly once per commit and replay cannot skip or duplicate rows**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules; findings cite file/symbol pairs with live-caller chains.

## Overall verdict

**Functional.** The posting/event watermarks are written in the same SQLite transaction as the rows they count, are reset together with a rollback, and re-persistence is idempotent because ledger/event rows are content-addressed. Replay therefore neither skips nor duplicates rows. Three Low-severity robustness gaps remain: the cursor is not observable to the agent, the count cursor does not verify the prefix it assumes, and transcript appends are less idempotent than day-log/snapshot appends.

Counts: **Critical 0, High 0, Medium 0, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Internal cursor (`W-01`) |
| 2. Watermark read | [02-watermark-read.md](02-watermark-read.md) | Functional |
| 3. Commit phase | [03-commit-phase.md](03-commit-phase.md) | Functional |
| 4. Watermark write | [04-watermark-write.md](04-watermark-write.md) | Atomic (`W-02`) |
| 5. Row parsing | [05-row-parsing.md](05-row-parsing.md) | Functional |
| 6. Rollback probe | [06-rollback-probe.md](06-rollback-probe.md) | Functional |
| 7. Replay probe | [07-replay-probe.md](07-replay-probe.md) | Functional (`W-03`) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key call graph (source-verified)

- `readWatermarks`/`writeWatermarks` (`src/farmbench/persistence/snapshot-storage.ts:111-140`) are called only by `persistLedgerAndEvents` (`:142-230`), which is called by `writeSnapshotImpl` (`:68`) and a backfill (`run-store.ts:1012`).
- `writeSnapshotImpl` runs inside `commitPhase`'s transaction (`run-store.ts:1192-1202`).
- `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:84-117`) is the session-level commit, called from `phase-advance.ts:162,204`.
- `truncateRunAfterImpl` (`run-store.ts:1085-1115`) deletes post-checkpoint rows and resets both watermarks in one transaction.
