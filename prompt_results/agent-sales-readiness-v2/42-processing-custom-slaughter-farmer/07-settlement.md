# Stage 7 - Settlement

Does `settleDueProcessing` convert the fourteen-day receivable into real cash?

## What works

- `send_to_processing` posts the receivable at send: debit `receivables`,
  credit `livestock_sales` (net of removed book value), and schedules a
  `processing` item with `amountCents = settledPayoutCents` and
  `dueDay = slot.slotDay` (`src/farmbench/tools/registry/markets.ts:1860-1916`).
- `settleDueProcessing` is called on the night path
  (`src/farmbench/engine/market-system.ts:553`) and is defined at `:1141-1152`.
  It selects due `processing` items by `(dueYearIndex*365 + dueDay) <= now` and
  hands them to `settleProcessingItems` (`:1154-1190`), which posts
  `cash` debit / `receivables` credit for each amount and removes the item
  (`:1161-1188`).
- The settlement lag is standing-scaled: `max(1, round(14 / termsMultiplier))`
  (`markets.ts:1406-1409`), and the applied lag is returned to the agent
  (`:1990`).

## What is broken or missing

- **`settleDueProcessing` is not exported.** It is a private night-path helper
  (`market-system.ts:1141`), so the prompt's file/symbol reference cannot be
  imported or tested directly; the live caller is `runMarketSystem` at `:553`.
- **A zero-amount processing item still removes the scheduled row** without any
  cash (`market-system.ts:1161-1188`); that is correct but silent - there is no
  notice that a delivery settled for nothing.
- **Receivable aging is not observable.** No read tool reports outstanding
  `processing` items, their amounts or due days; the agent sees the receivable
  only in the ledger and the scheduled list.
- **No early-settlement/discount path**: the receivable is cash-only at due
  day; it cannot be pledged or factored.

## How to fix

1. Export `settleDueProcessing` (or expose it through the market-system test
   seam) so the settlement can be asserted.
2. Emit a notice for a zero-amount settlement.
3. Add a `get_processing_receivables` read (or include processing items in the
   queue read) with amount, due day and enabling tool.
4. Optionally allow pledging/factoring the receivable through the lender seam.
