# Stage 1 — Orientation

Intent: does the agent see the no-overwrite and rerun policies?

## Docs vs source (source-verified)

| Claim | Class | Evidence |
|---|---|---|
| Rule changes force new runs | source-verified | `lat.md/validity-evidence.md:37`; `src/farmbench/validity/errata.ts#ERRATA_VERSION_POLICY:21-31` sets `overwriteHistoricalEvidence:false`, `requiresRerunForRuleChange:true`. |
| Adapter drift forces a new leaderboard entry | source-verified | `lat.md/validity-evidence.md:31`; `bundles.ts#AdapterDrift:73-82`. |
| Replacement only for harness errors | source-verified | `lat.md/validity-evidence.md:37`; `retention.ts#assertReplacementOnlyForHarnessError:66-89`. |
| Reports select evidence | source-verified | `lat.md/season-workflows.md#Reports`; `season/reports.ts#buildSeasonLeaderboard:109-130`. |

## Works / broken
The policies are documented and encoded as constants/functions. No observation, status tool or report field exposes whether a given board entry is stale after a rule change, or whether a replacement was policy-compliant. The agent must read source to know the rules exist.

## Fix
Add a `policyStatus` block to season reports with `{driftRequiredNewEntry, rerunRequired, replacementPolicyOk}` computed from the three helpers.
