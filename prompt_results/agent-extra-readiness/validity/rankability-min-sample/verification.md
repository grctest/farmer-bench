# Verification

Baseline audit on 2026-12-29 with fixed-seed `--seed 1` runtime probes;
findings fixed and re-verified on 2027-01-01 with focused tests on the live
tree.

## Evidence classes used

- `docs-verified`: `lat.md/scoring.md#Rankability and validity gates`,
  `lat.md/season-workflows.md`, `lat.md/cli-commands.md`, `README.md`.
- `source-verified`: read the cited file/symbol and its live-caller chain.
- `runtime-probed`: ran the probe scripts / CLI below.
- `test-verified`: focused tests on the touched modules (commands and counts in
  [Final verification](#final-verification-2027-01-01)).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/runner/rankability.ts#isRankable` | yes | yes | yes | `buildLeaderboard`, `buildSeasonLeaderboard`, `exportLeaderboard`, `medianNavByModel`, `get_season_manifest`, `publish-gate`, sessions/routes |
| `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` | yes | yes | yes | single live set owned by `engine/scoring.ts`, consulted by `isRankableOutcome`, re-exported to `tools/registry/foundation.ts` (`get_season_manifest`) |
| `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` | yes | yes | yes | `season/attempt.ts:659`, `validity/gates.ts:959` |
| `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` | yes | yes | yes | `buildLeaderboard` publication, V10 gate, `pilot.ts`, `cli/commands/leaderboard.ts`, `get_season_manifest` |
| `src/farmbench/runner/rankability.ts#isSmallRankedSample` | yes | yes | yes | `buildLeaderboard`, `medianNavByModel`, `leastLossSummary`, V10 gate |
| `src/farmbench/runner/results.ts#buildLeaderboard` | yes | yes | yes | `buildSeasonLeaderboard`, `exportLeaderboard` |
| `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` | yes | yes | yes | `season/orchestration.ts:552` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | provider observation path; publishes `rankability: { outcome, rankable, minRankedAttempts }` |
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

## Baseline probe results (pre-fix audit)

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

## Final verification (2027-01-01)

All findings F1–F9 are fixed and verified with narrow checks on touched files.

| Command | Result |
|---|---|
| `bun test tests/unit/runner/rankability-min-sample.test.ts tests/unit/runner/results.test.ts` | 23 pass, 0 fail (73 expect calls) |
| `bun test tests/unit/tools/season-manifest-tool.test.ts` | 2 pass, 0 fail (13 expect calls) |
| `bun test tests/unit/validity/ranked-attempts.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/validity/release-verifiers.test.ts -t "V10"` | 3 pass, 0 fail, 11 filtered out |
| `bun -e` observation probe (`createRun({seed:'1'})` → `buildObservation`) | `{"outcome":"completed","rankable":true,"minRankedAttempts":5}` |
| `bun -e` rankability probe (`shouldExcludeFromRanking` + `countRankedSamples`) | `true 2` (delegated review excluded; 3 rows collapse to 2 samples) |
| `bunx biome check` on the 11 touched source/test files | 0 errors, 7 pre-existing style warnings |

Regression coverage added/updated in:

- `tests/unit/runner/rankability-min-sample.test.ts` — replicate samples are
  distinct, same-seed replacement collapses, `RANKABLE_OUTCOMES` is the live
  policy object.
- `tests/unit/runner/results.test.ts` — live `scoreFarmRun` card validates
  (F1/F9); fresh data dir with no `results/` loads as an empty board (F2).
- `tests/unit/tools/season-manifest-tool.test.ts` — `get_season_manifest`
  publishes `rankableOutcomes`.
- `tests/unit/engine/nav-liquidation-sales.test.ts` — observation `rankability`
  shape includes `minRankedAttempts`.
- `tests/unit/validity/ranked-attempts.test.ts` — sealed-manifest V10 count and
  board-must-match-manifest rule.
- `tests/unit/validity/release-verifiers.test.ts` — `--board`-only V10 fails
  closed; V10 recomputes per provider-model sample count.

### Environment limitation

`tests/verification-telemetry.test.ts` (the F5 attempt-level delegated-review
regression) cannot be executed in the current shared tree because importing
`src/farmbench/tools/registry.ts` hits an unrelated pre-existing module cycle
(`registry.ts → registry/observe.ts → validity/baselines.ts →
runner/lifecycle-drivers.ts → runner/dispatcher.ts → runner/tool-validation.ts
→ registry.ts`) that throws `ReferenceError: Cannot access 'TOOL_REGISTRY'
before initialization`. F5 is verified by direct `shouldExcludeFromRanking`
behaviour plus source-verified wiring in `season/attempt.ts` (see
`findings-and-fixes.md`).

