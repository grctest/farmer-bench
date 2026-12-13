# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `hill_quarter_160` load once with 160 acres, C soil and 340,000¢/ac, state-derived?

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
| Catalog row: 160 ac, C, no features, price 340,000 | `src/farmbench/catalog/data/parcels.json` | source-verified | confirmed |
| Parser validation | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` | source-verified | confirmed |
| Parcel state | `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified | confirmed |
| Field state | `src/farmbench/engine/state/field-state.ts#FieldState` | source-verified | confirmed |
| Status shows soil class | `src/farmbench/tools/registry/observability.ts` (~542) | source-verified | confirmed |
| Auction lot | `land-auctions/auctions.json` (`auction_hill_quarter_rent`, rent, 28,000¢/ac, days 250-265) | source-verified | confirmed |
| Price/class state-derived | handlers read the catalog parcel | source-verified | confirmed |

## Trace

Catalog → parser → acquisition → parcel/field state → status/auctions.
