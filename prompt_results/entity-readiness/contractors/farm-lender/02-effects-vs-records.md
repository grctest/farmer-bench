# 02 — What it actually does versus what it only records

Verdict: **Fully functional** for the main credit mechanics (the state changes are consumed by live downstream gates), with one outlet-level exception covered in stage 9.

## Evidence matrix

| Mechanism | Persisted state | Live consumer | Effect | Evidence |
|---|---|---|---|---|
| Package completeness → line limit & spread | `lender_doc:<year>:*`, `lender_line_limit:<year>:cents`, `lender_line_spread:<year>:pts`, `lender_filed_day:<year>` | `borrow_operating_line` reads `lenderLineLimitCents`; `operatingLineRateBps` reads `lenderLineSpreadPts` | incomplete = 80% limit (`INCOMPLETE_PACKAGE_LIMIT_PCT`) and +1 pt spread (`INCOMPLETE_PACKAGE_SPREAD_PTS`) | source-verified |
| Covenant breach → fee, step-up, default | `covenant_waiver:*`, `covenant_breach_open:*`, `lender_cure_by:*`, `covenant_default:<year>`, `funds.lender_spread_step_up_pts` | `operatingLineRateBps`, `openCovenantBreaches`, `operatingLineRollover` | 25,000¢ × breaches waiver fee; +1 pt; default after cure day 313; rollover refused | source-verified |
| Pledge → sale block | `programsState.applications` `collateral_pledge:<id>` | `lienSaleGuard` / `lienSaleStatusForLot` at all primary sale outlets | `SALE_REQUIRES_LIEN_RELEASE` until `lien_release:<id>` | source-verified (outlet exceptions in stage 9) |
| Lien release requires payoff | `lender_payoff:<id>`, `collateral_secured:<id>:<loanId>`, `lien_release:<id>` | `release_lien` handler, `lienSaleGuard` | no release without payoff; bound loan must be repaid | source-verified |
| Guarantee fee/discount | `guarantee_fee_paid:<scheduledId>`, ledger fee posting, `credit_<id>_rateBps` | `issueTermLoan` uses stored rate | 150 bps fee on covered share; effective rate discounted up to 200 bps scaled by coverage | source-verified |
| Returned payment → rating + hold | `credit_rating:*`, `supplier_hold:*`, `returned_payment:*` | `creditRatingFromApplications`, `supplierHoldOnRecord`, `request_credit` | rating downgrade; supplier credit refused; hold must be cleared with a paid reinstatement | source-verified |
| Commercial denial → government-direct unlock | `commercial_denial:<product>` | `creditDecision` / `commercialDenialOnRecord` | unlocks government-direct underwriting (subject to filings) | source-verified |
| Non-authoritative denial claim | `unverified_denial_claim:<product>` | none (advisory only) | no effect on underwriting | source-verified |

## Trace: package → terms

1. `file_lender_package` (order 21.65) resolves each document through `lenderDocumentEvidence` (`finance-credit.ts`), which reads persisted records (ledger length, `tax_filed:` marker, policies, leases, current-year crop plans) and a verified accountant projection from `resolveProjectionArtifact` (`consultation.ts`).
2. It stores year-stamped `lender_doc:<year>:<doc>` markers, recomputes `lenderPackageStatus`, and calls `operatingLineLimit(state.finance.operatingLineCents, borrowingBaseFromState(state), inWindow ? packageStatus : {complete:false}, band)`.
3. It persists `lender_line_limit:<year>:cents` and `lender_line_spread:<year>:pts` and `lender_filed_day:<year>` in `programsState.funds`.
4. `borrow_operating_line` (`finance.ts:377`) reads `lenderLineLimitCents` and refuses over-limit draws with `LOAN_LIMIT_EXCEEDED`. `operatingLineRateBps` (`lending-night.ts:72`) reads `lenderLineSpreadPts` and applies the spread to the rate accrued nightly.

## Trace: covenant → fee and default

1. `covenantsNight` (`lending-night.ts:196`) calls `checkLenderCovenants` only when the farm has lender exposure (debt > 0 or any `lender_doc:` marker), passing `computeNav(checked).total`.
2. `covenantInputsFromState` (`lender.ts:1116`) computes working capital, D/NAV, current ratio, capex (from both `capex_cents` fund and ledger debit entries in `equipment`/`structures`/`land`), new-debt marker, insurance (`cropPolicyActiveFor(state, undefined)`) and collateral-sale marker.
3. `covenantResults` (`lender.ts:509`) evaluates all seven; `checkLenderCovenants` (`lender.ts:1177`) posts the waiver fee via `postLedgerEntry` (`professional_fees` debit, `cash` credit), adds the step-up, and writes breach/waiver/cure markers.
4. After the cure day, a breach records `COVENANT_DEFAULT_PREFIX`, applies `recordLoanDefaultConsequences` (rating + reputation hit) and emits a default notice.

## Trace: pledge → sale gate

- `pledge_collateral` → `resolveCollateralValueCents` (state-derived) → `recordCollateralPledge` and `collateral_value:<id>` fund key.
- `lienSaleGuard`/`lienSaleStatusForLot` (`lender.ts:912`, `:961`) reads `collateral_pledge:` and `lien_release:` markers and returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` = `pay_off_lien` (no payoff yet) or `release_lien` (payoff posted).
- Verified consumers: `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, `sell_machine`, `sell_structure`, `sell_land`, `sell_forage`, `sell_fish`, `sell_bulk_lot`, `sell_perennial_fruit`, `sell_specialty_contract`, machinery auction, energy export, donation, co-op delivery, `dispose_residue_failed_lot`. Exceptions: `settle_negotiated_sale` and `trade_with_neighbour` (action `sell`) — see stage 9.

## Notes

- Credit notices alone are not the point: every notice here has a persisted marker/listener that changes an actual limit, rate, sale gate or ledger balance.
- `get_lender_status` also publishes `persistedLineLimitCents`, `persistedSpreadPts`, and `recorded.*` so the caller can distinguish persisted terms from a fresh hypothetical calculation.
