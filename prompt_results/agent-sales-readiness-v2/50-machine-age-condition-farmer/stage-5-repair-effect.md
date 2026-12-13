# Stage 5 - Repair effect

Question: does a repair improve condition and condition-scaled resale value in live state?

## What works

- `repairMachine(machine, conditionGain, costCents)` returns `withRecomputedResale(machine, condition + gain)` (`src/farmbench/engine/machinery.ts:501-513`), so condition, `resaleValueCents` (and therefore NAV) move in one write.
- The shop path is the same authority: `completeRepairJob` calls `repairMachine` after downtime (`src/farmbench/engine/shop.ts`, documented in `lat.md/machinery-labor.md` shop section).
- Repair pricing is engine-derived from `fullConditionValueCents`, downtime and season (`repairQuoteCents`, `repairDowntimeDays`, `machineRepairQuote`), and the charged parts+labour equals the posted repairs debit.

## What is broken or missing

- Repairs increase NAV by less than they cost by construction: NAV gain = `full x gain/100 x hoursAgeFactor x 0.75`, while the repair quote is a share of `full` plus downtime. This is intentional anti-arbitrage (`lat.md/machinery-labor.md` wear paragraph).
- **On an opening-fleet machine the first repair can reduce NAV**: `withRecomputedResale` applies the hours/age/haircut for the first time, so the stored resale drops from the un-haircut anchor even though condition rose. See FB-50-01.

## Fix

See FB-50-01: make the opening resale honest at scenario build so a repair only ever moves NAV by its condition gain (minus the quote cost).
