# Stage 3 - Report build

Question: does building the season leaderboard consume settled, rankable results?

## What works

`buildSeasonLeaderboard` (`src/farmbench/season/reports.ts:241-268`) filters manifests through `isRankable` unless `includeExcluded` is set (`reports.ts:251-254`), throws when nothing is rankable (`reports.ts:255-259`), refuses adapter drift across the ranked set (`reports.ts:260-262`, `assertNoAdapterDrift` at `:276`), and passes `publication: true` to the underlying `buildLeaderboard` when requested (`reports.ts:263-267`) so the V10 ranked-sample minimum applies. `buildSeasonReport` (`reports.ts:303`) ranks only when at least one manifest is rankable (`reports.ts:331-335`), builds the all-attempts audit board separately, and computes NAV audits from result records.

## What is broken

The report builder accepts `options.validity` (`reports.ts:368`) but no production caller supplies it: the season CLI (`src/farmbench/season/cli.ts:281-288`) passes only pricing, timestamp, errata and publication flags; the Elysia season route calls `buildSeasonReport(bundle.attempts)` with no options (`src/_elysia/app/src/routes/seasons.ts:206`). So the report structure can carry validity evidence, but the only path that produces a season report does not.

## Fix

Have `buildSeasonReport` require a `ValidityReleaseReport` (or a `validity` evidence section) for `publication: true` reports, so the type system prevents an ungated published report.

Runtime: not re-probed.
