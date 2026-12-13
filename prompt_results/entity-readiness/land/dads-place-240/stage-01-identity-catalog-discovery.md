# Stage 1 - Identity, catalog and discovery

**Stage question:** Does `dads_place_240` load once as a 240-acre B+ parcel at 790,000¢/acre, and do `get_field_status` / `get_land_auctions` expose that identity from state rather than caller labels?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass (read path) | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | n/a (see stage 9) | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `dads_place_240` is a catalog row: 240 ac, B+, no features, purchase 790,000¢/ac, no rent | `src/farmbench/catalog/data/parcels.json:63-71` | committed-artifact | confirmed |
| Parcel schema validates the row (closed soil-class set, positive price or rent) | `src/farmbench/catalog/parcels.ts#ParcelSchema` (40-59) | source-verified | confirmed |
| Duplicate ids are rejected, so the parcel loads once | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` (113-127) | source-verified | confirmed |
| A parcel must publish a rent or purchase price | `#parseParcelCatalog` (136-143) | source-verified | confirmed |
| The starting lease is exactly the 40-acre home place, not dads | `#STARTING_LEASED_ACRES` (83), `#parseParcelCatalog` (146-153) | source-verified | confirmed |
| Held-parcel record carries acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents | `src/farmbench/engine/state/land-state.ts#LandParcelState` (17-25), `#Tenure` (14) | source-verified | confirmed |
| `get_land_auctions` publishes the dads sale lot with `soilClass: 'B+'`, `reservePriceCents: 189600000`, `reserveCentsPerAcre: 790000`, `engineReserveCentsPerAcre` and neighbour preview | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`get_land_auctions`, 132-301; soil 237-254; reserves 255-260) | source-verified | confirmed |
| Auction lot rows are built from the catalog, not caller args | same handler: `_args` unused, `context.catalog.landAuctions.auctions` / `catalog.parcels.parcels` | source-verified | confirmed |
| `get_field_status` reports `soilClass` from the field and features from the catalog parcel | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (497-505; soilClass 602; parcelFeatures 539-542, 603-617) | source-verified | confirmed |
| `get_field_status` is phase `*` and has no domain prerequisite | `#getFieldStatus` (503); `src/farmbench/tools/registry.ts#availableToolsForState` (955-979) | source-verified | confirmed |
| `buy_land` / `create_lease` resolve dads by id from the catalog | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`buy_land` 822-827, `create_lease` 428-433) | source-verified | confirmed |
| No dedicated parcel read exists before acquisition; the sale lot is the discovery surface | registry list: `get_land_auctions` (106), `get_field_status` (1.5), `get_lease_status` (29.6) | source-verified | confirmed |

## Trace

`get_land_auctions` → catalog `auctions.json:65-74` (`auction_dads_place_sale`) → parcel lookup → lot row with `acres: 240`, `soilClass: 'B+'`, `reservePriceCents: 189600000`, `rentCentsPerAcre` absent, `engineReserveCentsPerAcre = leaseAuctionReserveCentsPerAcre(790000, 'B+', cycle)` = round(790000 × 0.032 × 1.01 × cycle) = 25,529¢ at cycle 1, `reserveCentsPerAcre = 189600000 / 240 = 790,000`, `topNeighbourBidCentsPerAcre` from the deterministic neighbour bids, `windowCode` from days 120-135, `isOpen`.

After acquisition (`buy_land`, `create_lease` or a won auction), `get_field_status` projects the created field: `soilClass: 'B+'` from `field.soilClass`, `soil` from `createSoil(soilTextureForClass('B+'))` (loam), no `parcelFeatures` block because the catalog features array is empty.

## Gaps

- No defect in identity or discovery. The only discovery readout for the unowned parcel is its sale lot; there is no rent lot for dads, so cash-rent terms are discoverable only by attempting `create_lease` (whose default rent is computed, not published). Noted under stage 3, no finding.
