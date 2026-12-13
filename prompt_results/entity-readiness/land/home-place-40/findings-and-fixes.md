# home_place_40 findings and fixes

All findings **source-verified**; no runtime probe.

## HP-01 (Medium) - Starting-lease buyout priced from another parcel's minimum

- **Where:** `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents` (~209-220), used by `#buy_land` (~845); response `quoteSource: 'catalog_minimum_published_price'`.
- **Why:** `home_place_40` has no purchase price, so the buyout falls back to the cheapest parcel in the catalog (`crp_ready_strip_35`, 180,000¢/ac). That number has no relation to this parcel's rent (22,500¢/ac), soil class or value, and at a 3.2% cap rate the rent implies ~703,000¢/ac.
- **Fix:** Give the starting parcel its own buyout basis - either a published `purchase_price_cents_per_acre` in `parcels.json`, or a rent-capitalisation quote (`annualRentCents / LEASE_AUCTION_PRICING.auctionCapRate` adjusted by soil multiplier) inside `startingLeaseBuyoutPricePerAcreCents`.
- **Positive regression:** the home-place buyout quote is stable and derived from its own rent/soil; buying then selling at the bounded revaluation does not mint a profit.
- **Negative regression:** a starting parcel without any basis still returns `NOT_FOR_SALE` rather than borrowing another parcel's price.

## HP-02 (Medium) - Auction lot can publish a rent that is not the bid gate

- **Where:** `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions` reserve branch ~195-220; `bid_on_land_auction` ~380-400); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (~791).
- **Why:** For a rent lot whose parcel also has a purchase price, the gate is the soil/cycle reserve, while the lot still reports `rentCentsPerAcre` from the catalog (28,000 here vs the 22,500 current lease). An agent can read one number and be refused against another.
- **Fix:** In the lot response, expose `authoritativeReserveCentsPerAcre` and mark the catalog rent advisory when the engine reserve gates (or omit it).
- **Positive regression:** a bid between the catalog rent and the engine reserve is refused with the engine number shown as the requirement.
- **Negative regression:** for a parcel with no purchase price the catalog rent remains the gate (unchanged).

## HP-03 (Low) - Documented dead helpers have advisory callers

- **Where:** `cropShareSettlementCents` (`src/farmbench/engine/leases.ts#cropShareSettlementCents`) called at `src/farmbench/tools/registry/leases.ts` ~1861; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` (~2103/2117); `drainageAssessmentCents`/`practicePremiumCentsPerAcre`/`seedProductionContractCents` (`src/farmbench/tools/registry/observability.js` path: `observability.ts` ~622-630).
- **Why:** The prompt states they have no live caller; source shows advisory/quote callers (no cash settlement). Documentation drift.
- **Fix:** Update the docs/comments to say "live advisory quote, not a settlement path" instead of "no live caller".

## HP-04 (Low) - Private constants cited as public

- **Where:** `src/farmbench/engine/lease-engine.ts` `SOIL_RENT_MULTIPLIER` (line 749), `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX` (lines 745-747) are module-private aliases; the public authority is `LEASE_AUCTION_PRICING` (line 732).
- **Fix:** Cite `LEASE_AUCTION_PRICING` in docs/tests, or export the aliases if they are meant to be public.

## HP-05 (Low) - Newly acquired fields do not carry parcel features

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` field creation (no `parcelFeatures`); `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`); the opening field does (`src/farmbench/engine/scenario.ts` ~709).
- **Why:** Consumers that read `field.parcelFeatures` (`src/farmbench/engine/water-operations.ts` ~651, `src/farmbench/engine/observe-alerts.ts` ~3336, `src/farmbench/engine/water-rights.ts` ~1708) then treat a parcel as featureless. For the home place the buyout keeps the opening field, so this only bites if the lease is lost and re-acquired.
- **Fix:** Set `parcelFeatures: [...parcel.features]` when creating a field in both acquisition paths.
- **Positive regression:** a re-acquired home place still resolves its farmstead well and setbacks.
- **Negative regression:** parcels with no features are unchanged.
