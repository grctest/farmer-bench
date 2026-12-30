# Stage 2 — Acquisition and tenure

## Scope

Trace `buy_land` / `sell_land` for `river_bottom_80`: 2% closing, cost basis, capital gain, sale quote/net cash; tenure flip; owned parcel contributes market value to NAV while leased parcel contributes contracted rent only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Buyer entry | `buy_land` requires `parcelId` or `parcel_id`; optional `financed`, `amountCents`, `dry_run`; `additionalProperties:false`; phase `M/A/E` | `tools/registry/leases.ts#buy_land` (order 29, ~line 933) | source-verified |
| Price source | `priceCents = round(parcel.purchase_price_cents_per_acre * acres)`; for 80 ac = 41,600,000c; no caller price argument | `leases.ts#buy_land` | source-verified |
| Closing costs | `parcelClosingCostsCents` = 2% (`PARCEL_CLOSING_COST_PCT = 2`); for 80 ac = 832,000c; total 42,432,000c | `engine/parcel-transfers.ts#parcelClosingCostsCents` | source-verified |
| Financed LTV floor | `parcelMinimumDownPaymentCents` enforces 80% max LTV; below-floor `amountCents` is overridden and reported | `parcel-transfers.ts#parcelMinimumDownPaymentCents` | source-verified |
| Cash/ledger | Single `postLedgerEntry` debits `land` total, credits `cash` down payment and `term_loan` mortgage; cash balance recomputed from ledger | `leases.ts#buy_land` | source-verified |
| Tenure flip | New parcel: `tenure:'owned'`, `annualRentCents:null`, `marketValueCents` via `revaluedLandQuoteCents`; buyout of a starting lease retires the lease and marks `terminated` | `leases.ts#buy_land`; `parcel-transfers.ts#revaluedLandQuoteCents` | source-verified |
| Cost basis | `parcelCostBasisCents` = price + closing (falls back to market value) | `parcel-transfers.ts#parcelCostBasisCents` | source-verified |
| Sale quote/net | `parcelSaleQuoteCents` uses `marketValueCents`; `parcelCapitalGainCents` floors at 0; `parcelSaleNetCashCents` = quote − 2% closing | `parcel-transfers.ts` (lines 105–161) | source-verified |
| NAV: owned | `landMarketValueCents` sums `marketValueCents` for owned parcels only | `engine/scoring.ts#landMarketValueCents` (called in `navCore`) | source-verified |
| NAV: leased | `contractedLeaseRentCents` lists remaining fixed rent (non-flex/crop-share) as `leaseRent` liability bucket | `engine/scoring.ts#contractedLeaseRentCents` | source-verified |
| Mortgage | Land mortgage added as `termLoans` with payoff on sale; `assertLand` forbids a mortgage on a leased parcel | `leases.ts#buy_land`/`sell_land`; `state/invariants.ts#assertLand` | source-verified |
| **Defect RB-01** | `buy_land`'s new field has no `parcelFeatures` and no setback distances | `leases.ts#buy_land`; compare `scenario.ts` | source-verified |

## Trace

- **Public tool**: `buy_land` (order 29) and `sell_land` (order 29.2), both domain `leases`, phase `M/A/E`.
- **Availability predicate**: `TOOL_REGISTRY` admitted through `providerVisibleTools`/`availableToolsForState`; phase gate uses `isToolAvailableInPhase` (declared `M/A/E`). No opening-state prerequisite.
- **Handler**: `buy_land` checks `UNKNOWN_PARCEL`, `ALREADY_HELD`, `NOT_FOR_SALE`, then builds owned parcel + field; `sell_land` is stage 11.
- **Engine mutation**: ledger + `finance` + `land.parcels` + `fields` (+ retired leases on buyout).
- **Scheduler/Night**: none. Tenure is persisted.
- **Persisted state/invariants**: `assertLand` requires an owned parcel to carry `marketValueCents` and forbids a mortgage on a leased parcel. `assertStateInvariants` runs on state boundaries.
- **Observation/Alert**: `get_field_status` shows soil class + flood risk; `get_nav_breakdown`/`computeDetailedNav` expose land.
- **Ledger/NAV settlement**: purchase posts once (ledger), NAV land = `marketValueCents` (42,432,000c at year 0). A same-year buy/sell round trip loses 2% each way (1,680,640c), which is expected from closing, not a defect.

## Status

**Functional in source, with RB-01 caveat.** Tenure flip, closing basis, NAV treatment and financing are all live and state-derived. The acquired field loses its catalog features/setbacks (RB-01). Runtime not re-probed.
