# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `crp_ready_strip_35` load once with 35 acres, C soil, `program_eligible` and 180,000¢/ac, state-derived?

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
| Catalog row: 35 ac, C, program_eligible, price 180,000 | `src/farmbench/catalog/data/parcels.json` | source-verified | confirmed |
| Parser validation | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` | source-verified | confirmed |
| Parcel state | `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified | confirmed |
| Field state | `src/farmbench/engine/state/field-state.ts#FieldState` | source-verified | confirmed |
| Program eligibility reads the catalog parcel | `src/farmbench/engine/programs.ts` (~278 `parcel?.features?.includes('program_eligible')`) | source-verified | confirmed |
| Status shows program_eligible meaning | `src/farmbench/tools/registry/observability.ts` (~614-618) | source-verified | confirmed |
| Sale auction exists | `land-auctions/auctions.json` (`auction_crp_ready_sale`, sale, opening 6,200,000, reserve 6,300,000 = 180,000/ac, days 120-135) | source-verified | confirmed |
| Price/class state-derived | handlers read the catalog row | source-verified | confirmed |

## Trace

Catalog → parser → acquisition → parcel/field state → programs/status read the parcel identity.
