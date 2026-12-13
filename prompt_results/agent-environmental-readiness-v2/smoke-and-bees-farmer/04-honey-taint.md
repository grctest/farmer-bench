# Stage 4 - Honey taint: does smoke affect honey grade?

Verdict: **WORKS**, with a per-tick rate bug.

## Evidence

- `smokeHoneyTaintRisk(smokeIndex, days)` (`apiary-quality.ts` 77-90) returns
  `min(100, intensity * days * 4)` where
  `intensity = (index - 55) / (100 - 55)`, rounded to 0.1.
- `settleApiaryWinterAndStorage` (`bees-winter-storage.ts` 90-106) adds
  `smokeHoneyTaintRisk(smokeIndex, 1)` and a small health debit whenever the
  index meets the 55 onset, after applying any mitigation.
- `honeyGrade` (`apiary-quality.ts` 146-163) prices taint: A drops to B above
  0, C above 8, processing at 25 or more; multipliers 1/0.9/0.72/0.4
  (164-169).
- `clean_storage`/`ventilate_storage` charges 1,200c and removes 25 points once
  (`registry-livestock-bees-actions.ts` 1475-1543); the tick clears the
  mitigation marker after applying it (`bees.ts` 1531-1533).

## What is broken for an agent

The taint function's `days` argument is called with `1` on **every apiary tick**,
and the system runs four ticks per day. At index 80 that is about 2.2 points
per tick, 8.9 per day - so one smoky day already takes grade A to B, and three
smoky days push honey to processing. The parameter is named `days` but is
being fed ticks. The storage-day accumulator in `advanceHoneyStorage`
(`apiary-quality.ts` 309-336) has the same unit problem: it increments once
per tick, so `storageDays` runs about four times the calendar days. See
F40-01.

## Fix

- Pass `1 / PHASES_PER_DAY` (or call the taint/age helpers once per day at
  night) so the rate matches the published per-day basis.
