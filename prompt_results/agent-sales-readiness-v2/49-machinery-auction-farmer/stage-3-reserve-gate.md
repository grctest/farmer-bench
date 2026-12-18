# Stage 3 - Reserve gate

Question: `auctionMeetsReserve` - does a failed reserve actually block
settlement?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` and
`lat.md/tool-catalog.md#Machinery and labor` describe the reserve as gating the
sale: `auctionHammerWithReserve` gates the reserve on the gross hammer, and the
listing description says the reserve is compared against gross, not the net
after commission and transport.

## Code trace

`src/farmbench/engine/machinery.ts#auctionMeetsReserve` (lines 2013-2027) returns
`true` when the reserve is `undefined`/`null`, validates both numbers as
non-negative safe integers, and otherwise returns `grossCents >= reservePriceCents`.

Live callers:

- `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`
  (lines 230-234): when `reserveMet` is false it does **not** run
  `auctionSettlement`, does not remove the machine and marks the listing
  `not_sold`.
- `src/farmbench/engine/machinery.ts#auctionHammerWithReserve` (lines 2033-2050),
  consumed by `observe-views.ts#buildSalesObservationSlices`.

The failed branch (`machinery-auction.ts`, lines 234-291) posts the flat failed-sale
fee once (see stage 5), stamps `realisedPriceCents` and `relistCostCents`, and
returns `{ sold: false, reserveMet: false, reason: 'reserve_not_met' }`.

## Probe (`--seed 1`, utility tractor)

- Reserve `999,999,999c`, hammer `934,384c`:
  `{ sold: false, reserveMet: false, reason: "reserve_not_met" }`; machine stays in
  the fleet; cash changes by exactly `-7,500c`.
- Reserve `0c` after relisting: `{ sold: true, grossCents: 934,384,
  proceedsCents: 891,352 }`; machine removed.
- No reserve at all is treated as `true` (`auctionMeetsReserve` returns true),
  so a listing without a reserve always sells.

## What works

- A failed reserve genuinely blocks settlement: no machine removal, no
  `auctionSettlement`, listing moves to `not_sold`.
- The comparison is disclosed as gross-basis in tool data (`reserveBasis:
  "gross"`) and in the tool description.

## What is missing for an agent

- The reserve is fixed at listing time and there is no tool to amend it on an
  open listing. The only correction path is fail -> pay 7,500c -> relist
  (`relist_machine_auction` accepts a new reserve). With no working pre-listing
  net quote (F49-01), a first reserve is a blind bet.
- There is no guard or warning when the reserve exceeds the engine's maximum
  possible hammer; the agent learns only after paying the failed-sale fee.
- Reserve is compared to gross while the cash outcome is net
  (`auctionSettlement`: 3% commission + 15,000c transport). The net preview that
  would close that gap lives only in the schema-dead `get_auction_quote`
  (F49-01).

## Verdict

**Works** as a gate; the surrounding decision support is weak (F49-01).
