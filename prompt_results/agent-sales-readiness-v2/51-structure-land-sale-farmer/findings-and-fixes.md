# Findings and fixes — structure-land-sale farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — MEDIUM (open): no structure/land sale opportunity in `buildObservation`
`[SV][RP]` Seed-1 sales slice contained only `energyExport`; structure resale values and the owned-parcel quote are reachable only through other reads. The owned-parcel quote code exists at `observe-views.ts:1141-1145` but the opening parcel is leased, so nothing publishes.
**Fix:** add a structures sale slice and surface owned-parcel rows with `enablingTool:'sell_land'`.

## F-02 — LOW (open): same-season land gain is zero and undisclosed
`[SV][RP]` `revaluedLandQuoteCents` (`parcel-transfers.ts:53-62`) returns book value at year index 0; seed-1 buy-then-sell produced `capitalGainCents:0`.
**Fix:** expose the year-1 revaluation gate in the observation quote or sale result data.

## Now fixed (not counted as open)
- Dedicated `sell_structure` tool exists, is registered (`tools/registry.ts:95,134`) and settles: seed-1 cash +761,000c with caller price ignored — the stale "no structure sale tool" finding is **fixed**.
- `sell_land` is exposed, engine-quoted and ignores caller price/basis (seed-1 probe).
- Growing-crop block is explicit with `CROP_STAND_BLOCKS_SALE` and enabling tools (`leases.ts:785-812`).
- `parcelCapitalGainCents` / `parcelClosingCostsCents` are live settlement inputs (`:861-898`).
- `collectRawSums` structures bucket is realizable through `sell_structure`.

## Runtime status
F-01/F-02 `[RP]` executed with local Bun 1.4.5 on `seed:'1'`; `[CA]` lens delta is a proxy transform (stage 8).
