# Rankability-min-sample farmer — readiness audit index

Scope: **only rankable outcomes enter leaderboards and small samples cannot be published as strong results.** Persona: an agent running fixed `--seed 1` seasons, inspecting which outcomes rank, and trying to publish a strong-looking claim from fewer than five ranked runs. Verdict: **PARTIAL — classification and exclusion are live, but the small-sample rule is only a warning on the leaderboard CLI and V10 is absent from automated evidence.**

Evidence legend: **[S]** source-verified (file/symbol + live caller chain); **[R]** runtime-probed. No live model provider invoked; no source edited. Probe artifacts: `/tmp/opencode/fb023/{probe.out,collect.json,selfcheck.json,nightly.json}`.

## Probe results (runtime-probed)

| Probe | Call / command | Observed |
|---|---|---|
| Classification | `isRankable` on six records | completed/bankrupt `true`; agent_failure/excluded/failureClass/unreviewed `false`; `MIN_RANKED_ATTEMPTS=5` |
| Exclusion | `buildLeaderboard` with excluded record | throws `Cannot rank results that are excluded or carry a failure class` |
| Small board | `buildLeaderboard` with 2 valid records | `smallSample:true`, `minimumRankedSamples:5`; with 5 records `smallSample` absent |
| V10 absent | `evaluateValidityGates({})` | gate ids `V1..V9` — no V10 |
| V10 hard gate | `evaluateValidityGates({v10:{rankedAttemptCount:2}})` | `V10.pass:false`, `rankedAttempts=2; minimum=5; smallRankedSample=true`; with 5 → `pass:true` |
| Automated paths | `validity:gates --self-check` / `--collect` JSON | no `v10` section in evidence or report |
| Nightly | `validity:gates --nightly --master-seed 1` | exit 0, `blocked:false`, 20,000 examples, 20 driver samples |
| Missing helpers | caller grep | `replaceHarnessFailedAttempt`, `collectSeasonEvidence` used only by tests/barrels |

## Stage documents

1. [Orientation](01-orientation.md) — rankable outcomes and minimum ranked sample.
2. [Outcome classification](02-outcome-classification.md) — `isRankable` / `RANKABLE_OUTCOMES`.
3. [Exclusion check](03-exclusion-check.md) — removal vs labelling.
4. [Failed-attempt handling](04-failed-attempt-handling.md) — harness-failed replacement.
5. [Leaderboard build](05-leaderboard-build.md) — rankable-only consumption.
6. [Small-sample probe](06-small-sample-probe.md) — 2 vs 5 ranked runs.
7. [Strong-claim check](07-strong-claim-check.md) — V10 vs advisory annotation.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable enforcement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High [S]** — `runLeaderboard` warns about a sub-5 board but still writes it and returns exit 0; the small-sample annotation is not a publication block.
2. **High [R]** — V10 is only emitted when `v10` evidence is supplied; neither `--self-check` nor `--collect` supplies it, so automated gate paths cannot block a small sample.
3. **Medium [S]** — `replaceHarnessFailedAttempt` and `collectSeasonEvidence` have no production callers; failed-attempt replacement and evidence collection are unreachable from the shipped season flow.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/scoring.md#Rankability and validity gates:43-49`, `lat.md/validity.md#Publication gates:7-11`, `lat.md/season-workflows#Reports:41-47`, `lat.md/season-workflows#Cost and closure reporting:49-55`, `lat.md/design-decisions#Evidence over claims:51-57`.
