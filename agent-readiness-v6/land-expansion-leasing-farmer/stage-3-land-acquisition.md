# Stage 3 — Land acquisition

Stage verdict: Fully supported by source — auction and direct purchase use engine reserves/fees and catalog prices, create unique plantable fields, and block duplicate ownership.

## Scope

`get_land_auctions`/`bid_on_land_auction`, `buy_land`, `sell_land`; windows, reserves, competitor bids, closing costs, basis/capital gain, liens, unique ids, and plantable fields.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`get_land_auctions`, `bid_on_land_auction`); `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`buy_land`, `sell_land`) | source-verified |
| Provider schema / fallback / aliases | `parcelId`/`parcel_id`, `bidCents` via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `bid_on_land_auction` checks reserve then calls `settleLeaseAuction` with neighbour bids; `buy_land` uses catalog per-acre price + closing costs | source-verified |
| Engine mutation | `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`; `src/farmbench/engine/leases.ts`-adjacent `settleLeaseAuction` in `src/farmbench/tools/registry/land-auctions.ts:352` | source-verified |
| Scheduler / Night caller | auction settlement is synchronous in the handler; `settleLeaseAuction` is an internal helper, not a public tool | source-verified |
| Persisted state / invariants | `land.parcels` unique `parcelId`; `ALREADY_HELD` guard in `buy_land`; field materialization | source-verified |
| Observation | `get_land_auctions` reports current bid/closing windows | source-verified |
| Ledger / NAV / scoring | cash, `land`, `capital_gains` account, `professional_fees` via `postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`buy_land` adds an owned parcel and a new field that `plant_field` can target; `bid_on_land_auction` can win against neighbour bids and materialize a lease/parcel. `sell_land` uses state-held `marketValueCents`/catalog basis for a one-time cash and capital-gain posting.

## Negative / guard path

`UNKNOWN_PARCEL`, `NOT_FOR_SALE`, `ALREADY_HELD`, `INSUFFICIENT_FUNDS`, `AUCTION_BELOW_RESERVE`, and `AUCTION_*` (outbid) reject without mutation; clearing a planted parcel requires `terminate_crop` or `harvest_field` first; lien sale guard blocks pledged parcels.

## Source citations

- `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`, `#parcelSaleNetCashCents`
- `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
- `src/farmbench/engine/lender.ts#lienSaleGuard`

## Findings

No stage-specific finding.
