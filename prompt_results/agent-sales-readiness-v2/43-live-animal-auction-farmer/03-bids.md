# Bids

## Scope

Does `auctionBidsFromPrice` generate sealed bids with live callers the auction tool uses?

## Verdict

**Partially.** Sealed bids are real and are consumed by the live auction, but through
`auctionBidsForState` → `auctionBidsAtSpread`, not `auctionBidsFromPrice`.
`auctionBidsFromPrice` is a second, fixed-spread ladder used only by the read-only
`get_auction_quote` tool. The two ladders disagree, so the price an agent sees before
selling is not the ladder it will be settled against.

## Source trace (source-verified)

| Symbol | Location | Live caller | Notes |
|---|---|---|---|
| `auctionBidsFromPrice` | `src/farmbench/engine/livestock-processing.ts:1220` | `src/farmbench/tools/registry/quotes.ts:630` (`get_auction_quote`, read-only) | fixed spread `AUCTION_BID_SPREAD_FRACTION = 0.16`, ignores standing |
| `auctionBidsForState` | `src/farmbench/engine/livestock-processing.ts:1233` | `src/farmbench/tools/livestock/registry-livestock-depth.ts:416` (live auction) | spread from `auctionSpreadFractionForState` |
| `auctionBidsAtSpread` | `src/farmbench/engine/livestock-processing.ts:1196` | both of the above | 3 bidders `buyer-a/b/c` |
| `auctionSpreadFractionForState` | `src/farmbench/engine/livestock-processing.ts:506` | `auctionBidsForState` | reads `counterpartyStanding['livestock_buyer']` (default 70) |
| `AUCTION_BID_SPREAD_FRACTION` | `src/farmbench/engine/livestock-processing.ts:43` | `auctionBidsFromPrice`, `auctionSpreadFractionForState` | 0.16 |

The live auction builds its three seeded draws from the `livestock` RNG stream at
`(seed, day, yearIndex, phase, 'auction', herd.id, index)` in
`registry-livestock-depth.ts:360-378`, so bids are deterministic and not caller-controlled.
Caller attempts to override the spread are rejected and echoed:

```
FORCE_RESERVE {... "ignored":["reserveCentsPerHead","commissionBps","shrinkPct"]}
```

## What the runtime probe shows (seed 1, day 1)

- Live ladder: 3 bidders, `appliedBidSpreadFraction = 0.136` (standing 70), winning bid
  538¢/head → sale settled.
- `get_auction_quote({speciesId:'layer', head:1})` → `referenceCentsPerHead: 120`, bids
  `[115, 120, 125]` (i.e. the 0.16 fixed spread around 120).
- The quote's reference is `defaultCullPriceCentsPerHead('layer')`, whereas the auction's
  bid base is `auctionBookValueCentsPerHead(herd, context)` (catalog meat price × live
  weight × dressing share × condition × genetics × welfare). The two do not share an
  authority.

## Defects for an AI agent

1. Two live bid ladders that disagree; the pre-sale quote is 4.5× off the settlement.
2. `auctionSpreadFractionForState` reads `livestock_buyer` standing, but the auction does
   not write that standing; it only changes if the agent previously used
   `manage_livestock action:sell` or was hit by a residue fine
   (`src/farmbench/tools/livestock/registry-livestock-sales.ts:983`).
   So the "standing-scaled" spread is effectively a constant 0.136 on a fresh run.
3. The whole ladder is narrower than the reserve gap (see [06-reserve-failure.md](06-reserve-failure.md)),
   which is why a reserve-miss can never occur.

## Fixes

- Export a single `auctionBidLadderForHerd(state, herd, head, context)` from
  `engine/livestock-processing.ts` and use it in both `manageLivestockDepth` and
  `get_auction_quote`.
- Either write buyer standing on auction settlement (via
  `recordSaleReputation(... 'livestock_buyer', revenueCents)`) or remove the dead read and
  use a fixed published spread.
- Widen the spread band or set the reserve above the ladder so a below-reserve outcome is
  reachable (see stage 6).
