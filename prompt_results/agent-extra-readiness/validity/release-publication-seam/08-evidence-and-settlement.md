# Stage 8 - Evidence and settlement

Lens: does a fixed-seed 365-day year produce observable evidence that
publication is gated by V1-V9 and sufficient dominance - or is the seam
cosmetic?

## What the docs promise

- `lat.md/season-workflows.md#Planning`: "`SEASON_HORIZON_DAYS` is 365,
  inherited from the frozen crop-year calendar".
- `lat.md/validity.md#Publication and validity`: publication requires a fresh,
  fully verified report.
- `lat.md/scoring.md#Rankability and validity gates`: only clean completed and
  bankrupt outcomes rank; V1-V9 check horizon, fairness, outcome handling and
  basis consistency before any leaderboard counts.

## What the code does for a fixed-seed year

- Horizon: `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` (365)
  (`season/manager.ts:8-9`); `season --days` defaults to it
  (`season/cli.ts:862-863`) and is bounded 1..3650 (`season/cli.ts:726-727`),
  so a "full year" is the default but not required.
- Seed: `resolveSeed(settings, 'season-seed')` returns `'1'` in fixed mode
  (`settings.ts#resolveSeed`, default `seedMode: fixed`), so a bare
  `farmbench season --provider ... --model ...` is a fixed-seed year.
- Execution: `runSeasonCli` -> `orchestrateSeason` -> `executeAttempt` ->
  `createRun`/`runProviderDay`; each attempt writes a run store, manifest and
  archive (`season/attempt.ts:726-793`).
- Settlement: each attempt is scored, and the manifest carries `score`,
  `navCents`, `navBasis`, `outcome`, `failureClass`, `excludedFromRanking`
  and `contentHash` (`season/orchestration.ts:70-129`). Terminal settlement
  posting is derived only on the forced-liquidation basis
  (`season/attempt.ts#terminalSettlementPosting`).
- Report: `buildSeasonReport` (`season/cli.ts:283`) and `writeSeasonReport`
  (`season/cli.ts:315`) run with no validity evidence; `writeLeaderboard`
  (`season/cli.ts:319`) persists the board.

## Observable evidence of gating: none

The only artifact that would show gate state is `SeasonReport.validity`
(`season/reports.ts:90`), and no production caller ever sets it. The written
`report.json` therefore has no gate rows, no dominance count and no V1-V9
status. Its only reader does not exist (the dashboard rebuilds from the
manifest, `src/_elysia/app/src/routes/seasons.ts:215-233`).

The separate `season evidence` command can print archive/V6/V7 evidence
(`season/cli.ts:456-471`), but nothing persists it and the season write does
not read it. The release workflow's `validity-gates`/`publish` steps are the
only place V1-V9 is evaluated - and they are unreachable/dead
(Stages 2 and 6).

A second disclosure problem: `get_season_manifest`
(`src/farmbench/tools/registry/foundation.ts:259,1044-1061`) returns the raw
manifest bundle, whose attempts carry `seed` and `baseSeed`
(`season/orchestration.ts:75-77`). Effective replicate seeds are exactly what
the publication policy treats as private
(`runner/results.ts#publicationSecretSeeds`, `results.ts:1459-1477`), and tool
results are not seed-redacted (`boundToolResultData` only bounds size,
`runner/dispatcher.ts:1054`). An agent that knows a season id (the default is
`cli-season`) can read committed seeds from disk.

## Verdict

**Cosmetic on the season path.** A fixed-seed 365-day season produces settled
manifests and a genuine leaderboard, but no observable evidence ties its
publication to V1-V9 or to dominance at all. The only gated path is a separate
CLI dry run that (a) emits nothing and (b) cannot pass.

## What works

- The 365-day season itself runs through real settlement, produces sealed
  attempt manifests with content hashes, and the leaderboard filters
  non-rankable outcomes.
- `publish` fails closed on malformed evidence and never emits an artifact.
- The dashboard labels missing release evidence honestly.

## What is broken or missing for an AI agent

- **C1**: publication of the season report/leaderboard is ungated.
- **C2**: the gated path can never publish.
- **M4**: effective seeds are readable through a registered tool.
- No horizon check on the season path: `--days 1` is accepted and would be
  reported like a full year (V5 is only consulted if evidence is supplied).

## How to fix

- Wire `validityReleaseReport` into the season write (Stage 4/5 fixes) and
  attach `v10` from the built board (`--board` equivalent) so the same season
  that produces the leaderboard produces its gate report.
- Require `days === SEASON_HORIZON_DAYS` (or record the horizon in V5) before a
  season report can be marked publishable.
- Redact `seed`/`baseSeed` in `get_season_manifest` (use
  `stripPrivateArtifactFields` plus `publicationSecretSeeds`) and verify the
  bundle's content hashes/seal on read.

## Live-caller chain (probe substitute)

`runCli('season')` -> `runSeasonCli` (`season/cli.ts:123`) ->
`resolveSeed` = '1' -> `orchestrateSeason` (`cli.ts:250`) ->
`executeAttempt` -> manifest/archive -> `buildSeasonReport` (`cli.ts:283`, no
validity) -> `writeSeasonReport` (`cli.ts:315`, `release = undefined`) ->
`writeLeaderboard` (`cli.ts:319`) -> exit 0 when a board exists
(`cli.ts:360`). No gate is consulted anywhere in the chain.
