# Stage 6 — Report wiring

Intent: do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun or replacement rules?

## Source trace (source-verified)

- `src/farmbench/season/reports.ts#buildSeasonLeaderboard:109-130` — filters by `isRankable(manifest)` (`runner/rankability.ts`), builds a `Leaderboard` with `basis:'forced'`. No provenance comparison, no `detectAdapterDrift`, no `requiresRerunForRuleChange`.
- `#buildSeasonReport:133-208` — tallies `failureClass`/`outcome`, tokens, costs, `navAudits`; leaderboard is null when nothing rankable. No policy helper calls.
- `#writeSeasonReport:292-299` — only `assertPublicArtifactDisclosesNoSeed(report)` then atomic write.
- `#checkSeasonAttemptArchives:223-252` and `#collectSeasonEvidence:268-289` verify archive checksums, exploits and dominance — none of the three policy helpers.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Ranking ignores drift | source-verified | `reports.ts` imports only `isRankable`, `results.ts`, `evidence.ts`, `exploits.ts` (`:1-26`); zero `bundles.ts`/`errata.ts`/`retention.ts` imports. |
| Replacement status not surfaced | source-verified | `SeasonReport` shape (`:47-63`) has no replacements/errata/drift field. |

## Verdict
Ranking is based solely on rankability flags already stored on manifests. A stale entry whose `rulesHash` changed still ranks; a replaced `provider_failure` row is excluded by its existing flag, not by the retention policy.

## Fix
Extend `SeasonReport` with `policyChecks: {drift, rerun, retention}` computed via the three helpers over manifests and committed provenance; refuse to write when any check fails.

**Regression scenarios.** Positive: all manifests share committed rules/scoring hashes → report writes with policyChecks all clear. Negative: alter one `scoringHash` → report includes a drift failure and write is blocked.
