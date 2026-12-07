# Stage group 1–3: identity/discovery, acquisition/tenure, lease terms

Entity `irrigated_120`. Context: seed 42, `standard`, "standard diversified
farm", 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Catalog row exists once, purchase-only, A+ soil, pivot feature, 680,000¢/acre | `src/farmbench/catalog/data/parcels.json` (irrigated_120 block) | source-verified |
| Exposed | Catalog schema requires acres/soil_class/features/starting_lease/price | `src/farmbench/catalog/parcels.ts:47-52`, `:113` (`parseParcelCatalog`) | source-verified |
| Exposed | Parcel state carries acres/soilClass/tenure/rent/marketValue/mortgage | `src/farmbench/engine/state/land-state.ts:17-25` | source-verified |
| Reachable | `buy_land` accepts `parcelId|parcel_id`, `financed`, `amountCents`, `dry_run` | `src/farmbench/tools/registry/leases.ts:738-768` | source-verified |
| Reachable | `sell_land` accepts parcel id; caller price/basis ignored | `src/farmbench/tools/registry/leases.ts:993-999`, `:1030-1038` | source-verified |
| Executed | Buy posts land debit / cash credit / term_loan credit, creates field + owned parcel | `src/farmbench/tools/registry/leases.ts:860-945` | source-verified |
| Executed | Closing cost 2% | `src/farmbench/engine/parcel-transfers.ts:13`, `:85-92` | source-verified |
| Executed | LTV floor clamps caller down payment to 20% | `src/farmbench/engine/parcel-transfers.ts:17`, `:63-83`; `leases.ts:819-848` | source-verified |
| Effective | Owned parcel enters NAV at market value; leased contributes no land asset | `src/farmbench/engine/scoring.ts:1223-1232` | source-verified |
| Effective | Remaining contracted lease rent is an obligation | `src/farmbench/engine/scoring.ts:1240-1264` | source-verified |
| Effective | Irrigation right auto-created for `irrigation_pivot` | `src/farmbench/engine/water-rights.ts:108-116`, `:196-198` | source-verified |
| Exposed | `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease` registered | `src/farmbench/tools/registry/leases.ts:348,1751,1801,1868` | source-verified |
| Exposed | `LEASE_NOTICE_DAY`/installments | `src/farmbench/engine/lease-engine.ts:38-41` | source-verified |
| Executed | Notice-day renewal consumes notice entries | `src/farmbench/engine/lease-engine.ts:1392-1420` | source-verified |
| Executed | Missed-notice rolls forward; renegotiation expires after 14 days | `src/farmbench/engine/lease-engine.ts:1053`, `:1593`, `:1644` | source-verified |
| Settled | Mortgage balance counted in obligations while parcel held | `src/farmbench/engine/scoring.ts:1281-1284` | source-verified |
| Settled | **Mortgage is never written down after purchase; sale drops the parcel (and debt) while crediting full net proceeds** | only writer `leases.ts:904`; sale removes parcel `leases.ts:1161-1166`; cash credit `:1128-1131` | source-verified |

## Trace

- Tool/schema: `buy_land` / `sell_land` as above. `create_lease` builds an
  agreement via `createLeaseAgreement` (`lease-engine.ts:236`).
- Availability: parcel must be absent from `state.land.parcels` (or a starting
  lease buyout); `sell_land` requires tenure `owned` and no live stand.
- Handler → engine: `parcelClosingCostsCents` (`parcel-transfers.ts:85`),
  `parcelMinimumDownPaymentCents` (`:63`), `revaluedLandQuoteCents` (`:36`).
- Scheduler/Night: `renewLeasesOnNoticeDay` and `expireRentRenegotiations`
  (via `financial-lifecycle.ts`) run on the day sweep.
- Persistence/invariants: `LandParcelState` validated by
  `state/invariants.ts:1420-1421`, `:1548`.
- Observation: `get_field_status` publishes `parcelFeatures` incl.
  `irrigation_pivot` (`tools/registry/observability.ts:498-572`);
  `get_land_auctions` publishes `soilClass` and `parcelFeatures`
  (`tools/registry/land-auctions.ts:184-200`).
- Ledger/NAV: buy/sell postings above; NAV land asset `scoring.ts:1223`.

## Stage verdicts

- **1 Identity/discovery: fully functional (source).** Single catalog row,
  state-derived soil class/price, pivot feature published to the agent.
- **2 Acquisition/tenure: executed but not economically durable.** Tenure
  flips to `owned`, NAV and rent obligations behave, but the mortgage is a
  one-way field: see IRR-F01.
- **3 Lease terms/renewal: functional (source).** Notice day, installments,
  expiry, renegotiation are live; no dead helpers found for the named symbols.
