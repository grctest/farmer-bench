# Stage 7 - Reserve failure

Question: does a bid below reserve fail explicitly and leave state untouched?

Status: **works** (source-verified; no in-window runtime probe).

## What the code does

`bid_on_land_auction` prechecks the gate reserve before any neighbour or state work (`land-auctions.ts:404-422`):

```ts
if (bidCents < reserveCents) {
  return {
    state,                       // input state, unchanged
    code: 'AUCTION_BELOW_RESERVE',
    data: { auctionId, commodityCycleIndex, bidCents, bidUnit,
            reserveCents, reserveCentsPerAcre, engineQuoteCentsPerAcre,
            rejectionCode: 'BID_BELOW_ENGINE_RESERVE', reason, suggestedBidCents,
            ignoredArgs },
  };
}
```

- The return carries the original `state` reference; no lot, lease, parcel, field, ledger or cash is written.
- The rejection is explicit and explains the gate (`suggestedBidCents: reserveCents`).
- The outbid path is equally non-mutating (`land-auctions.ts:457-484`, `AUCTION_OUTBID`).
- Input validation (`land-auctions.ts:397-403`) refuses non-finite or non-positive bids with `VALIDATION_ERROR`.
- `settleLeaseAuction`'s own `BELOW_RESERVE` branch (`lease-engine.ts:937-948`) is unreachable through the tool because the precheck runs first - defence in depth, not a live path.

## Runtime evidence

- Probe 1 shows the dispatcher refuses a bid before the window opens with `AUCTION_NOT_OPEN` and no state mutation; the below-reserve branch has the same `return { state, ... }` shape.
- No in-window probe was run (reaching day 250 costs ~1,000 grid ticks; operator compute constraint). Evidence is the source-level return of the unchanged state.

## What works

- Explicit code, no mutation, a suggested corrective bid, and the gate numbers are disclosed.

## What is broken or missing for an AI agent

- On the below-reserve branch the tool reports `reserveCents` (the gate) and `engineQuoteCentsPerAcre` side by side without saying which one the precheck used; for sale lots the precheck used the catalog reserve, not the engine quote.
- No persisted notice or readout records the failed attempt, so the agent's only evidence is the tool envelope.

## Fix

- Add `gateReserveSource: 'catalog' | 'engine_soil_cycle' | 'catalog_rent'` to both the readout and the rejection.
- Optionally emit a bounded notice for a rejected sealed bid so a replay can see the attempt.
