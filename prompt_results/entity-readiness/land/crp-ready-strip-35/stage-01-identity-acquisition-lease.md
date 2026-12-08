# Stage group 1–3: identity/discovery, acquisition/tenure, lease terms

Entity `crp_ready_strip_35`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Catalog row once: 35 ac, C, `program_eligible`, 180,000¢/acre | `src/farmbench/catalog/data/parcels.json` (crp_ready_strip_35) | source-verified |
| Exposed | Parcel state fields | `src/farmbench/engine/state/land-state.ts:17-25` | source-verified |
| Reachable | `buy_land` schema | `src/farmbench/tools/registry/leases.ts:738-768` | source-verified |
| Executed | Buy creates field with C-class soil texture | `src/farmbench/tools/registry/leases.ts:886-945` | source-verified |
| Effective | Owned parcel enters NAV; leased adds rent obligation | `src/farmbench/engine/scoring.ts:1223-1264` | source-verified |
| Exposed | `enroll_crp` / `unenroll_crp` registered | `src/farmbench/tools/registry/leases.ts:1961,2103` | source-verified |
| Reachable | CRP requires `program_eligible` feature + owned or leased-with-leaseId | `src/farmbench/tools/registry/leases.ts:1980-2005` | source-verified |
| Reachable | CRP requires timely acreage report; else `MISSING_ACREAGE_REPORT` + `file_acreage_report` | `leases.ts:2006-2028` | source-verified |
| Executed | Enrollment records `crp:<id>`, sets lease conservation restriction | `leases.ts:2029-2096` | source-verified |
| Effective | Night pays capped annual CRP rental to cash / gov_payments | `src/farmbench/engine/finance/transfers-night.ts:320-424` | source-verified |
| Effective | Cash-crop planting on CRP cover is allowed but recorded as a `crp_planting` violation; Night withholds rent, fines and unenrolls | `src/farmbench/tools/registry-work-order-planting.ts:808-819`; `engine/finance/transfers-night.ts:343-402` | source-verified (corrected) |
| Effective | Breach withholds rent, fines 25,000¢ / lease clawback, unenrolls | `transfers-night.ts:343-402` | source-verified |
| Observable | CRP payment deadline alert | `src/farmbench/engine/observe-alerts.ts:909-910` | source-verified |
| Exposed | `get_land_auctions` publishes `programEligible` | `src/farmbench/tools/registry/land-auctions.ts:197` | source-verified |
| Settled | Mortgage erased on sale | CRP-F01 (`leases.ts:904`, `:1161-1166`) | source-verified |

## Trace

- `enroll_crp` handler: validates catalog feature, held parcel, lease, acreage
  report, duplicate (`ALREADY_ENROLLED`), stacking conflict; persists key and
  restriction. Annual payment is read from `crpAnnualPaymentCents`
  (`calibrated-finance.ts:418`) but cash is settled later at Night
  (`transfers-night.ts:406`), not in the handler.
- `crpEnrollmentEffects` (`engine/programs.ts:731`) is called at
  `leases.ts:2089` to build the response object (plantable/insurance/rent acres,
  landlord standing, gate code). It does not itself move cash or acres; the
  conservation restriction and Night payment do. See CRP-F03.
- Lease terms: notice day 185, installments [1,215], renewal/renegotiation live
  (`lease-engine.ts`).

## Stage verdicts

- **1 Identity/discovery: fully functional (source).** `program_eligible`
  disclosed by status and auction tools.
- **2 Acquisition/tenure: executed, not economically durable** (CRP-F01).
- **3 Lease terms/renewal: functional (source)**, plus the CRP conservation
  restriction/clawback path is live.
