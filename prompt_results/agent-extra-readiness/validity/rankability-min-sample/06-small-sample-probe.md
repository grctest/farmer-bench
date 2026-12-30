# 06 Small-sample probe

## Scope

Publish with fewer than five ranked runs; is the result blocked or only
annotated `smallSample`?

## Contract

- `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` = 5.
- `isSmallRankedSample(n)` = `n < 5`.
- `buildLeaderboard`:
  - without `publication: true`: adds `smallSample: true` and
    `minimumRankedSamples: 5` to the entry (`results.ts:1328-1332`);
  - with `publication: true`: throws
    `Cannot publish a leaderboard with fewer than 5 ranked attempts per model`
    (`results.ts:1273-1278`).
- `results.ts#exportLeaderboard` always calls with `publication: true`.
- `season/reports.ts#buildSeasonReport` passes `publication: true` when called
  from the season CLI (unless `--allow-small-sample`).
- `validity/gates.ts#evaluateRankedSample` is V10; it fails when the count is
  below 5 or the independent recomputation does not match
  (`gates.ts:725-741`).
- `season/orchestration.ts#medianNavByModel` annotates `smallSample`.
- `season/pilot.ts` flags a setup unstable below 5 attempts.

## Runtime probe (`--seed 1`)

`probes/probe-leaderboard-min-sample.seed1.out`:

| Probe | Observed |
|---|---|
| 4 rankable records, `buildLeaderboard` (no publication) | `smallSample: true`, `minimumRankedSamples: 5` |
| 4 rankable records, `buildLeaderboard({publication:true})` | throws `Cannot publish a leaderboard with fewer than 5 ranked attempts per model` |
| 5 distinct-seed rankable records | no `smallSample`; publication accepted (`runCount: 5`) |
| 5 records with 4 distinct seeds (one same-seed retry) | publication blocked |
| `buildSeasonReport(4 manifests, {publication:true})` | throws the same publication error |
| `buildSeasonReport(4 manifests)` | `leaderboardSmallSample: true`, `leastLossSmallSample: true` |
| V10, 4 ranked | `pass: false`, `smallRankedSample=true` |
| V10, 5 ranked, verifier matches | `pass: true` |
| V10, 5 ranked, verifier mismatch | `pass: false` |
| V10, verifier missing | `pass: false` (`verifier missing`) |

## Answer to the suspected seam

It is **not merely advisory** on publication paths: `buildLeaderboard(...,
{publication:true})`, `exportLeaderboard`, `buildSeasonReport(...,
{publication:true})` and V10 all block. The advisory annotation exists only on
non-publication boards (the `leaderboard` CLI prints a small board plus a
warning at `cli/commands/leaderboard.ts:36-40`; the season report's `leastLoss`
and `medianNavByModel` carry `smallSample` as disclosure).

## What is broken or missing

1. **Replicate collapse (F3).** `planSeasonAttempts` gives all replicates the
   same `baseSeed`, and `buildLeaderboard` counts distinct `baseSeed`s. A
   season run with `--runs 5` on one committed seed (`--seed 1`) produces five
   rankable attempts that the board treats as one sample and refuses to
   publish. This contradicts the CLI guidance in
   `season/manager.ts#resolveSeasonRunCount`: "pass --runs 5 for a publishable
   season". Probe: `fiveRunsOneSeed` in
   `probes/probe-leaderboard-min-sample.seed1.out` (`plannedBaseSeeds` all
   `"1"`, `boardRunCount: 5`, `boardSmallSample: true`, publication blocked).
2. **Season release report omits V10 (F4).** `season/cli.ts:296-350` calls
   `validityReleaseReport({...supplied, v3, v6, v7}, verifiers)` without
   `v10`; `evaluateValidityGates` only emits V10 when `evidence.v10` is present
   (`gates.ts:669`). So the season's `validity.json` can never report the
   sample-sufficiency verdict; the block is an uncaught `RangeError` from
   `buildSeasonReport`, which produces `kind: season_report_failed` instead of a
   structured "blocked by V10" release. Probe:
   `absentFromSeasonReleaseEvidence: null` in
   `probes/probe-leaderboard-min-sample.seed1.out`.
3. `season/pilot.ts#evaluatePilot` and `medianNavByModel` use the same
   distinct-baseSeed notion if wired from manifests; align them with F3.

## Fixes

1. Fix the sample identity (F3) and add a regression test with
   `--runs 5 --seed 1` producing a publishable board.
2. Supply V10 evidence in the season release report: compute the minimum
   ranked sample per model from the sealed manifests (distinct effective seeds)
   and pass `v10: { rankedAttemptCount }` plus
   `verifyRankedAttemptCount: () => recomputed` into `validityReleaseReport`.

## Evidence classes

`source-verified`, `runtime-probed`.

