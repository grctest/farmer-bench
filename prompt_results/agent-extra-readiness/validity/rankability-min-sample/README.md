# Rankability and minimum sample - fresh audit

- Prompt: `prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/rankability-min-sample/`
- Evidence mode: **source-verified only**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

The exclusion policy is real and shared: `isRankable`/`shouldExcludeFromRanking` exclude explicit flags, failure classes, unverified delegated work and non-`completed`/`bankrupt` outcomes; season leaderboards and the V2 gate use them. The five-run minimum is enforced on the main publication paths (`publication: true` throws in `buildLeaderboard`, the season CLI sets it by default, `farmbench leaderboard` exits 2, and `farmbench publish` always injects V10).

The seams are at the edges: `buildLeaderboard` only *annotates* `smallSample` unless the caller opts into `publication: true`, and `exportLeaderboard` writes the board to disk before any size check - so a sub-five board can be persisted through the public API/CLI fallback. V10 also trusts a supplied board's `runCount` instead of recomputing rankability, is absent from the mandatory gate set, and the harness-failure replacement helper has no live caller even though season close requires a started replacement.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 3 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Rankable outcomes and the minimum sample |
| [02-outcome-classification.md](02-outcome-classification.md) | 2 | Classification via the exposed helpers |
| [03-exclusion-check.md](03-exclusion-check.md) | 3 | Excluded or merely flagged |
| [04-failed-attempt-handling.md](04-failed-attempt-handling.md) | 4 | Harness-failed attempt replacement |
| [05-leaderboard-build.md](05-leaderboard-build.md) | 5 | Does the board consume only rankable outcomes |
| [06-small-sample-probe.md](06-small-sample-probe.md) | 6 | Fewer than five runs: blocked or annotated |
| [07-strong-claim-check.md](07-strong-claim-check.md) | 7 | What stops a small sample being presented as strong |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: enforced or advisory |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: the policy and most gates are live; the default of the low-level builder and the write-before-check order are fail-open.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day gameplay claim is made because runtime was not re-probed.
