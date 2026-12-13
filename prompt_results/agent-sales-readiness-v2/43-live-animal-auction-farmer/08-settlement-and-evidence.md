# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `07-probe.md`, `verification.md`).

## What the source shows

- Cash: a successful auction posts `cash` debit for `netCents` and
  `livestock_sales` credit plus book-value entries
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts:461-480`), then
  re-derives `finance.cashCents`.
- Herd/NAV: `removeHeadAndValue` removes head and value
  (`registry-livestock-depth.ts:438-448`); the herd is dropped at zero head.
- Receivables: none - the auction is cash at the ring.
- Buyer standing: a sale movement carries `counterpartyId`
  (`registry-livestock-depth.ts:445`), but no reputation/standing write occurs.

## What is broken or missing

- **No buyer-standing effect** even though the sale is to a named buyer; the
  `recordBuyerSale` seam used by other outlets is absent.
- **No settlement receipt id.** The response has the settlement breakdown
  (`:482-510`) but no ledger entry id, so a later reconciliation must search
  the ledger by memo.
- **A reserve failure has no evidence trail at all** (no notice, no ledger, no
  movement), so a season's unsold auctions are invisible in the record.
- **The transport multiplier discounts proceeds without a posted freight
  cost**, so the welfare-to-cash mapping is not a complete P&L.

## How to fix

1. Record the auction sale in the buyer reputation authority and return the
   standing delta.
2. Return ledger entry ids for the sale posting.
3. Record unsold attempts as movements/notices with their loss.
4. Model freight as a cost or document the multiplier as a net-price term.
