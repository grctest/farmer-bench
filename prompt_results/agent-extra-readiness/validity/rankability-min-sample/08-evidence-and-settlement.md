# 08 Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that ranking rules
are enforced, or is the annotation advisory?

## Runtime probes (fixed seed 1)

1. **Single-attempt season, `--days 1`.**
   `probes/probe-season-cli.seed1.out`
   (`bun src/farmbench/cli.ts season --season probe-cli-seed1 --provider
   scripted --model scripted-farmer --seed 1 --runs 1 --days 1`):
   - exit 1, `Season validity evidence failed: ENOENT: no such file or
     directory, scandir '.../results'`.
   - manifest has two attempts (original + `:replacement`), both
     `outcome: agent_failure`, `failureClass: harness_error`,
     `excludedFromRanking: true`, `simulatedDays: null`, and
     `harnessError: "Invalid run result record: /score/opening must NOT have
     additional properties; ..."`.
   - `leaderboard probe-cli-seed1` prints `Cannot build a ranked leaderboard:
     every attempt was excluded`.
2. **Two-seed 365-day season, `--days 365 --allow-small-sample`.**
   `probes/probe-season-year.seed1.out`
   (`--seed 1 --seed 2 --runs 1 --days 365 --allow-small-sample`):
   - four attempts (two originals, two replacements), all `harness_error`,
     `simulatedDays: null`.
   - `Season report build failed ... Invalid run result record: /score/opening
     must NOT have additional properties; ...` (exit 1).
3. **Result-card contract, direct.**
   `probes/probe-result-card-schema.seed1.out`
   (`createRun({seed:'1'})` → `scoreFarmRun` → `createRunResultRecord`):
   - score breakdown contains 32 keys including `fieldTileNavCents` and
     `npcCapacityAdjustmentCents`;
   - `reconcileNavBreakdown` is balanced (`differenceCents: 0`);
   - `createRunResultRecord` throws the schema error above, on `opening`,
     `terminal`, `openingBases`, and `terminalBases`.

## What the failed year still proves

- The manifest still records `outcome`, `failureClass`, `excludedFromRanking`,
  `navBasis`, score bases, per-attempt content hashes and the season seal, so
  the audit trail exists.
- The ranking rule is wired at manifest time
  (`season/attempt.ts:659` `shouldExcludeFromRanking`) and at board time
  (`season/reports.ts:256` `isRankable`).
- The V10 gate and publication blocks are real functions (probed directly in
  stage 06/07) — they are not annotations.

## What is broken or missing for an agent

- **No fixed-seed year can produce a rankable outcome** in the current tree:
  the P0 schema defect fails every attempt before day 1. Therefore there is no
  observable evidence of a *completed* ranked year, only harness-error
  manifests and a refused report.
- **The season evidence step aborts instead of reporting**: with no `results/`
  directory, `loadRunResultRecords` throws ENOENT (`results.ts:1005`) and the
  season CLI exits before writing `validity.json` or `report.json`. A small
  season therefore yields no structured gate verdict.
- **The season receipt never contains V10** (see stage 06/07).

## Fixes

1. F1 (P0): add the two NAV buckets to `NavBreakdownSchema` — this unblocks the
   whole year, result cards, leaderboards and settlement evidence.
2. F2 (P1): make `loadRunResultRecords` treat a missing `results/` directory as
   an empty list so a fresh data dir yields a structured validity report
   instead of an abort.
3. F4 (P1): emit V10 in the season release report.
4. Add an end-to-end regression test that runs a fixed-seed short season with a
   scripted provider and asserts: manifest outcomes, result cards written under
   `results/`, leaderboard built, `smallSample` annotation at 4 and a hard block
   with `publication: true`.

## Evidence classes

`source-verified`, `runtime-probed`, `docs-verified`.

