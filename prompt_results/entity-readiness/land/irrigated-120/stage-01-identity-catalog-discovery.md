# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `irrigated_120` load once with 120 acres, A+ soil, `irrigation_pivot` and 680,000¢/ac, state-derived?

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
| Catalog row: 120 ac, A+, irrigation_pivot, price 680,000 | `src/farmbench/catalog/data/parcels.json` | source-verified | confirmed |
| Parser validation | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` | source-verified | confirmed |
| Parcel state | `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified | confirmed |
| Field state | `src/farmbench/engine/state/field-state.ts#FieldState` | source-verified | confirmed |
| Pivot feature implies water right | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` (pivot or home_yard) | source-verified | confirmed |
| Status shows parcel features | `src/farmbench/tools/registry/observability.ts` (~542, ~603-620) | source-verified | confirmed |
| Auction lot | `land-auctions/auctions.json` (`auction_irrigated_rent`, rent, 28,000¢/ac, days 250-265) | source-verified | confirmed |
| Price/class from catalog | handlers read the parcel row | source-verified | confirmed |

## Trace

Catalog → parser → acquisition → parcel/field state → status/auctions. `parcelSupportsIrrigation` turns the pivot feature into a default right when a field carries it.
