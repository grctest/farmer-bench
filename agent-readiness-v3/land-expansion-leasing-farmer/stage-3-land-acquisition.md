# Stage 3 — Land acquisition

Intended behavior: an agent buys or wins land at auction, pays closing costs, reports capital gains on sale, and turns the acquired parcel into a farmable field that appears in fields/NAV. Design intent: `lat.md/land-water.md#Parcels and ownership`, `lat.md/crops#Soil`, `lat.md/scoring#NAV and outcomes`, `lat.md/validity-evidence#Baselines` (no free-win/no-gameability contracts).

## What works now

- **`buy_land` is real and produces a farmable field.** Probe: `buy_land { parcelId:'crp_ready_strip_35' }` → `OK`, price 6,300,000¢, closing 126,000¢, `fieldId:'F-002'`; fields went 1→2 and the new field is 35 acres with derived `clay_loam` soil. `plant_field { fieldId:'F-002', cropId:'corn_early', seedUnits:35, frostOverride:true }` created a real plant work order `WO-001`. `src/farmbench/tools/registry/leases.ts#buy_land:180`.
- **Closing costs and capital gains are live (`LE-08` FIXED):** `parcelClosingCostsCents` is charged in `buy_land` (`leases.ts:213`); `sell_land` (`leases.ts:299-415`) now posts a balanced ledger entry that credits `other_income` with the realized gain (`leases.ts:360-391`) instead of leaving it report-only.
- **Soil class is derived (`LE-08` FIXED):** `soilTextureForClass` (`src/farmbench/tools/registry/leases.ts:45`) maps catalog soil class to a texture (`A* → silt_loam`, `C* → clay_loam`, else `loam`); `createSoil(...)` is called with that texture. The old generic `createSoil('loam')` is gone.
- **Field ids are monotonic (`LE-08` FIXED):** `nextFieldId` (`leases.ts:52-61`) takes the largest `F-<n>` rather than `fields.length + 1`, so sell-then-rebuy cannot collide.
- **Calibrated land pricing is used (`LE-08` FIXED):** `create_lease` defaults rent to `STORY_COUNTY_LAND.cashRentCentsPerAcre.overall` (`leases.ts:102-106`); auction reserves use `leaseAuctionReserveCentsPerAcre` from the parcel price and soil class (`src/farmbench/tools/registry/land-auctions.ts:233-242`).
- **Auction losses are clean rejections (`LE-17` FIXED):** a day-121 below-reserve bid returned `AUCTION_BELOW_RESERVE` with zero harness faults (see stage 4).

## What is broken / missing now

- **NEW-2 (High, NEW): sale-auction reserve is a dollars-versus-per-acre units bug, making sale auctions unwinnable at fair bids.** In `src/farmbench/tools/registry/land-auctions.ts:255-275`, for a sale lot `reserveCents = definition.reserve_price_cents ?? definition.opening_bid_cents` (a **total** dollar amount), then it is passed as `reserveCentsPerAcre` to `settleLeaseAuction`. Probe on `auction_crp_ready_sale` (35-acre parcel with a 6,300,000¢ / $63,000 total price, i.e. ~180,000¢/acre): a 100¢ bid returned `reserveCents: 6300000`, `reserveCentsPerAcre: 6300000`, `clearingBidCentsPerAcre: 6967015`. An agent would have to bid ~6,967,015¢/acre — roughly 38× the parcel's fair per-acre price — to win, and a win books the land at that price, destroying NAV. Rent auctions are unaffected (their reserve is already per-acre).
- **LE-07 (partial): auction windows are absent from `Observation.deadlines`.** The agent must explicitly call `get_land_auctions` to learn `daysUntilClose`; there is no proactive alert. See stage 1.
- **LE-06 (partial): leased land and future rent remain NAV-invisible.** A won **rent** auction creates a leased parcel and lease but no land NAV; this is by design (leased land has no ownership value), but `getNavBreakdown` also omits a `leasedLandUseValue` line and a lease-rent liability, so a leasing-heavy expansion's solvency is flattered until rent posts.
- No acquisition-side notice (`LAND_ACQUIRED`/`LEASE_ACQUIRED`) is emitted by `buy_land`/auction wins, so the briefing does not confirm the acquisition; the state change itself is real.

## Exact fixes

- **NEW-2:** in `src/farmbench/tools/registry/land-auctions.ts:255-275`, convert a sale lot's total reserve to a per-acre value before calling `settleLeaseAuction`: `reservePerAcre = Math.round(definition.reserve_price_cents / parcel.acres)` (and keep the total in `data.reservePriceCents`). Verify: a bid near the parcel's fair per-acre price (~180,000¢) clears the reserve and a below-fair bid loses cleanly.
- **LE-07:** add catalog-derived auction deadlines/alerts to `namedDeadlines` in `src/farmbench/engine/observe.ts:1608`. Verify: an auction closing in 3 days appears in `Observation.deadlines` with `enablingTool: 'bid_on_land_auction'`.
- **LE-06:** add `leasedLandUseValue` and remaining-lease-rent liability lines to `getNavBreakdown` (`src/farmbench/tools/registry/observability.ts:813-827`).
- Emit a deduplicated acquisition notice from `buy_land` and both auction-win paths using `uniqueNoticeId` (`src/farmbench/core/ids.ts`).

Evidence: seed-1 dispatcher probes of `buy_land`, `plant_field` on the bought field, `sell_land`, `get_land_auctions` and a below-reserve bid at day 121; source audit of `leases.ts` and `land-auctions.ts`.
