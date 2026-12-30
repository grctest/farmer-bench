# 12 — Resale, auction and NAV

## Verdict for this stage

**Fully functional** on the source path.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Condition-based resale | `machinery.ts#resaleValueAtCondition` (line 493) | `fullConditionValue · condition/100` | source-verified |
| Full-condition basis | `assetFullConditionValueCents` / `fullConditionValueCents` | stable stamped basis; no compounding repair | source-verified |
| Realistic quote | `realisticResaleValueCents` / `machineSaleQuoteCents` | condition once, hours/age wear, 25 % used haircut | source-verified |
| Auction hammer | `machinery.ts#auctionRealisedGrossCents` (line 2058) | book × condition × hours × age × noise, `machinery.auction` stream | source-verified |
| Reserve | `auctionMeetsReserve` | gross must clear reserve | source-verified |
| Fees | `AUCTION_COMMISSION_RATE 0.03`, `AUCTION_TRANSPORT_CENTS 15000` | `auctionSettlement` | source-verified |
| Relist cost | `AUCTION_RELIST_COST_CENTS 7500`; once-keyed | failed-sale fee once | source-verified |
| Private sale | `sell_machine` tool | uses `machineSaleQuoteCents`; caller price ignored | source-verified |
| Lease barred | auction/sell handlers | `leased` machines cannot be auctioned/sold | source-verified |
| Cash once | `applyEffects` / `sellMachine` (`cashAlreadyPosted`) | single cash leg | source-verified |
| NAV | `scoring.ts#computeNav` (line 1141) | machinery bucket from persisted `resaleValueCents`; no double-count with proceeds | source-verified |
| Post-sale removal | `sellMachine` / `closeMachineAuctionListings` | asset removed, attachments detached | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` | runs post-invoke in `runner/dispatcher.ts:1660` | source-verified |

## Trace

1. **Private sale.** `sell_machine` prices from `machineSaleQuoteCents` (condition,
   hours, age, haircut), credits cash once, removes the machine and detaches its
   attachment/header references.
2. **Auction.** `list_machine_auction` stores a listing; `settle_machine_auction`
   draws the hammer via `auctionRealisedGrossCents` (same valuation authority as
   NAV, plus seeded market noise), checks the reserve, and posts commission +
   transport. A failed reserve posts the flat 7500c fee once and allows a relist.
3. **NAV.** `computeNav` sums `state.machinery.machines` at their persisted
   `resaleValueCents` (the same condition/hours basis as a direct sale). Once sold,
   the machine leaves the array and only the cash/inventory remains, so asset and
   proceeds are never both counted.

## Proposed regression scenarios

- **Positive:** a 58-condition, 2000-hour cutter sells for less than a
  100-condition unit; auction hammer is within the noise band of the book value.
- **Negative:** a caller-supplied sale price is ignored; a leased unit is refused
  with `leased kit cannot be auctioned`.
- **NAV:** after sale, NAV drops by the machine value and cash rises by the net
  proceeds, no double count.
