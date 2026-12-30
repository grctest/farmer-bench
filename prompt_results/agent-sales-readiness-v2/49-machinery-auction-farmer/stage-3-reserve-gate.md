# Stage 3 — Reserve gate

Question: `auctionMeetsReserve`: does a failed reserve actually block settlement?

## Verdict

**Pass.** The reserve is compared against the gross hammer; a failed reserve returns
`OK` with `sold: false`, marks the listing `not_sold`, keeps the machine in state,
charges the failed-sale fee, and blocks any further settlement until a relist.

## Source trace

- `src/farmbench/engine/machinery.ts#auctionMeetsReserve`: `grossCents >= reserve`
  (no reserve → `true`; equal → `true`; invalid numbers throw).
- `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
  (`settle_machine_auction`, around line 354) calls `auctionMeetsReserve(grossCents,
  listing.reservePriceCents ?? null)` before any cash/ledger mutation.
- `reserveBasis: 'gross'` is echoed in both the listing and settlement payloads; the
  reserve is not compared to the net after 3% commission and 15,000c transport.
- `listing.status === 'not_sold'` short-circuits a second settle with
  `NEEDS_RELIST`, so a failed reserve cannot be settled twice.
- Pure probe: `auctionMeetsReserve(742500, 742500) === true`,
  `auctionMeetsReserve(742500, 742501) === false`,
  `auctionMeetsReserve(742500) === true`.

## Runtime probe (`--seed 1`)

`planter_8row` (quote gross 735,675) listed with reserve 900,000:

- `settle_machine_auction` returned `OK`, `sold: false`, `grossCents: 735,675`,
  `reserveCents: 900000`, `reserveMet: false`, `reason: 'reserve_not_met'`.
- Cash delta **−7,500c**; listing persisted with `status: 'not_sold'`,
  `realisedPriceCents: 735675`, `relistCostCents: 7500`.
- A second `settle_machine_auction` on the same listing returned `NEEDS_RELIST`
  without touching cash or state.
- A notice `MACHINE_AUCTION_UNSOLD` was emitted with
  `enablingTool: 'relist_machine_auction'`; the machine remained in
  `state.machinery.machines`.

## Broken edge

The reserve is never surfaced through `get_observation` because the whole
`sales.auctions` slice is pruned (`machineListingsDropped: 1`), so the agent cannot
see "reserve not met / relist needed" in observation; it must read the settle
response or notices. See stage 1.

## Fix

Publish the listing status and `reserveMet` through a non-pruned observation
surface (see stage 1 fix 1). The gate itself needs no change.

