# Stage 2 - Accepted grades

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts#sell_direct` grade gate (`:667-796`), `direct-channels.ts#channelAcceptsGrade` (58), `#CULL_GRADE` (49), `#isCullChannel` (71), `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`, `flower-contract.ts#FLOWER_GRADES`.

## What works

- The grade comes from the lot (`directSaleEffectiveGrade(lot, finishedPrice)`), never from the caller: `grade` and `gradeId` are collected into `ignoredArgs` (`market-channels.ts:924-932`).
- `channelAcceptsGrade` enforces the channel's `accepted_grades`; a cull lot is refused outside a cull channel, and `florist_direct` lists only `florist_a/b/c` while `flower_cull` lists only `cull` (`markets.json:101-126`).
- An unacceptable grade returns `UNACCEPTED_GRADE` with the lot grade and the channel's accepted list, or routes a refused lot through the once-keyed forced-sale disposal. No cash moves for an unaccepted lot.
- Unit mismatches are refused before grading: a named lot in the wrong unit returns `UNIT_MISMATCH_CODE`, and a flower bunch cannot enter a non-flower channel (`:630-666`).

## What is broken

No gate defect.

## Fix

None.
