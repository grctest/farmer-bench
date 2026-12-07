# Stage group 1–3: identity/discovery, acquisition/tenure, lease terms

Entity `dads_place_240`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Catalog row once: 240 ac, B+, no features, 790,000¢/acre | `src/farmbench/catalog/data/parcels.json` (dads_place_240) | source-verified |
| Exposed | Parcel state fields | `src/farmbench/engine/state/land-state.ts:17-25` | source-verified |
| Reachable | `buy_land` schema + LTV clamp | `tools/registry/leases.ts:738-848`; `engine/parcel-transfers.ts:17,63-83` | source-verified |
| Executed | Buy posts land/cash/term_loan, creates field + owned parcel | `tools/registry/leases.ts:860-945` | source-verified |
| Effective | Owned parcel enters NAV at market value | `engine/scoring.ts:1223-1232` | source-verified |
| Effective | Leased parcel contributes rent obligation only | `engine/scoring.ts:1240-1264` | source-verified |
| Reachable | No pivot/home_yard feature → no default water right | `engine/water-rights.ts:108-116,196` | source-verified |
| Exposed | Lease tools + notice/installments | `tools/registry/leases.ts:348,1751,1801,1868`; `engine/lease-engine.ts:38-41` | source-verified |
| Executed | Renewal / expiry / renegotiation | `engine/lease-engine.ts:1053,1392,1593,1644` | source-verified |
| Settled | Mortgage counted while held | `engine/scoring.ts:1281-1284` | source-verified |
| Gap | Mortgage erased on sale, proceeds fully credited | DAD-F01 (`leases.ts:904`, `:1122-1166`) | source-verified |

## Trace

Same shared land seams as irrigated-120. Entity specifics: no parcel features,
so `get_field_status`/`get_land_auctions` publish no `parcelFeatures`; the B+
soil multiplier (1.01) is used in the auction reserve; the price makes the down
payment the binding constraint.

## Stage verdicts

- **1 Identity/discovery: fully functional (source).**
- **2 Acquisition/tenure: executed, not economically durable** (DAD-F01).
- **3 Lease terms/renewal: functional (source).**
