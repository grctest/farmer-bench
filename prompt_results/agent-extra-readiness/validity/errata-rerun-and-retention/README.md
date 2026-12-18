# Errata rerun and retention audit

Prompt: `prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`
Repo root: `/workspace/farmer-bench`
Method: **static audit only**. No tests, benchmarks or season simulations were run (operator compute constraint). Every finding cites a file/symbol pair with its live-caller chain; no fixed-seed probe was run, so no probe result is claimed.

Lens: *a rule change forces a rerun, and replacement-only retention bounds published evidence.* The question is whether that policy is live, observable and correct end-to-end on the public tool surface and the 365-day season, or whether it is advisory.

## Documents

| Stage | Document | Scope |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | What the agent can see of errata/no-overwrite/rerun policy |
| 2 | [02-drift-detection.md](02-drift-detection.md) | `detectAdapterDrift`, `assertSameAdapterEntry`, V12 reachability |
| 3 | [03-rule-change-rerun.md](03-rule-change-rerun.md) | `requiresRerunForRuleChange`, errata register, release gate |
| 4 | [04-retention-probe.md](04-retention-probe.md) | `assertReplacementOnlyForHarnessError`, `assertReplacementChain` |
| 5 | [05-harness-replacement.md](05-harness-replacement.md) | `replaceHarnessFailedAttempt`, `assertSeasonCloseable`, seed/evidence retention |
| 6 | [06-report-wiring.md](06-report-wiring.md) | `buildSeasonLeaderboard`, `buildSeasonReport`, `writeSeasonReport` |
| 7 | [07-publication-wiring.md](07-publication-wiring.md) | `evaluatePublicationGate`, `farmbench publish`, strict/default profiles |
| 8 | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | V2 outcome evidence, errata settlement, retained evidence |
| - | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 4 |
| Medium | 11 |
| Low | 7 |

## Headline verdict

- The *pieces* of the policy exist and several are individually correct: `replaceHarnessFailedAttempt` refuses non-harness failures and preserves the original seed (`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`), `assertReplacementOnlyForHarnessError` rejects a `provider_failure` record when reached (`src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError`), and `detectAdapterDrift` correctly flags rules/catalog/scoring changes (`src/farmbench/validity/bundles.ts#detectAdapterDrift`).
- The *policy* is not live on any default public path. Rule-change rerun is enforced only in `scripts/release.ts#runReleaseWorkflow`, never in `evaluatePublicationGate` (the function behind `farmbench publish`) or `writeSeasonReport`; the errata register has no decision consumer; adapter drift is only reachable from a V12 branch that no collector supplies; and the season close guard is behind an option no caller passes.
- A stale pre-rule-change evidence file can therefore still be published through `farmbench publish --profile default`, and an unreplaced `harness_error` season still writes its report and leaderboard.
