# 05 Leaderboard build

## Scope

Trace building the leaderboard; does it consume only rankable outcomes?

## Contract and live callers

- `src/farmbench/runner/results.ts#buildLeaderboard` (line 1212) is the single
  validated board builder. It:
  - validates every record (`validateRunResultRecord`);
  - rejects non-rankable records unless `allowExcluded: true`;
  - requires one `seasonId` and one provenance identity
    (`rulesHash`/`catalogHash`/`scoringHash`/`engineBuildHash`/`seasonCommitment`)
    across the board;
  - refuses duplicate run ids;
  - requires a recorded basis when `holding`/`forced` is requested
    (`rankedTerminalNav`, line 1120);
  - computes median terminal NAV per provider+model and annotates
    `smallSample` when below `MIN_RANKED_ATTEMPTS`;
  - implements the `publication: true` hard block (line 1273).
- Live callers: `season/reports.ts:243` (`buildSeasonLeaderboard`, used by
  `buildSeasonReport` and the `leaderboard` CLI), `results.ts:1480`
  (`exportLeaderboard`, used by the leaderboard fallback and server exports),
  `public/ops-runner.ts`.

## Runtime probe (`--seed 1`)

`probes/probe-leaderboard-min-sample.seed1.out`:

- A mixed board (`completed` + `harness_error`) throws in `buildLeaderboard`;
  `buildSeasonLeaderboard` filters to the two rankable records.
- A forced-basis board works only when `terminalBases.forced` is present;
  otherwise `Cannot rank run-b1 on the forced basis: no forced NAV was
  recorded` (the documented refuse-instead-of-substitute contract).
- All-excluded season throws `Cannot build a ranked leaderboard: every attempt
  was excluded`.

## What works

- Only rankable outcomes reach the ranked board; the audit board is separate.
- Provenance identity and basis checks fail closed instead of silently mixing
  seasons, models, or valuation bases.

## What is broken or missing

1. **Blocked in reality (P0).** `validateRunResultRecord` rejects every real
   `scoreFarmRun` result because `NavBreakdownSchema`
   (`src/farmbench/runner/results.ts:94-127`) lacks `fieldTileNavCents` and
   `npcCapacityAdjustmentCents` (see [findings-and-fixes.md](findings-and-fixes.md)
   F1). `manifestsToResultRecords` therefore throws, and no board can be built
   from a real manifest. Probe: `probes/probe-result-card-schema.seed1.out`.
2. **Same-seed sample counting conflates replicates and replacements (F3).**
   `rankedSampleCount` uses `record.baseSeed ?? record.runId`
   (`results.ts:1270-1272`). Replicates planned by
   `season/manager.ts#planSeasonAttempts` keep the same `baseSeed` and differ
   only in the effective `seed` (`1:replicate:2`), so a 5-run single-seed season
   is counted as one sample. Probe: `fiveRunsOneSeed` in
   `probes/probe-leaderboard-min-sample.seed1.out`.
3. The `publication` flag is off by default; `buildLeaderboard` alone only
   annotates. That is documented, but callers must remember to pass it (see
   stage 06/07 for which paths do).

## Fixes

1. Add the two missing buckets to `NavBreakdownSchema` (F1 is the prerequisite
   for any leaderboard build).
2. Dedupe same-seed retries on the effective seed rather than `baseSeed`:
   include the effective `seed` on `RunResultRecord` (already available on
   `AttemptManifest`) and count `new Set(group.map((run) => run.seed ?? run.runId)).size`.
   Keep replacement collapse semantics (replacement shares the original
   `seed`), while replicates count as distinct samples.

## Evidence classes

`source-verified`, `runtime-probed`.

