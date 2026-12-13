# Stage 6 - Report wiring

Question: do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun, or replacement rules?

## What works

`writeSeasonReport` does consult replacement policy: `assertReplacementEvidence` runs when attempts are supplied (`src/farmbench/season/reports.ts:593-595`, implementation `:637-676`), validating each replacement chain, the harness-error origin, and the original seed (`reports.ts:672-674`). `seasonErrataAnnotations` (`reports.ts:401-427`) annotates replaced/replacement/unreplaced-harness-error attempts and the CLI passes them into the report (`src/farmbench/season/cli.ts:278-287`).

`buildSeasonLeaderboard` (`reports.ts:241-268`) ranks only `isRankable` manifests and guards adapter identity within the ranked set via `assertNoAdapterDrift` (`reports.ts:260-262`, `:276-299`).

## What is broken

`buildSeasonLeaderboard` consults neither errata annotations nor the rule-change rerun decision: a manifest from a stale rules hash or a replaced attempt is ranked if it is rankable. `writeSeasonReport` checks replacement *chains* but not rules-hash freshness - `requiresRerunForRuleChange` is never called there (its only caller is `scripts/release.ts:82`). The leaderboard path therefore has no rerun gate; only the release wrapper does.

## Fix

Pass the season's committed rules/scoring hash into `buildSeasonReport` and exclude or flag manifests whose provenance hashes differ; surface the rerun decision in the report.

Runtime: not re-probed.
