# river_bottom_80 findings and fixes

All findings **source-verified**; no runtime probe.

## RB-01 (Medium) - Parcel features are not carried onto acquired fields

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` field literal (no `parcelFeatures`); `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`); the opening field sets them (`src/farmbench/engine/scenario.ts` ~709).
- **Why:** Consumers read `field.parcelFeatures`: irrigation service/winterise (`src/farmbench/engine/water-operations.ts` ~651), water service readout (`src/farmbench/engine/observe-alerts.ts` ~3336), irrigation completion (`src/farmbench/engine/water-rights.ts` ~1708). A bought river-bottom field therefore gets 60 m water distance instead of the 8 m flood-risk setback and its field-side flood advisory is skipped.
- **Fix:** Set `parcelFeatures: [...parcel.features]` in both field-creation paths (and seed setbacks/microclimate consistently).
- **Positive regression:** a bought river-bottom field reports `distanceToWaterM: 8` and the flood advisory.
- **Negative regression:** a featureless parcel is unchanged.

## RB-02 (Medium) - Published auction rent is not the bid gate for a priced parcel

- **Where:** `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions` reserve branch; `bid_on_land_auction` reserve branch); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
- **Why:** The lot reports `rentCentsPerAcre: 28,000`, but for a parcel with a purchase price the reserve is `520,000 × 0.032 × 1.07 × cycle ≈ 17,805` at cycle 1. An agent reading the lot can be refused or can underpay relative to the displayed rent.
- **Fix:** Publish `authoritativeReserveCentsPerAcre` and label the catalog rent advisory when the engine reserve gates.
- **Positive regression:** the response shows the same number the bid gate enforces.
- **Negative regression:** for a parcel with no purchase price the catalog rent still gates.

## RB-03 (Medium) - `flood_risk` is a label + setback, not a hydrology or yield mechanic

- **Where:** `src/farmbench/engine/scenario.ts#parcelSetbackDistances`; `src/farmbench/tools/registry/observability.ts` (~607-612).
- **Why:** The feature changes distances and messaging only; flooding itself comes from weather events and applies to any field. An agent cannot be told "this parcel floods more often" from state.
- **Fix:** If flood risk is meant to be real, add a flood-exposure multiplier to the weather/flood driver keyed to `flood_risk` (e.g. probability or depth), and publish it in status.
- **Positive regression:** on equal weather, the flood-risk parcel waterlogs more often than a non-flagged parcel.
- **Negative regression:** a non-flagged parcel is unchanged.

## RB-04 (Low) - Documented dead helpers have advisory callers

- **Where:** `src/farmbench/tools/registry/leases.ts` ~1861, ~2103, ~2117; `src/farmbench/tools/registry/observability.ts` ~622-630.
- **Fix:** Update documentation to "advisory quote, not settlement".

## RB-05 (Low) - Private constants cited as public

- **Where:** `src/farmbench/engine/lease-engine.ts` (`SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX` are private aliases of `LEASE_AUCTION_PRICING`).
- **Fix:** Cite `LEASE_AUCTION_PRICING` or export the aliases.
