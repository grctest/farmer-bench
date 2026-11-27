# Stage 6 — Small-sample probe

## Intent under test

Try to publish a strong-looking result from fewer than five ranked runs. `lat.md/scoring.md#Rankability and validity gates` says `MIN_RANKED_ATTEMPTS` is the "minimum ranked sample"; `rankability.ts:6` sets it to `5`; `rankability.ts:42` documents `isSmallRankedSample` as "small-n disclosure used by leaderboards/reports (never silent suppression)".

## Probe P-D — boards built from 1..5 rankable manifests

| ranked runs | entries | runCount | smallSample | minimumRankedSamples | rank | median NAV |
|---|---|---|---|---|---|---|
| 1 | 1 | 1 | `true` | 5 | 1 | 100000 |
| 2 | 1 | 2 | `true` | 5 | 1 | 100001 |
| 3 | 1 | 3 | `true` | 5 | 1 | 100001 |
| 4 | 1 | 4 | `true` | 5 | 1 | 100002 |
| 5 | 1 | 5 | `undefined` | `undefined` | 1 | 100002 |

`isSmallRankedSample(4)=true`, `(5)=false`, `MIN_RANKED_ATTEMPTS=5`.

## Probe P-H — actual publication with exactly one ranked run

```
persistedRankedRecords=1
exportLeaderboard succeeded with 1 ranked run: runCount=1 smallSample=true minimumRankedSamples=5 rank=1 medianNav=100000000
publicationBlocked=false (no throw)
```

`farmbench leaderboard S-small` then printed the artifact with `"rank": 1`, `"runCount": 1`, `"smallSample": true`, `"minimumRankedSamples": 5` and **exited 0**. The leaderboard was written to `results/seasons/~S-small/leaderboard.json`.

## What works

The threshold is computed correctly and disclosed on the artifact. It is not silent: the annotation is schema-present and visible in the CLI output.

## What is broken

**F1 (Critical):** the disclosure is advisory only. Nothing blocks, downgrades, hides, or refuses to write/publish a board below five ranked runs. `isSmallRankedSample` has exactly one live caller (`results.ts:1039`) and that caller only sets a boolean. There is no `MIN_RANKED_ATTEMPTS` check in `validity/gates.ts`, `season/reports.ts`, `cli/commands/leaderboard.ts`, or `season/cli.ts`. A rank-1 entry with a one-run median is presented identically to a well-sampled entry apart from two optional fields.

## Fix

1. In `src/farmbench/runner/results.ts#buildLeaderboard`, when `isSmallRankedSample(runs.length)`, require an explicit `allowSmallSample: true` option or throw `SMALL_RANKED_SAMPLE`.
2. In `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` and `season/cli.ts`, return non-zero and do not call `writeLeaderboard` for a small sample unless an explicit `--allow-small-sample` operator flag is passed; still emit the annotated audit artifact.
3. Keep `smallSample`/`minimumRankedSamples` on the artifact for disclosure.
