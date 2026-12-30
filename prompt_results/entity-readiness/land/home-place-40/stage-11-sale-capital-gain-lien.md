# Stage 11 — Sale, capital gain and lien

**Verdict: Functional at source level (runtime not re-probed).**
`home_place_40` must be owned (via buyout) before sale. The sale is engine-quoted, rejects liened collateral, removes the parcel/field from NAV and refuses a second sale. The capital gain is a bounded revaluation over persisted book value.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Owned-only sale | `src/farmbench/tools/registry/leases.ts:1243-1250` (`held.tenure !== 'owned'` → VALIDATION_ERROR) | source-verified |
| Lien guard refuses pledged collateral with `SALE_REQUIRES_LIEN_RELEASE` and enabling tool | `leases.ts:1229-1241`; `lender.ts:912-939` (`lienSaleGuard` → `lienSaleDecision` → `pay_off_lien`/`release_lien`) | source-verified |
| Sale price from persisted book value + annual mark | `leases.ts:1301-1319`; `parcel-transfers.ts:146-162`; `revaluedLandQuoteCents` `parcel-transfers.ts:34-59` | source-verified |
| Cost basis, gain/loss | `leases.ts:1321-1346`; `parcel-transfers.ts:91-144` | source-verified |
| Closing costs 2% and net cash | `leases.ts:1346-1347`; `parcel-transfers.ts:11,83-89,157-162` | source-verified |
| Growing stand / zoned stand blocks sale | `leases.ts:1255-1300` (`standBlocksLandSale`) | source-verified |
| Work orders / installed machines block sale | `leases.ts:1368-1393` (`parcelEncumbrances`) | source-verified |
| Outstanding rent netted in sale posting once | `leases.ts:1395-1478` (single balanced ledger entry) | source-verified |
| Mortgage payoff and term-loan removal | `leases.ts:1349-1353,1395-1560` | source-verified |
| Parcel/fields and encumbrances removed; cannot sell twice | `leases.ts:1573-1605`; second call hits `UNKNOWN_PARCEL` | source-verified |
| NAV removal and forced-liquidation mark | `scoring.ts:1623-1638` (owned land only), `scoring.ts:1163-1196` (land 0.9 forced), `computeDetailedNav` `scoring.ts:2045-2058` | source-verified |
| Caller pricing ignored | `leases.ts:1252-1263,1612-1624`; `ignoredArgs` echo | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tool | `sell_land` (leases, M/A/E, order 29.2; generated schema accepts `parcelId`/`parcel_id`; ignores `salePriceCents`/`saleprice_cents`/`costBasisCents`) |
| Handler | `leases.ts:1207-1646` |
| Engine | `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleNetCashCents`, `lienSaleGuard`, `landMortgageLoans` |
| Persisted state | ledger posting, `state.land.parcels` (parcel removed), `state.fields` (fields removed), `state.leases` (bound lease terminated), `state.scheduled` (bound items removed), encumbrance slices |
| Invariants | no parcel/field dangling; loan balances zero after payoff; ledger balance holds |
| Observation | `observation.assetSales.parcels` (`observe-views.ts:3565-3595`) quotes owned parcels; `get_nav_breakdown` verifies land bucket |
| Ledger/NAV | one posting: cash net proceeds, `professional_fees` closing, `rent` settlement, `term_loan` payoff, `land` credit basis, `other_income` gain or `losses` loss |

## Findings

- No new defect found for sale, capital gain or lien. Sale posts once and removes the parcel from NAV.
- **HP-09 (Low): `sell_land` has no declared hand-written schema or required-arg alternative.** It accepts `parcelId` through the generated fallback and returns `UNKNOWN_PARCEL` for an empty call; a missing required path is therefore a domain rejection rather than the boundary `VALIDATION_ERROR` used elsewhere. Fix: add `sell_land` to `REQUIRED_TOOL_ARGS` with `[['parcelId','parcel_id']]`. Regression: an empty `sell_land` call must fail at the boundary with a named path.
