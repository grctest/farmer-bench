# The rankability-min-sample farmer

Audit of FarmBench's rankability allowlist and minimum-ranked-sample gate:
only clean `completed`/`bankrupt` outcomes enter a leaderboard, and fewer than
`MIN_RANKED_ATTEMPTS = 5` ranked samples cannot be published as a strong result.

Prompt: `prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree with fixed-seed
`--seed 1` dispatcher/CLI probes.

## Overall verdict

**Fail — blocking.** The rankability slice is structurally implemented
(`isRankable`, `RANKABLE_OUTCOMES`, `shouldExcludeFromRanking`,
`MIN_RANKED_ATTEMPTS`, `isSmallRankedSample`, `buildLeaderboard`,
`replaceHarnessFailedAttempt`, V10), but it cannot be exercised end-to-end on a
real scored run. `NavBreakdownSchema` in `src/farmbench/runner/results.ts` is
missing two published NAV buckets (`fieldTileNavCents`,
`npcCapacityAdjustmentCents`) that `scoreFarmRun` emits, so
`validateRunResultRecord` rejects every real score card. Every season attempt
therefore ends as `harness_error` at zero simulated days, no result card is
written, and the season evidence step aborts on the missing `results/`
directory. The minimum-sample rule itself is a real hard gate (not merely an
annotation) on the leaderboard-publication and `publish` paths, but the season
release report never emits a V10 verdict, and five replicates on one committed
seed are collapsed into a single sample.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partial — tool readout exists, list of rankable outcomes not exposed | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Outcome classification](02-outcome-classification.md) | Works for outcomes; delegated-review exclusion is unreachable in production | `source-verified`, `runtime-probed` |
| [03 Exclusion check](03-exclusion-check.md) | Works — excluded outcomes are filtered, not just flagged | `source-verified`, `runtime-probed` |
| [04 Failed-attempt handling](04-failed-attempt-handling.md) | Works — harness failures are replaceable only on the same seed; replacement can rank | `source-verified`, `runtime-probed` |
| [05 Leaderboard build](05-leaderboard-build.md) | Works against valid records; blocked in reality by the score-card schema defect | `source-verified`, `runtime-probed` |
| [06 Small-sample probe](06-small-sample-probe.md) | Hard block on publication paths; annotation on advisory boards; replicates collapse | `source-verified`, `runtime-probed` |
| [07 Strong-claim check](07-strong-claim-check.md) | V10 stops a small board on `publish`; season `validity.json` omits V10; `--board`-only V10 is self-referential | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-and-settlement.md) | Fixed-seed 365-day seasons produce only harness-error manifests; no ranked year exists | `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-outcome-classification.md](02-outcome-classification.md), [03-exclusion-check.md](03-exclusion-check.md), [04-failed-attempt-handling.md](04-failed-attempt-handling.md), [05-leaderboard-build.md](05-leaderboard-build.md), [06-small-sample-probe.md](06-small-sample-probe.md), [07-strong-claim-check.md](07-strong-claim-check.md), [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- Probes: `probes/probe-rankability-surface.seed1.*`,
  `probes/probe-leaderboard-min-sample.seed1.*`,
  `probes/probe-replace-harness-attempt.seed1.*`,
  `probes/probe-result-card-schema.seed1.*`,
  `probes/probe-season-cli.seed1.out`,
  `probes/probe-season-year.seed1.out`,
  `probes/probe-publish-small-board.seed1.out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed 1 dispatcher and CLI probes), `docs-verified` (`lat.md/scoring.md#Rankability and validity gates`, `lat.md/season-workflows.md`, `README.md`).
- A full 365-day live dispatcher year was not run because the P0 schema defect
  aborts every attempt before day 1; a fixed-seed 1/2 365-day CLI season probe
  confirms the abort (`probe-season-year.seed1.out`). See
  [verification.md](verification.md).

