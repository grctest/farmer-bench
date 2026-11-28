# Findings and fixes — errata rerun and retention farmer

Severity-ranked against current source; probes run 2026-11-28.

## E16-F1 — HIGH — `detectAdapterDrift` has no production caller
**Finding.** `src/farmbench/validity/bundles.ts#detectAdapterDrift:85-115` correctly flags provider/model/settings/rules/catalog/scoring changes and sets `requiresNewEntry`, but its only callers are tests. `season/reports.ts`, `cli/commands/leaderboard.ts`, `scripts/validity-gates.ts` and `scripts/release.ts` never import it.
**Evidence.** repo-wide caller grep; runtime-probed provenance pair with changed `rulesHash` → `{rulesChanged:true, requiresNewEntry:true}`.
**Impact.** A rule or adapter change cannot force a separate leaderboard row; stale rows survive silently.
**Fix.** Call from `season/reports.ts#buildSeasonLeaderboard:109-130` and `cli/commands/leaderboard.ts` against committed provenance; split or exclude rows when `requiresNewEntry`, and emit a `drift` field in `SeasonReport`.
**Regressions.** + all hashes match committed → single ranked board. − `scoringHash` differs → separate row plus explicit drift failure.

## E16-F2 — HIGH — Replacement policy helper is library-only
**Finding.** `retention.ts#assertReplacementOnlyForHarnessError:66-89` has no production caller (definition only). `season/manager.ts#replaceHarnessFailedAttempt:236-294` enforces an equivalent rule (status failed, `failureClass === 'harness_error'`, archived, not already replaced, no duplicate run id), but it is exported only through `public/ops-season.ts:47`; there is no dispatcher tool or CLI command for it.
**Evidence.** caller grep; runtime-probed replacement of a `provider_failure` attempt → `Only an archived harness_error attempt can be replaced: f1.` with no state change.
**Impact.** No agent-visible rejection code and no report/release check for a bad replacement.
**Fix.** Call the published helper from `replaceHarnessFailedAttempt`, expose a `replace_failed_attempt` dispatcher tool with specific codes (`NOT_HARNESS_ERROR`, `NOT_ARCHIVED`, `ALREADY_REPLACED`), and add a `replacements` section to `SeasonReport` that release validates.
**Regressions.** + archived harness_error + same seed → replacement declared, original retained. − provider_failure → non-destructive rejection.

## E16-F3 — MEDIUM — Leaderboard and report ignore drift, rerun and replacement
**Finding.** `season/reports.ts#buildSeasonLeaderboard:109-130` ranks only on `isRankable`; `#buildSeasonReport:133-208` tallies outcomes/tokens/costs; `#writeSeasonReport:292-299` checks only `assertPublicArtifactDisclosesNoSeed`. No import of `bundles.ts`, `errata.ts` or `retention.ts`.
**Evidence.** source-verified import block (`reports.ts:1-26`) and function bodies.
**Impact.** `lat.md/season-workflows.md#Reports` says reports carry validity evidence, but policy selection is absent.
**Fix.** Add `policyChecks` to `SeasonReport` computed from the three helpers and refuse to write when false.
**Regressions.** + committed hashes → report writes. − changed hash → `policyChecks.drift=false`, write blocked.

## E16-F4 — MEDIUM — V1 compares models to each other, not to a committed rules hash
**Finding.** `gates.ts#evaluateFairness:278-339` checks each model's `rulesHash === models[0].rulesHash`; a whole bundle built under a changed rule set passes V1. `ValidityEvidence['v1']:153-156` has no committed rules/scoring hash field.
**Evidence.** source-verified gate body and type.
**Impact.** A rule change affecting all models is invisible to V1; only the release rerun gate (E16 resolved item) catches it.
**Fix.** Add `committedRulesHash`/`committedScoringHash` to v1 evidence and require equality in `evaluateFairness`, fed from `evaluateRuleChangeRerun`.
**Regressions.** + committed hash matches all models → V1 pass. − bump committed hash → V1 fail.

## E16-F5 — LOW — E3 correction is not guarded by a changed-rule check
**Finding.** `errata.ts#recomputeReportingErratum:41-51` only checks `profit === terminal - opening`. `ERRATA_VERSION_POLICY.correctionKinds.E3` permits in-place correction from saved components, but nothing asserts `changedRules.length === 0` before applying it.
**Evidence.** source-verified; `ERRATA_REGISTER` is empty (`:18`).
**Fix.** Require `kind:'E3'` plus `changedRules.length === 0` inside `recomputeReportingErratum`, throwing otherwise.
**Regressions.** + E3 with no rule changes → correction accepted. − E3 with changed rules → throws, rerun required.

## Now-fixed (stale findings removed)
- **Stale F2 "`requiresRerunForRuleChange` is policy-only" — FIXED.** `scripts/release.ts:63-91,147-174`; probe: changed rules + stale manifests → `{required:true, stale:[…], pass:false}`, `blockedBy: rule-change-rerun`. Empty changed-rule list → `{required:false, pass:true}`.
- **Stale F3 "replacement-only policy is library-only, not a gate" — PARTIALLY FIXED.** Equivalent enforcement is live in `replaceHarnessFailedAttempt`; the published helper still has no caller (E16-F2).
