# Stage 2 — Acquisition and tenure

## Scope

Trace `buy_land` / `sell_land` for `irrigated_120`: closing costs at `PARCEL_CLOSING_COST_PCT = 2`,
cost basis, capital gain, sale quote and net cash; cash/NAV/mortgage posting once; tenure flip to
owned; owned parcel earns market value in `computeNav` while a leased parcel contributes contracted
rent only.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `leases.ts#buy_land` (order 29, phase M/A/E, schema `parcelId/parcel_id, financed, amountCents, dry_run`); `#sell_land` (order 29.2, phase M/A/E) | source-verified |
| Reachable | pass | no `available` predicate or prerequisite; `parcelId` matched against `context.catalog.parcels.parcels`; rejects `UNKNOWN_PARCEL`, `ALREADY_HELD`, `NOT_FOR_SALE`, `INSUFFICIENT_FUNDS` with enabling tool `borrow_operating_line` | source-verified |
| Purchase price derived | pass | `buy_land` reads `parcel.purchase_price_cents_per_acre` (680,000) × 120 = 81,600,000¢; closing = `parcelClosingCostsCents` = round(price × 2/100) = 1,632,000¢; total = 83,232,000¢ | source-verified + arithmetic |
| LTV floor | pass | `parcelMinimumDownPaymentCents` (66) and `PARCEL_MAX_LTV_PCT = 80`: financed down payment is floored at 20% of total = 16,646,400¢; a lower `amountCents` is overridden and echoed in `ignoredArgs` | source-verified + arithmetic |
| Ledger posts once, balanced | pass | `buy_land` posts debit `land` total, credit `cash` down payment, credit `term_loan` mortgage; `sell_land` posts cash + fees + term_loan payoff + land basis ± gain/loss (balanced: debit = salePrice + loss, credit = basis + gain = salePrice) for a same-year round trip | source-verified |
| Tenure flips | pass | `ownedParcel.tenure = 'owned'`, `annualRentCents: null`, `marketValueCents: revaluedLandQuoteCents(...)`; a starting-lease buyout replaces the leased row in place and retires the lease/scheduled rent | source-verified |
| Owned vs leased NAV | pass | `scoring.ts#landMarketValueCents` sums only `tenure === 'owned'` parcels (and throws if an owned parcel lacks `marketValueCents`); `#contractedLeaseRentCents` adds remaining fixed-lease installments as an obligation | source-verified |
| Mortgage debt not double-counted | pass | `scoring.ts` excludes `isLandMortgageLoanId` loans from `termLoanDebt` (934–939) because `outstandingObligationsCents` includes `parcel.mortgageBalanceCents` (1678–1680) | source-verified |
| Mortgage balance stays truthful | **defect** | `accrueTermLoanInterest` (finance.ts 560) grows `finance.termLoans[].balanceCents`; `serviceDueTermLoans` (688) removes the loan on payoff; nothing ever updates `parcel.mortgageBalanceCents` (only `buy_land` writes it) — **IR-02** | source-verified |
| Field created by acquisition | **defect** | new field lacks `parcelFeatures` (**IR-01**) and `stoneLoad` (**IR-06**) vs `scenario.ts` opening field | source-verified |
| Sale gates | pass | `sell_land` requires owned tenure; blocks a growing stand (`CROP_STAND_BLOCKS_SALE` + `terminate_crop`/`harvest_field`), work orders (`cancel_work_order`), installed machines (`configure_machine`), lien (`SALE_REQUIRES_LIEN_RELEASE`), insufficient cash for netted rent | source-verified |
| Double-sale impossible | pass | the parcel is removed from `state.land.parcels` in the same mutation; a second call returns `UNKNOWN_PARCEL`; fields are removed too | source-verified |

## Trace

- **Public tools**: `buy_land`, `sell_land` (`tools/registry/leases.ts`, orders 29 / 29.2).
- **Handler → engine**: `parcelClosingCostsCents`, `parcelMinimumDownPaymentCents`,
  `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelSaleQuoteCents`,
  `parcelSaleNetCashCents`, `parcelCapitalGainCents` (`engine/parcel-transfers.ts`).
- **Engine mutation**: `land.parcels`, `fields`, `ledger`, `finance.cashCents`,
  `finance.termLoans`, optional `leases.agreements` / `scheduled` (buyout, sale cleanup),
  `programsState` (CRP key cleanup).
- **Scheduler / Night**: `finance/lending-night.ts` accrues interest (110) and services due term
  loans (112); `settlementSweepsNight` handles lease renewals (178). No separate land writer.
- **Persisted**: `LandParcelState` (tenure, annualRentCents, marketValueCents, mortgageBalanceCents);
  `purchase_basis[parcelId]` via `recordPurchaseBasis`/`landBasisKey` for the gain calculation.
- **Observation**: `get_field_status` and `get_land_auctions` read the parcel/field state; the
  observation `catalogues.parcels` carries the catalog price and features.
- **Ledger / NAV**: `land` asset bucket = `marketValueCents` (holding) / 0.9× (forced);
  `obligations` includes the parcel mortgage; `term_loan` ledger and `finance.termLoans` carry the
  loan record; `sell_land` clears both.
- **Exact symbols**: `tools/registry/leases.ts#leasesToolEntries` (`buy_land`, `sell_land`),
  `engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCostBasisCents`,
  `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`, `#parcelSaleNetCashCents`,
  `#parcelMinimumDownPaymentCents`, `#revaluedLandQuoteCents`,
  `scoring.ts#landMarketValueCents`, `#contractedLeaseRentCents`, `#outstandingObligationsCents`,
  `engine/finance.ts#accrueTermLoanInterest`, `#serviceDueTermLoans`.

## Status

**Functional in source with one High NAV defect.** Purchase price, closing costs, LTV floor, basis,
capital gain and sale proceeds are state-derived and post once; tenure flips and owned/leased NAV
treatment are correct. **IR-02** means a financed parcel's `mortgageBalanceCents` never tracks the
land term loan (accrued interest omitted from holding NAV; after payoff the original principal stays
in liabilities forever). **IR-01/IR-06** also apply to the field created by `buy_land`. Runtime not
re-probed.
