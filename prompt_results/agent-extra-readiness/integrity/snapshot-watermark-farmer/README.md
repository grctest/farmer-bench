# Snapshot watermark farmer

Audit of one narrow integrity lens: append cursors advance exactly once per commit and replay cannot skip or duplicate rows, through the public surface over a 365-day season.

## Overall verdict

**Partially functional.**

- Technical result: ledger/event appends and the watermark update happen inside one SQLite transaction (`commitPhaseImpl`), so a cursor cannot advance without its rows or vice versa. Inserts are content-addressed (`ON CONFLICT DO NOTHING`), rollback resets the watermark to 0 and rescans idempotently, and replay reads rows in deterministic order with primary-key uniqueness, so a committed row is neither lost nor duplicated. Rollback intentionally retains ledger/event rows so a re-run converges.
- Gaps: the watermark is a plain array-length cursor, not a set of committed row ids, so a same-length reorder or an in-place mutation below the cursor is invisible; retained rows from rolled-back commits are returned by unbounded row readers; a divergent re-run after rollback can throw `changed after commit`; and the cursor is not observable to the agent.
- Economic result: not an economic feature. Integrity result: atomic and lossless for the committed prefix, but the cursor is not an identity and not exposed.

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Watermark read | [stage-2-watermark-read.md](stage-2-watermark-read.md) | Fully functional |
| 3 Commit phase | [stage-3-commit-phase.md](stage-3-commit-phase.md) | Fully functional |
| 4 Watermark write | [stage-4-watermark-write.md](stage-4-watermark-write.md) | Fully functional |
| 5 Row parsing | [stage-5-row-parsing.md](stage-5-row-parsing.md) | Fully functional |
| 6 Rollback probe | [stage-6-rollback-probe.md](stage-6-rollback-probe.md) | Partially functional |
| 7 Replay probe | [stage-7-replay-probe.md](stage-7-replay-probe.md) | Partially functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source with no runtime probe: 4 confirmed, 2 corrected, 0 invalidated, 0 new findings. Verdict unchanged: **Partially functional.** See the summary in [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).
