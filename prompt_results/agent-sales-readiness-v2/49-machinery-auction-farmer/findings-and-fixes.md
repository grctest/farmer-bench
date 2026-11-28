# Findings and fixes — machinery-auction farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — MEDIUM (open): no auction lot or hammer estimate in observation
`[SV][RP]` Seed-1 `get_observation` sales slice had only `energyExport`; `get_machinery_status` has no `machineAuctions` summary. The agent must know the list/settle tools and infer the formula from schema descriptions.
**Fix:** publish an `auctionLots` slice with engine-derived `hammerEstimateCents` and reserve guidance, reusing `auctionRealisedGrossCents`.

## F-02 — LOW (open): caller price keys silently ignored by auction tools
`[SV][RP]` `machinery-auction.ts` list/settle handlers never echo `ignoredArgs`; probes with `priceCents:1` returned no such field.
**Fix:** echo ignored price-like keys, matching `sell_structure` (`tools/registry/structures.ts:189-192`).

## Now fixed (not counted as open)
- `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement` all have live settlement callers (`machinery-auction.ts:186,202,275`).
- `AUCTION_RELIST_COST_CENTS` charged on reserve failure (seed-1 cash −7,500c), relist free (seed-1 `relistFee:0`).
- `MACHINE_IN_USE`, leased and lien gates block listing/settling (`machinery-auction.ts:43-52,157-178,396-433`).
- Winning hammer posts cash, gain/loss and removes the machine (seed-1 cash +936,473c).
- Seeded noise reproducible across fresh seed-1 sessions.

## Runtime status
F-01/F-02 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`; `[CA]` lens delta is a proxy transform (stage 8).
