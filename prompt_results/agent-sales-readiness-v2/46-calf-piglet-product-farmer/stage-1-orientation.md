# Stage 1 — Orientation

`buildObservation` publishes sale opportunities generically but no young-stock product ids in the seed-1 opening state.

**Observed `[RP]`.** A seed-1 `get_observation` call returned `sales: { energyExport: ... }` only; no `sales.products` or young-stock slice. The opening inventory has no animal-product lots, so there is nothing to surface.

**Source `[SV]`.** `buildSalesObservationSlices` (`engine/observe-views.ts`) publishes culls, disposal, auctions and energy slices; it does not enumerate catalog animal-product lots or the `sell_product` enabling tool. `get_inventory` can still reveal lots once minted by `process_livestock`.

**Fix.** Add a `youngstock` slice listing `productId`, species, lot id and quantity for `beef-calf`/`piglet` lots, with `enablingTool:'sell_product'`.
