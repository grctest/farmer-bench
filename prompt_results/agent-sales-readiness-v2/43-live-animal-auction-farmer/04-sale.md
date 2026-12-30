# Sale

## Scope

Does `auctionSale` resolve a winner and apply commission, shrink and yardage to cash?

## Verdict

**Works.** The highest sealed bid wins; commission, yardage and shrink are all applied
through `cullSettlementCents`; the net proceeds are posted to cash and a balanced ledger
entry records the difference against the removed livestock book value.

## Source trace (source-verified)

- `src/farmbench/engine/livestock-processing.ts:718` — `auctionSale` sorts bids descending
  by `priceCentsPerHead` with a `compareCodeUnits` tie-break, then compares the winner to
  `reserveCentsPerHead`.
- On a sale it calls `cullSettlementCents` (`:630`) with
  `grossCents = winningBid × head`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct`,
  `payoutMultiplier` (transport welfare).
- `src/farmbench/tools/livestock/registry-livestock-depth.ts:425` — the live caller, passing
  `commissionBps` from `auctionFeeSchedule`, `yardageCentsPerHead` (150), `shrinkPct`
  (2.5) and `transportPayoutMultiplier`.
- `registry-livestock-depth.ts:449-461` — `removeHeadAndValue(herd, headCount, { status: 'sold' })`
  then `livestockSaleBookValueEntries(removal.valueRemovedCents, { proceedsCents: result.netCents, proceedsAccountId: 'cash' })`.
- `src/farmbench/engine/livestock-value.ts:369` — the shared posting helper; it debits
  `cash` with proceeds, credits `livestock` with book value, and debits `losses` for any
  shortfall.

## Runtime probe (seed 1, day 1 morning, herd H-001 layer 60 head)

```
SALE {"ok":true,"code":"OK","sold":true,"winning":538,"gross":538,
      "commission":11,"shrink":13,"fee":161,"net":353,"valueRemoved":800,
      "spread":0.136,"ignored":[]}
CASH {"before":10000000,"after":10000353,"delta":353}
NAV  {"before":22137700,"after":22137933,"delta":233}
HERD_AFTER [{"id":"H-001","head":59,"value":47200}]
LEDGER_LAST {"id":"POST-000002","memo":"Auction layer x1",
  "entries":[
    {"accountId":"cash","direction":"debit","amountCents":353},
    {"accountId":"livestock","direction":"credit","amountCents":800},
    {"accountId":"losses","direction":"debit","amountCents":447}]}
```

The arithmetic is exact: `538 − 11 (200 bps) − 150 (yardage) − 13 (2.5 % shrink) = 353`.
The ledger is balanced (`353 + 447 = 800`). A second sale in the same phase loses 25 bps
commission (repeat-seller loyalty) — observed `net: 355` versus `353`.

## Observations and defects

- **A full-herd sale drops the movement record.** When `removal.herd.head <= 0`,
  `registry-livestock-depth.ts:455-458` splices the herd out before `appendHerdMovement`, so
  a 60-head auction leaves `state.livestock` empty, `movements: null`, and no notice —
  only the ledger posting (`probe6`). Nothing in state records the buyer or the sale
  beyond the ledger memo.
- **No notice is emitted** for a settled auction (`notices` stayed empty).
- **Buyer is never persisted**: `buyerId` is only in the result envelope.
- Yardage (150¢/head) is flat and dwarfs low-value lots (28 % of a 538¢ layer), which is
  intended by the published fee schedule but worth a floor/ceiling review.
- The sale result does not publish the reserve it compared against, so an agent cannot
  reconstruct why a lot did or did not sell.

## Fixes

- Append a persisted `AUCTION_SOLD` notice (or `appendHerdMovement` before splicing a
  fully-sold herd) in `manageLivestockDepth` around `:449-475`.
- Return `reserveCentsPerHead` and `reserveBasis` on the result envelope.
- Consider writing buyer standing from the settled `buyerId` via `recordSaleReputation`.
