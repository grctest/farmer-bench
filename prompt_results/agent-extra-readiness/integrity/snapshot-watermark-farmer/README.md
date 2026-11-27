# Snapshot watermark farmer — audit index

**Lens:** append cursors advance exactly once per commit and replay cannot skip or duplicate rows.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) 365-day season, committing each session phase, reading back the append stream through replay, and probing rollback/rescan for skips or duplicates.
**Evidence policy:** all claims are **source-verified** from current `src/` and test source. No runtime probe was executed — `bun` is unavailable in the audit shell (`bun: command not found`); no dispatcher `--seed 1` run or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — cursors not agent-visible |
| 2. Watermark read | [02-watermark-read.md](02-watermark-read.md) | Works; single internal caller |
| 3. Commit phase | [03-commit-phase.md](03-commit-phase.md) | Works; cursor advance delegated to store |
| 4. Watermark write | [04-watermark-write.md](04-watermark-write.md) | Works; atomic with append in `commitPhaseImpl` |
| 5. Row parsing | [05-row-parsing.md](05-row-parsing.md) | Works |
| 6. Rollback probe | [06-rollback-probe.md](06-rollback-probe.md) | Works; full rescan is safe but wasteful |
| 7. Replay probe | [07-replay-probe.md](07-replay-probe.md) | Works |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Enforcement live, observability partial |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/persistence-formats.md#Snapshot storage module` and `#Migrations module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/runner-internals.md` (Concurrency and commit helpers, Replay timelines), `lat.md/persistence.md`, plus root `README.md` and the other non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Headline conclusion

Cursor advancement is real and atomic: `writeWatermarks` runs inside the same `db.transaction` as the row appends (`run-store.ts#commitPhaseImpl:1150-1168`), and rollback resets cursors to 0 then relies on content-addressed `ON CONFLICT DO NOTHING` inserts to rescan without loss or duplication. The suspected drop-record seam is not source-verified. The material defects are observability (no agent-facing cursor view) and a misleading doc claim that `commitSessionPhase` owns ledger/event watermarks — it does not; those advance only on phases where a snapshot is taken.
