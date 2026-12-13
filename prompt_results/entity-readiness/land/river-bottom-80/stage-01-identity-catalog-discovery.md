# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `river_bottom_80` load once with 80 acres, A soil, flood_risk, 520,000¢/ac, and are price and class state-derived?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Catalog row: 80 ac, A, flood_risk, rent null, price 520,000 | `src/farmbench/catalog/data/parcels.json` | source-verified | confirmed |
| Parser validates ids, rent-or-price, features | `src/farmbench/catalog/parcels.ts#parseParcelCatalog`, `#ParcelFeatureSchema` | source-verified | confirmed |
| Parcel state shape | `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified | confirmed |
| Field state shape | `src/farmbench/engine/state/field-state.ts#FieldState` (`parcelFeatures?`) | source-verified | confirmed |
| Status exposes flood risk | `src/farmbench/tools/registry/observability.ts` (~542, ~607-612) | source-verified | confirmed |
| Auctions expose flood risk | `src/farmbench/tools/registry/land-auctions.ts` (~246-252) | source-verified | confirmed |
| Auction lot exists | `land-auctions/auctions.json` (`auction_river_bottom_rent`, rent, 28,000¢/ac, days 250-265) | source-verified | confirmed |
| Price and class come from the catalog, not a caller | handlers read `parcel.purchase_price_cents_per_acre` / `parcel.soil_class` | source-verified | confirmed |

## Trace

Catalog JSON → parser → acquisition handler → `LandParcelState{acres:80, soilClass:'A', tenure, marketValueCents?}` and a field → status/auctions read both.
