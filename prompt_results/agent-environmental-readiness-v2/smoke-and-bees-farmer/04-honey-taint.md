# Stage 4 - Honey taint

## What works (source-verified)

- In `settleApiaryWinterAndStorage`, smoke taint is reduced by mitigation then raised by `smokeHoneyTaintRisk(smokeIndex, days)` whenever the index meets the onset threshold, with a small health debit for the excess (`bees-winter-storage.ts` lines ~89-100).
- `honeyGrade` forces the `processing` grade for a residue violation or >= 25% smoke taint, and price multipliers fall 1/0.9/0.72/0.4 - so taint really cuts payable cash.

## Gaps for an agent

- **Taint and storage age accrue per tick, not per day.** `settleApiaryWinterAndStorage` is called from the apiary tick on every phase (`bees.ts` line 1485), and only the autumn/spring deficit assessment is Night-gated (`bees-winter-storage.ts` lines 56-57). `advanceHoneyStorage` increments `storageDays` and the taint block adds risk on each of the four daily ticks, so a calendar day ages honey four days and adds four taint doses (High).
- Mitigation is priced but only reduces existing taint, not the daily addition (Low).

## Fix

Gate the storage/taint block on `night` (or pass `days = night ? 1 : 0` into `advanceHoneyStorage` and the taint risk), and add a test that four phases equal one day of storage.
