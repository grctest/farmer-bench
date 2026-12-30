# Stage 2 — Acquisition and tenure

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`buy_land` flips the starting lease to owned and posts cash/NAV/mortgage once. The buyout quote is wrong: it is the cheapest price of an unrelated catalog parcel, not a home_place_40 valuation. A financed parcel mortgage is not reconciled with the term-loan once serviced or refinanced.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `PARCEL_CLOSING_COST_PCT = 2`, closing-cost quote | `src/farmbench/engine/parcel-transfers.ts:11,83-89` | source-verified |
| `parcelCostBasisCents` includes purchase closing costs, falls back to market value | `parcel-transfers.ts:121-144` | source-verified |
| `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | `parcel-transfers.ts:146-162` | source-verified |
| `parcelCapitalGainCents` floors taxable gain at zero | `parcel-transfers.ts:91-119` | source-verified |
| Starting-lease buyout flips tenure to owned, retires the lease, stops rent | `leases.ts:965-1198` (`buy_land`) | source-verified |
| Buyout price source | `leases.ts:203-218` (`startingLeaseBuyoutPricePerAcreCents` takes `Math.min` of every catalog sale price) | source-verified |
| Buyout arithmetic for this parcel | `min = 180,000` (crp_ready_strip_35, C soil) × 40 = 7,200,000 + 144,000 closing = 7,344,000c | source-verified (source arithmetic) |
| Financed purchase enforces 80% LTV floor | `parcel-transfers.ts:61-81`; `leases.ts:1018-1041` | source-verified |
| Ledger posts once: `land` debit, `cash` credit, `term_loan` credit | `leases.ts:1052-1098` | source-verified |
| Owned parcel earns `marketValueCents` in NAV; leased parcel contributes contracted rent only | `scoring.ts:1623-1638` (`landMarketValueCents` filters `tenure === 'owned'`), `scoring.ts:1646-1663` (`contractedLeaseRentCents`) | source-verified |
| Mortgage liability in NAV comes from `parcel.mortgageBalanceCents`; term-loan twin excluded | `scoring.ts:1673-1680`, `scoring.ts:930-940` | source-verified |
| Mortgage balance is never updated after loan service/refinance | only writer is `leases.ts:1109`; `serviceDueTermLoans`/`refinance_loan` never touch `parcel.mortgageBalanceCents` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tool | `buy_land` (leases, phase M/A/E, order 29; hand-written schema `parcelId|parcel_id`, `financed`, `amountCents`, `dry_run`; requires one of `parcelId`/`parcel_id`) |
| Handler | `src/farmbench/tools/registry/leases.ts:933-1205` |
| Engine helpers | `parcelClosingCostsCents`, `parcelMinimumDownPaymentCents`, `revaluedLandQuoteCents`, `landMortgageLoanId`, `recordPurchaseBasis` |
| Persisted state | `state.land.parcels` (tenure owned, marketValueCents, mortgageBalanceCents), `state.finance.termLoans`, `state.finance.cashCents`, `state.ledger`, `programsState.applications` (land basis), retired agreement `terminated: true` |
| Invariants | owned parcel must have market value; leased parcel cannot carry mortgage (`invariants.ts:1839-1848`) |
| Observation | `get_field_status` still lists field; parcel features preserved on buyout; `sell_land` observation only for owned |
| NAV | `land += marketValueCents`; `obligations += mortgageBalanceCents`; rent liability removed when lease retired |
| Sale path | `sell_land` (leases, M/A/E, order 29.2) uses `parcelSaleQuoteCents`/`parcelCostBasisCents`/`parcelCapitalGainCents`; removes parcel/field; blocks growing crops, work orders and installed machines |
| Import check | `buy_land` is exported through `leasesToolEntries` and provider-visible (`providerVisibleTools`); no duplicate registration |

## Findings

- **HP-01 (High): starting-lease buyout priced from another parcel's minimum.** `startingLeaseBuyoutPricePerAcreCents` returns the minimum `purchase_price_cents_per_acre` across the whole catalog. For `home_place_40` that is 180,000¢/ac from `crp_ready_strip_35` (C soil, 35 ac, program_eligible), giving 7,344,000c for a 40-ac B-class home place with a yard/shed/hopper; the next B-class parcel is 790,000¢/ac (`dads_place_240`). This is materially misleading and economically exploitable. Fix: add a parcel-local buyout basis (e.g. `buyout_price_cents_per_acre` or soil/feature-valued `revaluedLandQuoteCents` from a published land-value band) and expose its source on the result. Regression: removing/reordering an unrelated parcel must not change the home_place_40 quote; quote must reflect B-class home ground.
- **HP-08 (Medium): parcel mortgage never reconciles to the term loan.** `buy_land` writes both `parcel.mortgageBalanceCents` and a `finance.termLoans` record (`land_mortgage:<parcelId>`), while NAV subtracts the parcel field and ignores the term-loan twin. `serviceDueTermLoans`/`refinance_loan` reduce or replace the term loan without writing the parcel field. Within a 365-day horizon the 3,650-day loan is not due, so no single-season drift is observed; a second season, payoff or refinance leaves a stale NAV liability. Fix: derive the parcel mortgage from live `landMortgageLoans`, or update `parcel.mortgageBalanceCents` in the loan service/refinance path. Regression: after a simulated payoff/refinance, NAV obligations equal the live term-loan balance and zero when paid.
