# The rankability-min-sample farmer

Audit of FarmBench's rankability allowlist and minimum-ranked-sample gate:
only clean `completed`/`bankrupt` outcomes enter a leaderboard, and fewer than
`MIN_RANKED_ATTEMPTS = 5` ranked samples cannot be published as a strong result.

Prompt: `prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree with fixed-seed
`--seed 1` dispatcher/CLI probes.

## Overall verdict

**Pass — enforced.** The rankability slice is implemented and enforced end to
end. `NavBreakdownSchema` matches the published `NavBreakdown` (including
`fieldTileNavCents`, `npcCapacityAdjustmentCents`, and required `coopEquity`),
so real `scoreFarmRun` cards validate and rank; a fresh data dir with no
`results/` loads as an empty board instead of aborting evidence; a ranked sample
is keyed by effective seed + run number so replicates of one committed seed are
distinct samples while same-seed replacements collapse; the season release
report evaluates V10 from the sealed attempts manifest; delegated-review
telemetry is carried on records/manifests and excludes unreviewed work;
`RANKABLE_OUTCOMES` is the single live allowlist object consulted by
`isRankableOutcome` and published by the agent-facing readouts; and a
`--board`-only publication cannot satisfy V10 on its own. Every finding in
[findings-and-fixes.md](findings-and-fixes.md) is implemented and verified.

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Pass — observation and `get_season_manifest` publish the rankability policy and allowlist | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Outcome classification](02-outcome-classification.md) | Pass — only `completed`/`bankrupt` rank; delegated-review exclusion is wired through production attempts | `source-verified`, `runtime-probed` |
| [03 Exclusion check](03-exclusion-check.md) | Pass — excluded outcomes are filtered, not just flagged | `source-verified`, `runtime-probed` |
| [04 Failed-attempt handling](04-failed-attempt-handling.md) | Pass — harness failures are replaceable only on the same seed; replacement can rank | `source-verified`, `runtime-probed` |
| [05 Leaderboard build](05-leaderboard-build.md) | Pass — valid score cards build and publish leaderboards | `source-verified`, `runtime-probed` |
| [06 Small-sample probe](06-small-sample-probe.md) | Pass — hard block on publication paths, annotation on advisory boards, replicates counted as distinct samples | `source-verified`, `runtime-probed` |
| [07 Strong-claim check](07-strong-claim-check.md) | Pass — V10 stops a small board on `publish` and on the season release report; `--board`-only V10 fails closed | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-and-settlement.md) | Pass — fixed-seed seasons produce valid result cards and a ranked year | `source-verified`, `runtime-probed` |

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

## Method and verification

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed 1 dispatcher and CLI probes), `docs-verified` (`lat.md/scoring.md#Rankability and validity gates`, `lat.md/season-workflows.md`, `README.md`).
- The original probe outputs remain under `probes/` as the audit baseline. The
  fixes were verified with focused tests on the live tree; exact commands and
  results are recorded in [verification.md](verification.md) and the
  implementation-status table in
  [findings-and-fixes.md](findings-and-fixes.md).

