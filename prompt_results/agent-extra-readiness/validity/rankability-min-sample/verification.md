# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
with fixed-seed `--seed 1` runtime probes.

## Evidence classes used

- `docs-verified`: `lat.md/scoring.md#Rankability and validity gates`,
  `lat.md/season-workflows.md`, `lat.md/cli-commands.md`, `README.md`.
- `source-verified`: read the cited file/symbol and its live-caller chain.
- `runtime-probed`: ran the probe scripts / CLI below.
- `test-verified`: existing focused tests read/passed (`bun test
  tests/unit/runner/rankability-min-sample.test.ts
  tests/verification-telemetry.test.ts` → 7 pass).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/runner/rankability.ts#isRankable` | yes | yes | yes | `buildLeaderboard`, `buildSeasonLeaderboard`, `exportLeaderboard`, `medianNavByModel`, `get_season_manifest`, `publish-gate`, sessions/routes |
| `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` | yes | yes | yes | re-export + test only (**no production consumer**) |
| `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` | yes | yes | yes | `season/attempt.ts:659`, `validity/gates.ts:959` |
| `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` | yes | yes | yes | `buildLeaderboard` publication, V10 gate, `pilot.ts`, `cli/commands/leaderboard.ts`, `get_season_manifest` |
| `src/farmbench/runner/rankability.ts#isSmallRankedSample` | yes | yes | yes | `buildLeaderboard`, `medianNavByModel`, `leastLossSummary`, V10 gate |
| `src/farmbench/runner/results.ts#buildLeaderboard` | yes | yes | yes | `buildSeasonLeaderboard`, `exportLeaderboard` |
| `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` | yes | yes | yes | `season/orchestration.ts:552` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | provider observation path; no rankability block |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | includes `seasonId` for `get_season_manifest` |

## Probe commands and outputs

All probes are under `probes/` and were run from the repo root.

| Command | Output file |
|---|---|
| `bun prompt_results/.../probes/probe-rankability-surface.seed1.ts` | `probe-rankability-surface.seed1.out` |
| `bun prompt_results/.../probes/probe-leaderboard-min-sample.seed1.ts` | `probe-leaderboard-min-sample.seed1.out` |
| `bun prompt_results/.../probes/probe-replace-harness-attempt.seed1.ts` | `probe-replace-harness-attempt.seed1.out` |
| `bun prompt_results/.../probes/probe-result-card-schema.seed1.ts` | `probe-result-card-schema.seed1.out` |
| Season CLI seed 1, 1 day, 1 run (fresh data dir) | `probe-season-cli.seed1.out` |
| Season CLI seed 1+2, 365 days, 1 run, `--allow-small-sample` | `probe-season-year.seed1.out` |
| `bun src/farmbench/cli.ts publish /tmp/empty-evidence.json --board /tmp/small-board.json` | `probe-publish-small-board.seed1.out` |

## Key observed results

- `probe-result-card-schema.seed1.out`: a real seed-1 score reconciles
  (`differenceCents: 0`) but `createRunResultRecord` throws
  `Invalid run result record: ... must NOT have additional properties` for the
  `fieldTileNavCents` / `npcCapacityAdjustmentCents` buckets.
- `probe-season-cli.seed1.out`: season exits 1 at
  `Season validity evidence failed: ENOENT ... scandir '.../results'`; manifest
  attempts are `harness_error`, `excludedFromRanking: true`.
- `probe-season-year.seed1.out`: both seeds produce `:replacement` attempts;
  all four attempts remain `harness_error` with `simulatedDays: null`; report
  build fails on the same schema error.
- `probe-leaderboard-min-sample.seed1.out`: exclusion and small-sample gates
  behave as designed on valid synthetic records; `fiveRunsOneSeed` exposes the
  replicate-collapse defect; V10 is absent from the season-release evidence
  shape.
- `probe-publish-small-board.seed1.out`: `publish` returns `allowed: false`
  with V10 failing.

## Pre-existing focused tests

`bun test tests/unit/runner/rankability-min-sample.test.ts
tests/verification-telemetry.test.ts` — 7 pass, 0 fail. These tests cover
helper behaviour with hand-built records; none builds a real
`scoreFarmRun`-shaped result, which is why F1 is not caught by the suite.

## Limitations

- A full 365-day live model/dispatcher year is not exercised because F1 aborts
  every attempt before day 1. The 365-day CLI probe confirms this at the season
  layer (`simulatedDays: null` for all attempts).
- Leaderboard/gate probes use schema-valid synthetic `RunResultRecord`s to
  isolate the rankability logic from F1.

