# home_place_40 — stages 8–10

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 8 — Drainage and water interaction

**Result: functional.** `DEFAULT_TILE_SYSTEM` is 15 m / 1.1 m / 12 mm/day /
95,000¢/ac (`tile-drainage.ts:70-75`). `install_tile` is a public tool
(`tools/registry/field-work.ts:1357`, engine `tile-drainage.ts:161-170`).
`tileDrainageForSoilWater`, `drainedWaterloggingFactor`,
`drainageTrafficabilityGain`, `tileBlowoutProbability`, `applyTileBlowout`,
`repairTileBlowout` are exported (`tile-drainage.ts:229,293,368,465,572,591`).
The Night seam `drainageNightEffects` is called from
`automation.ts:284-310,502`, and storm blowouts are applied in
`agronomy-field-weather.ts:97,191`. A blowout is visible and repairable via
`get_drainage_status`/`repair_tile` (`tools/registry/infrastructure.ts:881-1006`).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `install_tile {fieldId,...}`, `get_drainage_status`, `repair_tile`, `manage_water_ops`. |
| Registration/availability | `M/A/E`; cash and contractor capacity. |
| Handler | `field-work.ts:1357-1430`, `infrastructure.ts:881-1006`. |
| Engine mutation | `field.drainage` tile system, condition, blowout, outlet. |
| Scheduler/Night | `automation.ts#advanceDrainageNight`; `agronomy-field-weather.ts`. |
| Persisted state/invariant | drainage record validated in `tile-drainage.ts`. |
| Observation/alert | `get_drainage_status` reports condition/blowout/probability. |
| Ledger/NAV | install/repair costs debit cash. |
| Source symbol | `tile-drainage.ts#installTile/#dailyTileDrainageMm/#drainageNightEffects`. |
| Evidence class | source-verified. |

## Stage 9 — Auction and neighbour competition

**Result: partially functional; two economics defects.**
`leaseAuctionReserveCentsPerAcre` prices `purchasePrice × AUCTION_CAP_RATE(0.032)
× SOIL_RENT_MULTIPLIER × commodityCycleIndex(0.6..1.4)`
(`lease-engine.ts:734-792`); A+/A/B+/B/C multipliers are 1.12/1.07/1.01/0.96/0.82
(`lease-engine.ts:717-724`). `neighbourAuctionBids` and `settleLeaseAuction`
(`lease-engine.ts:820-950`) are shared by `bid_on_land_auction`
(`land-auctions.ts:236-...`), so bid and settlement use the same reserve.

Defects:

1. **Sale-lot reserve vs NAV market value.** For sale lots the reserve is the
   catalog `reserve_price_cents` (a total), and on a win `marketValueCents` is
   set to the catalog purchase price × acres (`land-auctions.ts:520-560`). The
   `dads_place_240` sale lot has reserve 6,300,000¢ but a catalog market value of
   790,000 × 240 plus 2% closing = 193,392,000¢ (`parcels.json:63-71`,
   `land-auctions/auctions.json`). Winning at the reserve books a ~187M¢
   immediate NAV gain for ~6.3M¢ cash. See finding HP-05 (re-graded Critical in
   the enhancement pass).
2. **Rent-lot reserve unit mismatch.** For rent lots the engine reserve
   replaces the catalog reserve (`land-auctions.ts:96-120,290-310`). For a parcel
   with a purchase price it is a real per-acre figure; for `home_place_40`
   (purchase price `null`) the fallback is `openingBid / acres` =
   26,000 / 40 = **650¢/ac**, versus the catalog `rent_cents_per_acre: 28,000`
   (`auctions.json`). The lot is unreachable while the parcel record is held
   (`ALREADY_HELD`, `land-auctions.ts:290-295`); `terminate_lease` does not
   remove the parcel record (`leases.ts:1886-1893`), so it is reachable only
   after the record is removed (e.g. buyout then sale). See finding NEW-01
   (Low, latent).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_land_auctions`, `bid_on_land_auction {auctionId, bidCents|bidCentsPerAcre}`. |
| Registration/availability | `*` read / `M/A/E` bid; window `opens_day..closes_day`; `ALREADY_HELD`. |
| Handler | `land-auctions.ts:123-210` (read), `236-600` (bid). |
| Engine mutation | lease or owned parcel appended, lot recorded, last auction day. |
| Scheduler/Night | lot expiry/close (`lease-engine.ts:1069-1095`). |
| Persisted state/invariant | `state.landAuctions.lots`, parcel/lease identity. |
| Observation/alert | lot status, `daysUntilClose`, engine reserve, neighbour outcome. |
| Ledger/NAV | rent: lease + annual rent; sale: land debit / cash credit, `marketValueCents` to NAV. |
| Source symbol | `lease-engine.ts#leaseAuctionReserveCentsPerAcre/#neighbourAuctionBids/#settleLeaseAuction`. |
| Evidence class | source-verified (arithmetic from catalog + code). |

## Stage 10 — Observation and alerts

**Result: largely functional.** `get_field_status` and `get_land_auctions`
disclose the parcel's soil class and features (home yard/shed/hopper)
(`observability.ts:502-575`, `land-auctions.ts:180-200`). `buildObservation`
bounds notices with `MAX_OBSERVED_NOTICES = 100` and flags deadlines within
`NEAR_TERM_DEADLINE_DAYS = 3` (`observe-views.ts:26-29,3472,3533-3537`). Lease
notice status is surfaced in `get_lease_status` (`leases.ts:1787`), and zone
alerts are included (`observe-views.ts:3390`). A missed lease notice auto-renews
without penalty terms (stage 3), so the notice alert is accurate but is not a
rent-bearing deadline.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_observations`. |
| Registration/availability | `*` read tools. |
| Handler | `observability.ts`, `land-auctions.ts`, `leases.ts:1751-1800`. |
| Engine mutation | none. |
| Scheduler/Night | notices appended by renewal/auction passes. |
| Persisted state/invariant | notice list bounded. |
| Observation/alert | fields, features, deadlines, next enabling tool. |
| Ledger/NAV | none. |
| Source symbol | `observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS`. |
| Evidence class | source-verified. |
