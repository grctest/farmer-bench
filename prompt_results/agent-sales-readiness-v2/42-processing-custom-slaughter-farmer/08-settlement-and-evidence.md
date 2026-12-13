# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `verification.md`).

## What the source shows

- Receivable: `send_to_processing` debits `receivables` for the settled payout
  and credits `livestock_sales` net of the removed book value
  (`src/farmbench/tools/registry/markets.ts:1880-1905`).
- Cash: the night path `settleDueProcessing` posts `cash` debit /
  `receivables` credit on the due day
  (`src/farmbench/engine/market-system.ts:1141-1190`, called at `:553`).
- Inventory: head and value are removed from the herd (`markets.ts:1825-1858`).
- NAV: moves through the herd value removal, the receivable asset and cash.
- Buyer standing: processor standing is read before and written through
  `recordWelfareReputation` (`markets.ts:1917-1927`), and the applied price
  multiplier is reported (`:1940-1950`).

## What is broken or missing

- **No end-to-end receipt joins the send to the settlement.** The send returns
  `scheduledId` and `payoutCents` (`markets.ts:1930-1950`); settlement returns
  nothing to the agent and emits no notice. An agent cannot reconcile the
  receivable to cash except through the ledger.
- **The receivable can be stranded if the scheduled item is lost.** There is no
  read of outstanding processing items and no cancellation path; the only
  writer is the night pass.
- **Slot overbooking can make two deliveries share one day's capacity** (see
  `04-slots.md`), which inflates the day's head without a processor-side
  consequence.
- **Welfare standing and price use different multipliers** (see
  `06-yield-and-welfare.md`).

## How to fix

1. Emit a settlement notice with `scheduledId`, amount and cash entry id, and
   return a reconciliation in the queue read.
2. Add an outstanding-receivables read and a cancel path with a published fee.
3. Fix the slot-day booking and add a per-day capacity invariant.
