# Stage 1: Orientation — welfare score and thresholds

**Auditor question.** Does buildObservation show welfare score, the 65/50 thresholds and sale terms before marketing?

## Design claim

The agent should see the score, band and premium multiplier before deciding to sell.

## Source-verified evidence

`engine/observe.ts:917-923` exposes a `welfare` slice with `score`, `band`, `premiumMultiplier` and `eligible`; `engine/observe.ts:472-518` folds `farmWelfare(state).herds` into herd views. `tools/registry/certification.ts`/`registry/*` expose `get_welfare_report`, which reports `minimumScore`, `belowStandardCount` and each herd's `premiumMultiplier` via `engine/livestock-welfare.ts#herdWelfare:205-210`. The constants themselves are `WELFARE_MINIMUM_STANDARD=50` and `WELFARE_PREMIUM_FLOOR=65` (`livestock-welfare.ts:20,23`) but are not published as named fields in the observation slice.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. The seed-1 driver did not call `get_welfare_report` on a priced herd.

## Verdict

**PARTIAL — score, band and multiplier are observable; the 65/50 cutoffs are implicit in `eligible` rather than published.**

## Fix

Publish `premiumFloor`/`minimumStandard` in the welfare observation slice.

