# Stage 6 — Reserve failure and unsold loss

Question: does a below-reserve auction leave the animal unsold and record a real loss in state or
ledger?

**Answer: no, on both counts.** The below-reserve branch cannot be reached, and if it were reached it
records nothing.

## 6.1 The reserve cannot fail (source-verified bound)

`registry-livestock-depth.ts:415-423`:

```ts
const auctionLadder = auctionBidsForState(gate.state, {
  head: headCount,
  priceCentsPerHead: welfareAdjustedAuctionBaseCentsPerHead,
  seedDraws: draws,
});
const spreadFraction = auctionLadder.spreadFraction;
const reserveCentsPerHead = Math.round(
  welfareAdjustedAuctionBaseCentsPerHead * AUCTION_RESERVE_FRACTION,
);
```

`auctionBidsAtSpread` (`livestock-processing.ts:1156-1177`) builds each bid as
`round(base × (1 + (draw − 0.5) × spreadFraction))` with `draw ∈ [0,1)`.
`auctionSpreadFractionForState` (`:466-478`) is
`round(0.16 × (0.5 + standing/200) × 1000)/1000`, bounded by standing 0..100 to `[0.08, 0.16]`.
Therefore the *worst possible* top bid is `base × (1 − 0.08) = 0.92 × base`, while the reserve is
`0.85 × base`. `0.92 > 0.85`: every three-bid ladder clears the reserve for every seed, day, herd and
standing. `NO_BIDS` is likewise unreachable because `auctionBidsAtSpread` always emits one bid per
default bidder (`['buyer-a','buyer-b','buyer-c']`).

The reserve is also not agent-settable: `reserveCentsPerHead` is echoed as ignored
(`auctionIgnoredArgs`, `:396-402`), and the result does not contain the applied reserve.

## 6.2 Runtime probes

Seed 1 dispatcher, `{action:'auction', herdId:'H-001', headCount:1, reserveCentsPerHead:999999}`:

```
code OK, sold true, winningBidCentsPerHead 538
ignoredArgs: ["bidSpreadFraction","reserveCentsPerHead","commissionBps","yardageCentsPerHead","shrinkPct"]
```

A caller reserve of 999,999c did not stop the 538c sale. Eight fresh runs with seeds `1..8` each sold
one head (`sold:true`; winning 494–539c; net 312–354c; spread 0.136 every time).

Pure engine check of the branch body:

```
auctionSale({head:1, bids:[{bidderId:'buyer-a', priceCentsPerHead:100}], reserveCentsPerHead:200,
  commissionBps:200, yardageCentsPerHead:150, shrinkPct:2.5})
=> {sold:false, winningBidCentsPerHead:100, buyerId:null, grossCents:0, commissionCents:0,
    shrinkCents:0, feeCents:0, spreadCents:0, netCents:0, settlement:null, reason:'RESERVE_NOT_MET'}
```

## 6.3 What the unsold branch does (source-verified)

`registry-livestock-depth.ts:433-439`:

```ts
if (!result.sold) {
  return {
    state,
    code: 'AUCTION_UNSOLD',
    data: result,
  };
}
```

- No yardage, commission, shrink, transport, or no-sale fee is posted.
- No ledger entry, no `losses` debit, no `AUCTION_UNSOLD` notice, no movement, no condition or
  standing change, and no persisted pass-in marker.
- It returns `state`, not `gate.state`: any evasion fine the sale gate posted (`livestockSaleGate`
  can post one through `postEvasionFine`) is silently discarded on the unsold path.
- `AUCTION_UNSOLD` is registered in `src/farmbench/tools/tool-codes.ts:163` and maps to status
  `rejected`, but grep shows the only emitter is this branch.

This contradicts the lens requirement "reserve failure must record a real unsold loss" and the
`lat.md/livestock.md` statement that "Live sale and loss paths settle removed book value through the
common ledger" — the pass-in path is not a loss path at all.

## 6.4 The live comparison: machinery auctions

`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` (`settle_machine_auction`,
lines 234-290) is the pattern the livestock ring lacks: a real reserve check
(`auctionMeetsReserve`), a `not_sold` listing status, a once-posted flat failed-sale fee
(`AUCTION_RELIST_COST_CENTS`, 7,500c) debited to `contractor_expense`/credited to `cash`, a
`relistCostCents` stamp, and a `relist_machine_auction` recovery path. The observation slice even
publishes machinery reserve/book/hammer rows (`observe-views.ts:1502-1529`).

## Verdict

**Not ready.** The core requirement of this lens is absent: a pass-in is unreachable, and even the
unreachable branch is loss-free and drops gate state.

## Fix

1. Make reserve failure reachable: base the reserve on the persisted herd book value
   (`Math.max(1, Math.round(herd.valueCents / herd.head)) × AUCTION_RESERVE_FRACTION`) or honour a
   caller `reserveCentsPerHead` inside a published band, and return the applied reserve.
2. On `!sold`, settle a real pass-in: debit `losses` (or `contractor_expense`) and credit `cash` for
   yardage + a published no-sale fee, apply auction shrink to the herd, persist a pass-in marker /
   notice with an enabling tool (`manage_livestock action:auction` retry or `manage_livestock action:sell`),
   and move buyer standing like a settled sale (or explicitly price the pass-in penalty).
3. Return `gate.state` rather than `state`, so gate-posted fines survive.
4. Mirror the machinery auction's `not_sold` → relist recovery so a pass-in is not a dead end.
