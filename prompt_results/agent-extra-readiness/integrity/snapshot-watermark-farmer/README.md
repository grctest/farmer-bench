# Snapshot watermark farmer — agent-readiness audit

Lens: **append cursors advance exactly once per commit and replay cannot skip or duplicate rows.** Persona: an AI agent playing a full 365-day season through the tool surface, committing every phase, reading the stream back through replay, and forcing rollback/rescan scenarios.

Scope: the watermark/append-cursor seam (`persistence/snapshot-storage.ts`, `persistence/run-store.ts`, `runner/session-commit.ts`, `runner/session-snapshot.ts`, `runner/replay-cursor.ts`, `persistence/grid-snapshots.ts`) and the public tool surface around it. All evidence is static (source, callers, committed docs/artifacts); no runtime probe or season simulation was run, per the operator brief.

**Verdict: AT RISK.** The exactly-once arithmetic on the live commit path holds by construction: phase commits are one SQLite transaction, ledger/event rows are content-addressed with a payload-equality guard, and the append watermark is a write-side optimisation rather than a replay authority. What does not hold is the 365-day persisted season around it: every nightly snapshot re-serialises the full 1 m raster for every field, which puts a one-year run store in the multi-GB range against an 8 GiB archive cap ([F-01](findings-and-fixes.md#f-01-high)), and several cursor-adjacent seams are dead, unobservable or mis-bound ([F-04](findings-and-fixes.md#f-04-medium), [F-05](findings-and-fixes.md#f-05-medium), [F-06](findings-and-fixes.md#f-06-medium), [F-10](findings-and-fixes.md#f-10-low)). The watermark contract itself is sound but rests on an unstated append-only precondition ([F-03](findings-and-fixes.md#f-03-medium)).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Phase/day/tick/rounds are visible; no append cursor or watermark is surfaced to the agent. |
| 2 | Watermark read | [02-watermark-read.md](02-watermark-read.md) | `readWatermarks` has one live caller (`persistLedgerAndEvents`); it is not the replay authority. |
| 3 | Commit phase | [03-commit-phase.md](03-commit-phase.md) | `commitSessionPhase` → one transactional `commitPhase`; snapshot/day-log dedupe; grid append is the unbounded part. |
| 4 | Watermark write | [04-watermark-write.md](04-watermark-write.md) | `writeWatermarks` is inside the append transaction, but is a count, not an identity, over rewriteable arrays. |
| 5 | Row parsing | [05-row-parsing.md](05-row-parsing.md) | Replay bounds by `state_snapshot.id` and verifies hashes; `parseSnapshotRow` still accepts a NULL hash. |
| 6 | Rollback probe | [06-rollback-probe.md](06-rollback-probe.md) | `truncateRunAfter` resets watermarks; its only caller (`restoreSessionMutable`) has no production caller. |
| 7 | Replay probe | [07-replay-probe.md](07-replay-probe.md) | Snapshot replay is complete and ordered; grid restore and `--resume --until-day` have cursor bugs. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Unit tests pin cursor increments; no committed persisted 365-day cursor artifact exists. |

Full ranked list: [findings-and-fixes.md](findings-and-fixes.md) (1 High, 5 Medium, 9 Low).

## Evidence labels

- **source-verified** — read in this checkout (file/symbol cited).
- **committed-artifact** — a committed doc or reference artifact supports the claim.
- **estimated** — derived arithmetic from published constants, not measured.
- **runtime-probed** — none: the operator brief forbids tests and long simulations, so no `--seed 1` dispatcher probe was run.
