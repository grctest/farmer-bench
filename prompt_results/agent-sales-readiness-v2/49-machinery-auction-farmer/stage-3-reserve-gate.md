# Stage 3 — Reserve gate

A failed reserve blocks settlement before any cash move and records a `not_sold` outcome.

**Verified `[SV][RP]`.** `auctionMeetsReserve` (`engine/machinery.ts:1619-1633`) returns false when gross < caller reserve; `auctionHammerWithReserve` (`:1639-1656`) wires it into the realised hammer. `settle_machine_auction` (`tools/registry/machinery-auction.ts:202-219`) branches on `hammer.reserveMet`; on failure it posts the fee and marks the listing `not_sold` (`:247-273`) with `reason:'reserve_not_met'`, returning `OK` with `sold:false`. A second settle attempt on `not_sold` returns `NEEDS_RELIST` (`:137-146`). Seed-1 probe with reserve 99,999,999c produced `sold:false`, `reason:'reserve_not_met'`, gross 980,900c, fee 7,500c and cash −7,500c.

**Fix.** None.
