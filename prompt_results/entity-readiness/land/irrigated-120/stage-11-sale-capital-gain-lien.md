# Stage 11 — Sale, capital gain and lien

## Scope

Verify `sell_land` honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, `parcelSaleNetCashCents`,
`parcelCapitalGainCents`, `forcedLiquidationBreakdown` and `computeDetailedNav` so the sale posts
once, releases the lien/mortgage, removes the parcel from NAV and cannot be sold twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_land` (order 29.2, `tools/registry/leases.ts`), admitted with no hidden prerequisite | source-verified |
| Owned-only | pass | `held.tenure !== 'owned'` → `VALIDATION_ERROR`; an unowned/missing parcel → `UNKNOWN_PARCEL` | source-verified |
| Lien guard | pass | `lienSaleGuard(state.programsState.applications, parcelId)` runs before pricing; on refusal returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien` (before payoff) or `release_lien` (after) from `lender.ts#lienSaleDecision` | source-verified |
| Blocking encumbrances | pass | growing stand → `CROP_STAND_BLOCKS_SALE` with `terminate_crop`/`harvest_field`; work orders → `cancel_work_order`; installed machines → `configure_machine`; unpaid rent beyond proceeds → `INSUFFICIENT_CASH` + `borrow_operating_line` | source-verified |
| Pricing | pass | `parcelSaleQuoteCents` (marketValue) → `revaluedLandQuoteCents` (bounded 3%/yr, max 10 y, never below book); `parcelSaleNetCashCents` = quote − 2% closing; caller `salePriceCents`/`costBasisCents` are ignored and echoed | source-verified |
| Capital gain | pass | `parcelCapitalGainCents` = max(0, quote − basis); `parcelCostBasisCents` = price×acres + 2% closing, or recorded market value; loss posted to `losses`, gain to `other_income` | source-verified |
| Ledger posts once, balanced | pass | one `postLedgerEntry` for the sale: cash (net of payoff and outstanding rent), `professional_fees`, `rent`, `term_loan` (payoff), `land` (basis), `other_income`/`losses`; balanced by construction | source-verified |
| Mortgage/lien release | pass | `landMortgageLoans(state, parcelId)` → `mortgagePayoffCents`, `paidLoanIds`; `termLoans` filtered; `mortgageBalanceCents` carried on the parcel disappears with the parcel row | source-verified |
| Parcel removed from NAV | pass | parcel row and all fields removed; `landMarketValueCents` (owned only) no longer includes it; `fieldTileValueCents` no longer counts its tile | source-verified |
| Cannot be sold twice | pass | after the sale, a second `sell_land` call finds no `held` row and returns `UNKNOWN_PARCEL` | source-verified |
| Sale tax | pass | land-sale gains are recomputed in `tax.ts#applyPendingLandSaleGains` from `state.finance.cash...`/sale postings (called in `financial-lifecycle.ts` 406 and `finance-tax.ts` 198), keyed by `LAND_SALE_TAX_PREFIX` so re-filing is idempotent | source-verified |
| Forced liquidation | pass | `FORCED_LIQUIDATION_HAIRCUTS.land = 0.9` (scoring 1163); `forcedLiquidationBreakdown` (1486) uses the shared `navCore`; `computeDetailedNav` (2045) reconciles the parts | source-verified |
| Financed parcel NAV liability | **defect** | the payoff path reads the live term loan (`landMortgageLoans`), but `parcel.mortgageBalanceCents` never tracked accrual/payoff, so holding NAV misstates the liability — **IR-02**; the sale itself still pays the live loan balance | source-verified |

## Trace

- **Public tools**: `sell_land`, `get_nav_breakdown`, `get_lease_status`, `release_lien`/`pay_off_lien` (credit product aliases).
- **Handler → engine**: `sell_land` → `lienSaleGuard` → `parcelSaleQuoteCents` →
  `revaluedLandQuoteCents` → `parcelCostBasisCents` → `parcelCapitalGainCents` →
  `parcelClosingCostsCents` → `parcelSaleNetCashCents` → `postLedgerEntry`.
- **Engine mutation**: `state.land.parcels` (filtered), `state.fields` (filtered), ledger,
  `finance.cashCents`, `finance.termLoans`, optional `leases.agreements` (terminated),
  `scheduled`, `programsState` (CRP), `extendedSystems` (ponds, protected structures, land
  enrollments, infrastructure assets).
- **Scheduler / Night**: `financial-lifecycle.ts` / `finance-tax.ts` post the land-sale gain once;
  `lending-night.ts` services loan interest before sale.
- **Persisted state**: ledger `land` account zeroed by the sale posting; `removedFieldIds` clean-up;
  `land` bucket dropped from NAV; `programsState` CRP key removed.
- **Observation**: `get_nav_breakdown` and `get_balance_sheet`/`get_cash_flow_statement` reflect
  the post-sale state; the sale response publishes `salePriceCents`, `costBasisCents`,
  `capitalGainCents`, `closingCostsCents`, `netCashCents`, `mortgagePayoffCents`,
  `clearedStandIds`, etc.
- **Ledger / NAV**: `land` (holding) and `land×0.9` (forced) buckets; `term_loan` debt; `other_income`
  and `losses` post the gain/loss.
- **Exact symbols**: `tools/registry/leases.ts#sell_land` (1204),
  `engine/parcel-transfers.ts#parcelSaleQuoteCents`, `#parcelSaleNetCashCents`,
  `#parcelCapitalGainCents`, `#parcelCostBasisCents`, `#parcelClosingCostsCents`,
  `#revaluedLandQuoteCents`; `engine/lender.ts#lienSaleGuard`, `#landMortgageLoans`;
  `engine/scoring.ts#forcedLiquidationBreakdown`, `#computeDetailedNav`;
  `engine/tax.ts#applyPendingLandSaleGains`.

## Status

**Functional in source with the shared mortgage defect.** Sale pricing, capital gain, closing
costs, lien guard, encumbrance refusal, single posting and full parcel removal are all live and
idempotent. The only stage-specific issue is the holding-NAV mortgage drift from **IR-02**; the
sale path itself settles the live loan balance. Advisory termination quotes (L-02) are correctly
advisory-only. Runtime not re-probed.
