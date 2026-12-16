# Stage 5 - Bunching labour

- Status: **works**, with a Low wage-authority gap.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `direct-channels.ts#directLabourCostCents` (124), `#DIRECT_LABOUR_CENTS_PER_HOUR` (7), `market-channels.ts` labour postings (`:981-992`, `:1245-1305`).

## What works

- Labour is `round(minutesPerUnit × quantity × hourlyCents / 60)` from the catalog's `labour_minutes_per_unit` (2 minutes/bunch for the florist channel) and the lot quantity.
- It is checked against cash (`INSUFFICIENT_FUNDS` naming `borrow_operating_line`) and posted as a balanced `labor` debit / `cash` credit - a real cash cost, not a display.
- The horticulture labour rate is also reused by automation and diversified enterprises (`automation.ts:278`, `diversified-enterprises.ts:573`).

## What is broken

`DIRECT_LABOUR_CENTS_PER_HOUR` is a hard-coded 1,800 c/hour literal rather than the farm's loaded worker wage from labour state (`settleWorkerPay`/`WorkerState.hourlyWageCents`). A farm with no workers still pays the full rate, and a farm with cheap workers pays more than its actual wage.

## Fix

Resolve the hourly cost from the employed crew's loaded wage (fallback to the published literal when no crew exists) and disclose the source on the sale result.
