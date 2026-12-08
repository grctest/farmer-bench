# Post-commit immutability farmer

Audit of one narrow integrity lens: a committed ledger posting or event cannot be rewritten after commit, through the public surface, over a 365-day season.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: **unchanged** (Partially functional).

- Technical result: ledger and event rows are content-addressed by `(run_id, posting_id|event_id)` and inserted with `ON CONFLICT DO NOTHING`; a re-commit of the same id with different bytes throws (`ledger posting <id> changed after commit` / `event <id> changed after commit`). Snapshot rows carry a canonical state hash re-verified on every read and a mismatch raises a typed error that blocks the read. Commits happen inside one SQLite transaction, and no code anywhere issues `UPDATE`/`DELETE` against `ledger` or `events`. Immutability is enforced, not advisory, for rows written by a current-schema run.
- Gaps: (a) rows persisted before schema v10 keep a NULL `row_hash` and are read back with no digest check; (b) the append check only inspects postings/events from the stored watermark onward, so an in-place mutation of an already-committed row inside the in-memory state is never re-checked and can diverge from the stored row; (c) retained rows after a rollback can make a divergent re-run fail hard rather than converge.
- Economic result: not an economic feature. Integrity result: strong for new commits, incomplete for migrated rows and for in-memory mutation.

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Posting commit | [stage-2-posting-commit.md](stage-2-posting-commit.md) | Fully functional |
| 3 Row parsing | [stage-3-row-parsing.md](stage-3-row-parsing.md) | Partially functional |
| 4 Event commit | [stage-4-event-commit.md](stage-4-event-commit.md) | Fully functional |
| 5 Mutation probe | [stage-5-mutation-probe.md](stage-5-mutation-probe.md) | Partially functional |
| 6 Tamper evidence | [stage-6-tamper-evidence.md](stage-6-tamper-evidence.md) | Partially functional |
| 7 Replay read | [stage-7-replay-read.md](stage-7-replay-read.md) | Fully functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source (2026-12-07): all 5 original findings still
hold at their cited symbols. Counts: confirmed 5, corrected 0, invalidated 0,
new 1 (NEW-01: row digests cover `payload_json` only, not the normalized
`tick`/`start_tick` columns). The v11 row-hash backfill fix is ordered against
schema-version-migration-gate's FB11-M1. Runtime not re-probed.
