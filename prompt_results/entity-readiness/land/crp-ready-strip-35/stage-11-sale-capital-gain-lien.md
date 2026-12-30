# Stage 11 — Sale, capital gain and lien

## Scope

`sell_land` pricing, lien refusal, net cash, capital gain, parcel removal, NAV removal and double-sale safety for `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Exposed | Pass | `sell_land` (`src/farmbench/tools/registry/leases.ts:1207`, order 29.2, domain `leases`, phase `M/A/E`; generated schema requires `parcelId`/`parcel_id`). One registration. | source-verified |
| Lien guard | Pass | The handler calls `lienSaleGuard` (`lender.ts`) before pricing. A pledged parcel returns `SALE_REQUIRES_LIEN_RELEASE` and names `pay_off_lien` or `release_lien`; the sale does not assume the lien was released. | source-verified |
| Sale quote | Pass | For owned `crp_ready_strip_35`, the quote starts from `held.marketValueCents` (or catalog basis) and applies `revaluedLandQuoteCents` (3% bounded annual mark, 10-year cap). `parcelSaleNetCashCents` subtracts 2% closing. At year 0 this is 6,426,000 − 128,520 = **6,297,480¢** before any mortgage. | source-verified (arithmetic) |
| Cost basis / gain | Partial | `parcelCostBasisCents` prefers the catalog purchase price plus closing over the passed persisted value; `parcelCapitalGainCents` floors taxable gain at zero and `parcelCapitalGainSignedCents` preserves losses. This is correct for a direct purchase at catalog price but wrong for an over-reserve auction purchase (CRP-07). | source-verified |
| Mortgage payoff | Pass | `landMortgageLoans(state, parcelId)` returns the parcel-linked loans; the handler nets the payoff against proceeds, removes the loan records and debits `term_loan`. | source-verified |
| Blocking encumbrances | Pass | A live whole-field or zone crop stand returns `PRECONDITION_FAILED` / `CROP_STAND_BLOCKS_SALE` with `terminate_crop`/`harvest_field`; bound work orders or installed machines name their remediation tools. | source-verified |
| Effective mutation | Pass | A successful sale writes one balanced ledger entry, removes the parcel and its fields, terminates parcel leases, removes the CRP application and conservation restriction, clears scheduled items, ponds, protected structures, land enterprises and field-bound infrastructure. | source-verified |
| NAV / liquidation | Pass | The sold parcel is removed from `state.land.parcels`, so `computeNav` / `computeDetailedNav` no longer include its market value; the land bucket carries the documented 0.9 forced-liquidation factor. The sale posts capital gain/loss once to `other_income`/`losses`. | source-verified |
| No double sale | Pass | The next `sell_land` call finds no parcel and returns `UNKNOWN_PARCEL`; no second ledger entry can be produced. | source-verified |
| Observation | Pass | The response reports sale price, basis, gain/loss, closing costs, mortgage payoff, net cash, cleared encumbrances and caller pricing status; `callerPricing` is explicitly ignored. | source-verified |

## Outcome

**Partially functional.** The sale path is idempotent, lien-safe, clears the parcel and removes it from NAV. The auction-purchase cost-basis error (CRP-07) misstates capital gain on that acquisition route.

## Findings referenced

CRP-07.
