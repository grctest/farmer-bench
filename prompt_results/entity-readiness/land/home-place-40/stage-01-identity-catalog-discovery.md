# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `home_place_40` load once with 40 acres, B soil, starting lease, 22,500¢/ac rent and the home-yard/shed/hopper features, all state-derived?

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
| Catalog row: 40 ac, B, home_yard/shed/hopper, starting lease, 22,500¢/ac, null price | `src/farmbench/catalog/data/parcels.json` | source-verified | confirmed |
| `parseParcelCatalog` validates unique ids, starting-lease rent, rent-or-price, 40 starting acres | `src/farmbench/catalog/parcels.ts#parseParcelCatalog`, `#STARTING_LEASED_ACRES` (40) | source-verified | confirmed |
| Parcel state shape | `src/farmbench/engine/state/land-state.ts#LandParcelState` (acres, soilClass, tenure, annualRentCents, marketValueCents?, mortgageBalanceCents?) | source-verified | confirmed |
| Opening field carries the features | `src/farmbench/engine/scenario.ts` (~709 `parcelFeatures: [...lease.features]`) | source-verified | confirmed |
| Field state shape | `src/farmbench/engine/state/field-state.ts#FieldState` | source-verified | confirmed |
| Field status shows parcel features and home-yard meaning | `src/farmbench/tools/registry/observability.ts` (~542, ~603-620) | source-verified | confirmed |
| Auction lot for the parcel | `src/farmbench/catalog/data/land-auctions/auctions.json` (`auction_home_place_rent`, rent, 28,000¢/ac, days 250-265) | source-verified | confirmed |
| Rent is state-derived, not a caller label | `scenario.ts` annual rent from catalog; `LandParcelState.annualRentCents` | source-verified | confirmed |

## Trace

Catalog JSON → `parseParcelCatalog` → scenario opening lease → `LandParcelState{tenure:'leased', annualRentCents: 900_000}` and field `F-001` with `parcelFeatures` → `get_field_status`/`get_land_auctions` read both. `STARTING_LEASED_ACRES = 40` pins that this is the only starting lease.

## Gaps

- None at this stage. The auction rent (28,000) differs from the lease rent (22,500); see stage 9 (HP-02).
