# Snapshot watermark — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: append cursors advance exactly once per commit and replay cannot skip or duplicate rows.

**Verdict:** append + cursor advance are atomic inside one transaction on snapshot-taking commits; replay is lossless/duplicate-free. Gaps: observability, non-snapshot commits skip cursor advance, rollback resets cursors to 0.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | No cursor value visible in `Observation` |
| 2 Watermark read | [02-watermark-read.md](02-watermark-read.md) | `readWatermarks` authoritative but one caller |
| 3 Commit phase | [03-commit-phase.md](03-commit-phase.md) | `commitSessionPhase` owns checkpoint ids, not append cursors |
| 4 Watermark write | [04-watermark-write.md](04-watermark-write.md) | Atomic with append; no affected-row check |
| 5 Row parsing | [05-row-parsing.md](05-row-parsing.md) | Replay verifies each row; cursor bounds skips |
| 6 Rollback probe | [06-rollback-probe.md](06-rollback-probe.md) | Truncate resets cursors to 0; lossless O(n) rescan |
| 7 Replay probe | [07-replay-probe.md](07-replay-probe.md) | Content-addressed inserts make replay duplicate-free |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Fixed-seed loop consistent; gaps agent-invisible |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings, severity-ranked |

Key docs: `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/runner-internals.md`, `lat.md/persistence.md`, plus root `README.md`.
