# Stage 3 - Land sale tool

Question: call `sell_land` from `leases.ts`; confirm it is exposed and reachable through the dispatcher.

## What works

- `sell_land` is registered in the leases tool entries (`src/farmbench/tools/registry/leases.ts:1060-1068`) and reachable through the tool registry.
- The handler is complete (`leases.ts:1069-1300`): it validates the parcel, blocks pledged collateral, blocks non-owned parcels, blocks a growing crop stand, computes quote/basis/gain/costs, pays off land mortgages, clears CRP state, removes the parcel and its fields, and posts a balanced ledger entry.
- The quote is engine-derived: `parcelSaleQuoteCents(pricingInput)` then `revaluedLandQuoteCents({bookMarketValueCents, acres, yearIndex})` (3%/year appreciation capped at 10 years, `src/farmbench/engine/parcel-transfers.ts:24-52,138-147`).
- Caller `salePriceCents`/`sale_price_cents`/`costBasisCents`/`cost_basis_cents` are ignored and reported (`ignoredArgs`, `callerPricing.status: 'ignored'`) rather than trusted (`leases.ts:1104-1112,1290-1300`).

## What is broken or missing

- Caller pricing is ignored rather than rejected with an error (same ergonomics class as other outlets, documented in the tool description).
- The tool description says "Blocked only while a live growing annual crop occupies the parcel", matching `standBlocksLandSale` (see stage 4).

## Fix

No structural fix; optionally return a warning instead of a bare echo for caller pricing.
