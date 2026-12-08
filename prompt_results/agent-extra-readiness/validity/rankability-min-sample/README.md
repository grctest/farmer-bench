# Rankability and minimum-sample audit

**Lens:** only rankable outcomes enter leaderboards and small samples cannot be published as strong results.
**Entity:** FarmBench rankability policy (`src/farmbench/runner/rankability.ts`) and leaderboard builder (`src/farmbench/runner/results.ts#buildLeaderboard`).
**Verdict:** Partially functional.
**Technical result:** The shared `isRankable` predicate is live across manifests, reports, gates and result records, and non-rankable attempts are filtered before medians. But the primary board builder does not request publication mode, so fewer than five ranked runs are only annotated `smallSample`; the hard block lives in the CLI wrapper and V10. `replaceHarnessFailedAttempt` has no in-repo live caller, and the bare predicate treats an outcome-less record as rankable.
**Economic result:** Ranked medians exclude failed attempts, so a small board can still be written to disk by non-CLI callers with an inflated-looking median. No NAV change.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Rankable set and minimum documented |
| 2 Outcome classification | [stage-2-outcome-classification.md](./stage-2-outcome-classification.md) | Shared predicate live |
| 3 Exclusion check | [stage-3-exclusion-check.md](./stage-3-exclusion-check.md) | Filtered in season paths |
| 4 Failed-attempt handling | [stage-4-failed-attempt-handling.md](./stage-4-failed-attempt-handling.md) | Manual replacement only |
| 5 Leaderboard build | [stage-5-leaderboard-build.md](./stage-5-leaderboard-build.md) | Throws on excluded by default |
| 6 Small-sample probe | [stage-6-small-sample-probe.md](./stage-6-small-sample-probe.md) | Advisory by default |
| 7 Strong-claim check | [stage-7-strong-claim-check.md](./stage-7-strong-claim-check.md) | Hard only via CLI/V10 |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Annotated, not blocked |

## Enhancement pass

Re-verified against current source (no runtime re-probe). Counts: 5 confirmed,
0 corrected, 0 invalidated, 1 new. Verdict:
`Partially functional -> Partially functional` (unchanged). New: V10 has two
authorities - `--collect` can be publishable with no ranked evidence while
`publish` always injects V10 (NEW-01, Medium).

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). Runtime not re-probed.
