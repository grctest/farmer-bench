# Stage 5 - Relist cost

Question: `AUCTION_RELIST_COST_CENTS` - is the fee charged on a failed reserve,
and is the relist tool reachable?

## Design intent (the docs disagree with each other)

- `lat.md/machinery-labor.md#Acquisition and auctions`: "`auctionToolEntries`
  posts the flat failed-sale fee once at the failed settlement that marks a
  listing `not_sold` (stamping `relistCostCents`), and relisting never charges it
  again".
- `lat.md/tool-catalog.md#Machinery and labor`: "a failed reserve leaves cash
  untouched, and `relist_machine_auction` posts the 7,500-cent fee once as it
  reopens the listing".

Both cannot be true; the code follows the first (F49-11).

## Code trace

`src/farmbench/engine/machinery.ts` line 1829:
`AUCTION_RELIST_COST_CENTS = 7_500`.

Live callers:

- `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`
  (lines 234-263): `feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0`;
  `failedSaleFeeCents = feeAlreadyPaid ? 0 : (dealerQuote.relistFeeCents ??
  AUCTION_RELIST_COST_CENTS)`; posts `contractor_expense` debit / `cash` credit,
  then stamps `status: 'not_sold'` and `relistCostCents`.
- `src/farmbench/engine/quote.ts#equipmentDealerQuote` (line 107) publishes
  `relistFeeCents: AUCTION_RELIST_COST_CENTS`; this is the dealer quote used by
  list/settle/relist.

`src/farmbench/tools/registry/machinery-auction.ts#relist_machine_auction`
(order 45.7, phase `M/A/E`, no availability predicate) accepts a `not_sold`
listing, optional new reserve, re-checks lease/lien/bound-machine gates, sets
`status: 'relisted'` and returns `relistFeeCents: 0`. It is reachable through the
dispatcher (`OK` in the probe).

## Probe (`--seed 1`, utility tractor, impossible reserve)

```json
{
  "cashDeltaAfterFailure": -7500,
  "relistFeeCents": 7500,
  "relistCostCents": 7500,
  "cashDeltaAfterRelist": -7500,
  "secondFailure": { "firstGross": 934384, "secondGross": 934384,
                     "secondFee": 0, "relistCost": 7500 }
}
```

## What works

- The fee is charged exactly once per listing, on the failed reserve, and the
  relist action is reachable and free.
- Forged caller `relistFeeCents` is ignored; the engine quote is authoritative.

## What is broken or missing

- `lat.md/tool-catalog.md` contradicts the code and `lat.md/machinery-labor.md`
  (F49-11).
- After the failure the listing is invisible in observation (F49-03), so the
  agent must retain `listingId` to use the relist tool at all.
- The fee is posted to `contractor_expense`, not an auction/marketing account
  (F49-13).
- Relisting on the same day cannot change the hammer: the noise coordinate is
  `(seed, day, machineId)`, so a second settlement reproduces `934,384c`
  exactly; only a changed reserve or a new day can change the outcome (F49-06).

## Verdict

**Works** mechanically; documentation and observability around it are
inconsistent.
