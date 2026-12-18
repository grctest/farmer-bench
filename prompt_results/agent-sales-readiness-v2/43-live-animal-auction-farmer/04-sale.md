# Stage 4 — Sale settlement

Question: does `auctionSale` resolve a winner and apply commission, shrink and yardage to cash?

## Live caller chain (source-verified)

`manage_livestock` (`livestock.ts#livestockToolEntries`) → `manageLivestock`
(`registry-livestock.ts:416`) → `manageLivestockDepth` auction branch
(`registry-livestock-depth.ts:269`) → `auctionSale` (`livestock-processing.ts:678`) →
`cullSettlementCents` (`livestock-processing.ts:590`) → back in the branch:
`removeHeadAndValue` (`livestock-value.ts:140`) + `livestockSaleBookValueEntries`
(`livestock-value.ts:369`) → `postLedgerEntry` (`ledger.ts`) → `accountBalanceCents(ledger,'cash')`.

## What works (runtime probe, seed 1)

One layer auctioned, `headCount: 1`:

```
code OK, sold true, buyer-b, winning 538 c/head
gross 538, commission 11, shrink 13, yardage 150, fee 161, spread 13, net 353
settlement: {gross 538, commission 11, yardage 150, fee 161, shrink 13, spread 13, net 353}
transportScore 75, appliedBidSpreadFraction 0.136
valueRemovedCents 800
cash 10,000,000 -> 10,000,353 (+353)
herd H-001 60 -> 59 head, value 48,000 -> 47,200
NAV delta -447 (measured before/after with computeNav)
```

The settlement is real and single-shot:

- commission is `round(gross × commissionBps / 10_000)` (`cullSettlementCents`, line 624);
- yardage is `yardageCentsPerHead × head` (line 625);
- shrink is `round(gross × shrinkPct / 100)` and is reported as `spreadCents` (lines 627-628);
- the transport welfare multiplier is applied once to the remainder (line 629-631);
- the ledger entries credit `livestock` book value and debit `cash`; when net proceeds are below
  book, the difference is debited to `losses`, and when above, credited to `livestock_sales`
  (`livestockSaleBookValueEntries`, lines 392-429). NAV moves exactly once: −447 in the probe.
- `AUCTION_BASE_COMMISSION_BPS` (200) and `AUCTION_YARDAGE_CENTS_PER_HEAD` (150) drive the fee
  schedule through `auctionFeeSchedule` (`livestock-processing.ts:541-561`).

## What is broken or missing

1. **No buyer-standing effect.** The branch never calls `recordBuyerSale` / `recordSaleReputation`
   for `livestock_buyer`, unlike `sellLivestock` (`registry-livestock.ts:2986`) and product sales
   (`registry-livestock-sales.ts:1499`). Probe: reputation map and
   `extendedSystems.marketSalePaths` are byte-identical before/after, and no notice is emitted.
2. **No procedure-history multiplier.** The shared sale-pricing seam
   `livestock-sale-gate.ts#procedureAdjustedSaleCents` is applied by the sell path
   (`registry-livestock.ts:2799`) and published in observation (`observe.ts:565`), but the auction
   prices only grade + welfare. A calving complication docks the same herd at `sell` but not at the ring.
3. **No welfare-violation record.** `transportWelfare` is computed, and its payout multiplier is
   applied, but `transport.violation` is ignored. The sell path (`registry-livestock.ts:2927-2929`) and
   processor path (`registry-livestock-depth.ts:757-759`) call `recordWelfareViolation`; the auction does not.
4. **Low-value lots become harness errors.** `auctionSale` can produce a negative net when the
   per-head hammer is below fee + yardage + shrink; `cullSettlementCents` then throws
   `RangeError('cull settlement proceeds are unsafe')` (line 632-634). Probe:
   `auctionSale({head:1,bids:[{bidderId:'buyer-a',priceCentsPerHead:100}],reserveCentsPerHead:0,
   commissionBps:200,yardageCentsPerHead:150,shrinkPct:2.5})` throws; `classifyToolError` returns
   `{code:'HARNESS_ERROR', harness:true}`. A sales outcome should be a domain refusal, not a fault that
   fails the attempt.
5. **Sealed bids and reserve are not returned** (see [03-bids.md](03-bids.md)).

## Verdict

The sale half works end-to-end. The deductions are real and reconcile. The missing standing update,
procedure multiplier and violation record make the ring economically and reputationally inconsistent
with the other live-animal outlets, and the low-value path can crash the attempt.

## Fix

- At the end of the auction branch, wrap the returned state with
  `recordBuyerSale(state, 'livestock_buyer', result.netCents)` (or `recordSaleReputation` on the
  `getBuyerStanding` key) before returning, and have `auctionSpreadFractionForState` read
  `getBuyerStanding(state,'livestock_buyer').score` instead of the raw `counterpartyStanding` seam.
- Apply `procedureAdjustedSaleCents(base, procedureSaleMultiplier(herd.procedures, day))` to the
  auction base, and call `recordWelfareViolation` when `transport.violation` is true.
- In `auctionSale`, when the computed net would be negative, return
  `{sold:false, reason:'PROCEEDS_BELOW_FEES', netCents:0, settlement:null}` (or clamp net at 0 and
  report the shortfall) instead of letting `cullSettlementCents` throw.
