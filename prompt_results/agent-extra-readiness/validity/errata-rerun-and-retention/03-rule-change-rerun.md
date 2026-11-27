# Stage 3 — Rule-change rerun

Intent: does `requiresRerunForRuleChange` force fresh runs instead of accepting errata?

## Source trace (source-verified)

- `src/farmbench/validity/errata.ts#requiresRerunForRuleChange:103-107` — `changedRules.length > 0`.
- `ERRATA_VERSION_POLICY:21-31` declares `requiresRerunForRuleChange: true` and `overwriteHistoricalEvidence: false`; E1/E2 explicitly say "preserve, annotate and run a new evaluation" / "patch, mark invalidated entries and re-run".
- `ERRATA_REGISTER:18` is empty (no confirmed reporting bug); `errataAffecting:87-100` filters by version; `recomputeReportingErratum:41-51` permits E3 correction **from saved components without rerun**.

## Caller chain
Repo grep for `requiresRerunForRuleChange`: only the definition at `errata.ts:103` and the property literal `ERRATA_VERSION_POLICY.requiresRerunForRuleChange` at `:30`. No production caller.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Helper returns true for any change | runtime-probed | Inline probe: `requiresRerunForRuleChange(['rulesHash'])` → true; `[]` → false. |
| No report/release enforces it | source-verified | grep above; `season/reports.ts` does not import `errata.ts`. |

## Verdict
**Policy-only.** The rule exists as documentation and a helper; no pipeline calls it after a rule change. Old results can remain ranked with only an annotation at best.

## Fix
Wire `requiresRerunForRuleChange(changedRuleIds)` into `scripts/release.ts#runReleaseWorkflow` and `season/reports.ts#buildSeasonLeaderboard`; when true, mark all manifests whose `rulesHash` differs from the committed one as `excludedFromRanking` and require a fresh seeded run before publish.

**Regression scenario.** Positive: no changed rules, current hashes → board builds. Negative: change `rulesHash` in one manifest → that row excluded, release blocked with the changed id list.
