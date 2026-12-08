# 52 - The land-auction farmer

## Entity
Agent that reads a land auction, derives a reserve from soil and commodity
cycle, inspects deterministic neighbour bids, submits a sealed bid and checks
the clearing result against cash and parcel state.

## Overall verdict: **Fully functional**
- **Technical support: Fully functional.** `get_land_auctions`,
  `bid_on_land_auction` and the rent-renegotiation pair are all registered;
  the bid tool runs the reserve gate, neighbour clearing and settlement.
- **Economic result: Functional, with unit ambiguity.** Reserve from
  soil/cycle only gates rent/renewal lots; sale lots use the catalog reserve.
  `bidCents` means per-acre for rent but total cents for a sale.

## Premise check (the prompt premise is stale)
- "The tool registry may expose only `get_land_auctions` with no live settle
  route" - **false**: `landAuctionsToolEntries` contains `get_land_auctions`,
  `bid_on_land_auction`, `request_rent_renegotiation` and
  `decide_rent_renegotiation` (`land-auctions.ts:119,236,602,708`; registered
  `registry.ts:202`).
- "`settleLeaseAuction` clears at a flat price" - **false**: it consumes
  `neighbourAuctionBids` (`lease-engine.ts:887-952`).

## Stage index
- [stage-1-2-orientation-tools.md](stage-1-2-orientation-tools.md)
- [stage-3-4-reserve-neighbour.md](stage-3-4-reserve-neighbour.md)
- [stage-5-6-clearing-caller-price.md](stage-5-6-clearing-caller-price.md)
- [stage-7-8-reserve-failure-evidence.md](stage-7-8-reserve-failure-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days;
runtime **not re-probed**.

## Enhancement pass
Verdict unchanged: **Fully functional** -> **Fully functional**. Re-verified: 4 confirmed (LA-1, LA-3, LA-4, LA-5), 1 corrected (LA-2 - sale lots gate on the catalog reserve and the two tools disagree on `engine*CentsPerAcre` semantics), 0 invalidated, 2 new (NEW-01 catalog land lots never reach `buildObservation`; NEW-02 not-yet-open lots are labelled `open`). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
