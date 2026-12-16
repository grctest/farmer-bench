# Snapshot watermark farmer — agent-readiness audit

Lens: append cursors advance exactly once per commit and replay cannot skip or duplicate rows. Persona: an AI agent committing each session phase, reading the stream through replay, and forcing rollback/rescan.

**Verdict: READY.** The phase commit is one SQLite transaction that appends day-log, snapshot (which appends ledger/events and then writes the watermarks), transcript and retention; rollback resets the watermarks to zero so the next commit rescans, and content-addressed inserts with a payload-equality guard make the rescan exactly-once. Residual gaps are O(n) rescans after rollback and the absence of a committed rollback probe (no Bun runtime here).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Watermark values are operator-side; replay reads committed rows. |
| 2 | Watermark read | [02-watermark-read.md](02-watermark-read.md) | `readWatermarks` returns the persisted posting/event counts. |
| 3 | Commit phase | [03-commit-phase.md](03-commit-phase.md) | `commitSessionPhase` → one transactional `commitPhase`. |
| 4 | Watermark write | [04-watermark-write.md](04-watermark-write.md) | `writeWatermarks` runs inside the same transaction as the inserts. |
| 5 | Row parsing | [05-row-parsing.md](05-row-parsing.md) | Reads verify hashes; replay consumes committed rows. |
| 6 | Rollback probe | [06-rollback-probe.md](06-rollback-probe.md) | `truncateRunAfter` resets watermarks, retained rows dedupe. |
| 7 | Replay probe | [07-replay-probe.md](07-replay-probe.md) | Re-commit converges; no duplicate rows by primary key. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed rollback probe; Bun absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
