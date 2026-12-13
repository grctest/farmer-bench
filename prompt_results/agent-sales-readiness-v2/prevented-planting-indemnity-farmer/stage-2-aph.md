# Stage 2 - APH authority

Does `aphYieldFromHistory` average the documented years and backfill short histories, with a
caller yield unable to inflate the guarantee?

- Probe command (intended): `bun run farmbench smoke --seed 1`, enroll with 0, 2 and 5 years
  of harvest history, passing a forged `aph` argument, and compare the policy APH with the
  history average.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` :436-474,
  `#harvestYieldsBefore` :482-504.
- `src/farmbench/tools/registry/insurance.ts:364-374` (enroll), :344-349 (ignored args).

## Verdict: works with a short-history gap

Works:

- With 4+ years of history the live enroll path calls `aphYieldFromHistory`, which keeps
  the most recent 10 years and returns their rounded mean - the documented average.
- A caller `aph` argument is reported in `ignoredArgs` and never read
  (`insurance.ts:344-349`), so a forged yield cannot inflate the guarantee.

Gap:

- With 1-3 years of history the live path does **not** call the helper at all; it uses the
  catalog `profile.aphBuPerAcre` constant (`insurance.ts:369-374`). The helper's
  documented backfill branch (`insurance-engine.ts:464-467`) therefore has no live caller
  for short histories, and real farm yields are discarded until year 4.
- The backfill itself uses `replacementYield ?? recent[recent.length - 1]` - a caller
  replacement or the latest year, not the average of available years, so a short-history
  APH can be inflated if the helper is ever wired as written (F69-05).

Fix: always call `aphYieldFromHistory(historyYields, {replacementYield: profile.aph})`
with the replacement used only for missing years, and backfill from the mean of available
years rather than the latest.

Findings: F69-03, F69-05.
