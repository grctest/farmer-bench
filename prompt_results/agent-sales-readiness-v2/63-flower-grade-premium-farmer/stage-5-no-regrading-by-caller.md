# Stage 5 - No regrading by caller

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts` ignored-arg set (`:924-932`), `markets.ts#IGNORED_SALE_PRICE_ARGS`, `markets-specialty.ts` ignored-mark list (`:1364-1378`).

## What works

A caller `grade`, `gradeId`, `premiumCents`, or any sale price alias is never read into the quote: the direct channel puts `grade`/`gradeId` and every `IGNORED_SALE_PRICE_ARGS` key into `ignoredArgs`, the specialty path echoes `grade`/`variety`/`passedSpec`, and the finished-good path does the same. Both grade and price are derived from the lot and the engine register.

## What is broken

No defect: a forged `grade` argument on the sale cannot upgrade a florist_c lot to florist_a.

## Fix

None.
