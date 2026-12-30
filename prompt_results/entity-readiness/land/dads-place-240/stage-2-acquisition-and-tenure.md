# Stage 2 — Acquisition and tenure

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`buy_land` quotes `dads_place_240` at 189,600,000¢ + 3,792,000¢ closing, clamps a financed down payment to the 80% LTV floor (38,678,400¢), posts the `land`/`cash`/`term_loan` ledger legs once, flips tenure to `owned`, and writes a `marketValueCents`. `computeNav` counts owned `marketValueCents` and excludes leased parcels (contracted rent only). Two defects: land-mortgage interest never reaches NAV (DP-01) and the auction-purchase variant never records the basis (DP-02).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `PARCEL_CLOSING_COST_PCT = 2`, `parcelClosingCostsCents` | `engine/parcel-transfers.ts:11,83` | source-verified |
| `parcelMinimumDownPaymentCents` enforces `PARCEL_MAX_LTV_PCT = 80` | `parcel-transfers.ts:15,61` | source-verified |
| `parcelCostBasisCents` includes purchase closing and falls back to market value | `parcel-transfers.ts:121-144` | source-verified |
| `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | `parcel-transfers.ts:146-162` | source-verified |
| `parcelCapitalGainCents` floors taxable gain at zero (signed variant kept) | `parcel-transfers.ts:91-119` | source-verified |
| `revaluedLandQuoteCents` bounded annual mark (3%, 10-yr cap) | `parcel-transfers.ts:34-59` | source-verified |
| `buy_land` flips a leased parcel to owned or appends an owned parcel + new field | `tools/registry/leases.ts:933-1205` | source-verified |
| `buy_land` arithmetic for dads: 189.6M price + 3.792M closing = 193.392M; down payment floor 38.6784M; mortgage 154.7136M | source arithmetic | source-verified |
| Ledger posts once: debit `land` total, credit `cash` down payment, credit `term_loan` mortgage | `leases.ts:1052-1098` | source-verified |
| `recordPurchaseBasis` persisted for `buy_land` only; `bid_on_land_auction` sale branch omits it | `leases.ts:1084`; `land-auctions.ts:620-800` | source-verified (DP-02) |
| Budget reachability: opening cash 10,000,000¢, operating line 5,000,000¢; financed down payment 38,678,400¢ requires external credit | `engine/scenario.ts:80,768` | source-verified |
| Owned `marketValueCents` counted in NAV; leased contributes contracted rent only | `scoring.ts:1620-1665` | source-verified |
| Mortgage liability in NAV reads `parcel.mortgageBalanceCents`; land-mortgage term loan excluded from `termLoanDebt` | `scoring.ts:934-940,1679` | source-verified |
| `accrueTermLoanInterest` grows the excluded loan, not the parcel field | `engine/finance.ts:560-600` | source-verified (DP-01) |
| `buy_land` field omits `stoneLoad`/`parcelFeatures` compared with `fieldForParcel` | `leases.ts:1145-1167`; `land-auctions.ts:36-62` | source-verified (DP-07) |

## Trace

| Element | Evidence |
|---|---|
| Public tool | `buy_land` (leases, phase M/A/E, order 29; hand-written schema `parcelId|parcel_id` required, `financed`, `amountCents`, `dry_run`) |
| Handler | `leases.ts#buy_land` (933) |
| Engine helpers | `parcelClosingCostsCents`, `parcelMinimumDownPaymentCents`, `revaluedLandQuoteCents`, `landMortgageLoanId`, `recordPurchaseBasis` |
| Persisted state | `state.land.parcels[]` (tenure `owned`, `marketValueCents`, `mortgageBalanceCents`), `state.finance.termLoans[]`, `state.finance.cashCents`, `state.ledger`, `programsState.funds[landBasisKey]` |
| Night caller | `lending-night.ts#interestAccrualNight` → `accrueTermLoanInterest`; `covenantsNight` re-values NAV |
| Observation | owned parcel added to `observation.assetSales.parcels` with quote/basis/netCash |
| NAV | `land += marketValueCents`; `obligations += parcel.mortgageBalanceCents` |
| Invariants | owned parcel must have `marketValueCents`; leased parcel cannot carry mortgage |
| Second path | `bid_on_land_auction` sale win buys for cash only (no financing), caps `marketValueCents` at catalog list |

## Findings

- **DP-01 (High)** — land-mortgage interest is invisible to NAV: the loan balance accrues but `parcel.mortgageBalanceCents` stays at principal, so NAV overstates a leveraged 240-ac purchase by ≈ 9.67M¢/yr and `repay_term_loan` leaves a stale mortgage liability.
- **DP-02 (Medium)** — the auction sale branch does not record the acquisition basis; `sell_land` then prices basis from the catalog list price.
- **DP-07 (Low)** — `buy_land` field construction omits `stoneLoad` (and `parcelFeatures`), unlike `fieldForParcel`.

