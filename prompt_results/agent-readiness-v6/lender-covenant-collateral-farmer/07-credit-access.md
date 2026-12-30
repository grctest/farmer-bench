# Stage 7 — Credit access, settlement, and NAV reconciliation

**Stage verdict:** Partially functional. The credit application, scheduled-disbursement, term-loan, operating-line, interest, fee, ledger, and NAV paths are implemented and wired. The access read has a D-rating disagreement, pending disbursement visibility is incomplete, and the Night term-loan servicing path can bypass the persisted lender line limit.

## Credit access trace matrix

| Element | Exact source and registration | Mutation / settlement | Persistence and invariants | Observation / next action | Evidence |
| --- | --- | --- | --- | --- | --- |
| `request_credit` | `src/farmbench/tools/registry/finance-credit.ts#request_credit`; finance, `M/A/E`; products: equipment, government direct/ownership/guaranteed, storage, dealer, supplier | Validates product/amount; computes cap and down payment; runs `creditProductAvailable` and `creditDecision`; posts down payment/guarantee fee; appends a `credit_disbursement` scheduled item when approved | Rate in `programsState.funds`; one pending per product via `hasPendingCreditDisbursement`; `credit_request:<product>:<year>` blocks a second approved request; `debt` is not increased until disbursement; `ledger` stays balanced | Returns `scheduledId`, product, amount, rate, lag, due year/day, loan id, guarantee fee, and ignored arguments | source-verified |
| Scheduled disbursement | `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`; called by `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | On due day, calls `issueTermLoan` with the stored rate and product term, optionally applies a pending collateral pledge, removes the scheduled row, and emits `CREDIT_DISBURSED` | Term loan id `CREDIT-<product>-<scheduledId>`; rate is persisted in funds and then moved to the loan; loan maturity is computed by `creditYearAndDay`; due schedule item is removed; no duplicate cash/debt | The financing becomes visible in `get_credit_status.termLoans`; a notice records the disbursement | source-verified |
| `issueTermLoan` | `src/farmbench/engine/finance.ts#issueTermLoan` | Validates id/balance/rate/due date, rejects duplicate id, applies lender-standing term factor, posts cash/term_loan | `TermLoanState` persisted on `finance.termLoans`; ledger `term_loan` must equal loan balances in `assertFinance` | Future loan payment appears in `get_upcoming_obligations` | source-verified |
| Operating line draw | `src/farmbench/tools/registry/finance.ts#borrow_operating_line`; `src/farmbench/engine/finance.ts#borrowOperatingLine` | Checks persisted line limit plus collateral headroom and tier cap plus headroom; posts cash/operating_loan and increases `finance.debtCents` | Ledger `operating_loan` plus accrued interest equals `finance.debtCents` in the invariant hub; one-year consent marker logic is year-scoped | Returns amount and consent result; `get_credit_status` publishes line cap, persisted limit, debt, and rate | source-verified |
| Interest and servicing | `src/farmbench/engine/finance.ts#accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`; caller `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | Daily operating-line interest, daily term-loan interest, periodic emergency-micro interest, and due loan servicing run in order | Interest posts to `interest`/`accrued_interest` or capitalizes into term-loan balance; due loan payments are removed from term loans; default is recorded once per loan id | `get_credit_status` and `get_lender_status` publish term loans and defaulted loan id | source-verified |
| Ledger / NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#collectRawSums`, `computeNav`, `assertNavBreakdownReconciles` | Every loan, fee, interest, and payment is a balanced posting; `scoreFarmRun` uses the same state fold | NAV debt = operating principal + accrued interest + non-mortgage term loans; land mortgage is in obligations (not double-counted); reconciliation asserts `total = assets - liabilities` | `get_credit_status`, `get_lender_status`, `get_nav_breakdown`, and scoring all read the same state | source-verified |
| `get_credit_status` | `src/farmbench/tools/registry/finance.ts#get_credit_status`; phase `*` | Read-only projection of rating, threshold decisions, pending totals, line rate, term loans, next application/settlement hint | No mutation; can disagree with the mutation path on D rating | Returns `request_credit` as the enabling tool | source-verified |

## Defects and reconciliation gaps

### LCF-03 — Automatic term-loan servicing bypasses the approved line limit

`src/farmbench/engine/finance.ts#serviceDueTermLoans` computes:

- `requiredDrawCents = max(0, loan.balanceCents - cash)`;
- `availableCreditCents = max(0, finance.operatingLineCents - finance.debtCents)`;

and calls `borrowOperatingLine` for `min(requiredDrawCents, availableCreditCents)`.

It does **not** consult `lenderLineLimitCents`, the persisted `lenderLineLimitFundKey` ceiling, or `pledgedCollateralHeadroomCents`. By contrast, `borrow_operating_line` and the negative-cash draw in `interestAccrualNight` do check the persisted limit plus headroom. A farm with a lower approved package limit can therefore have a due term loan paid by an automatic operating-line draw above that limit. This is a **High**, source-verified limit bypass in the core credit path.

The fix is to route the servicing draw through one shared operating-line capacity helper that checks both the persisted package limit and pledged headroom, and to apply the same one-year consent/no-new-debt rule if the line is expanded. Positive regression: a due term loan with a 100,000c approved line caps the auto-draw at 100,000c and defaults the remainder. Negative regression: no due loan, no draw.

### LCF-04 — D-rated credit access read can disagree with application

`get_credit_status` rewrites D to C (`authoritativeRating`, `rating`) before calling `creditProductAvailable` and `creditDecision`. `request_credit` checks `ratingRaw === 'D'` and refuses with `NO_NEW_CREDIT` without calling `creditDecision` (`src/farmbench/tools/registry/finance-credit.ts#request_credit`). A D-rated farmer can therefore see a status result built on a C rating while the actual application is guaranteed to fail. The `recordedRating` field reports D, but the headline `rating`, `approved`, and `rateBps` are misleading. **High**, source-verified. Fix: short-circuit the status read for D with the same `NO_NEW_CREDIT` result or compute both recorded and hypothetical decisions separately without substituting C.

### LCF-07 — Pending disbursements are not enumerated

`get_credit_status` computes `pendingCents` from `state.scheduled` and then uses that total as `amountCents`; it never returns the pending rows, product, due date, pledge, or scheduled id. `get_lender_status` does not list them either. `get_upcoming_obligations` excludes `credit_disbursement` because it is a receivable, not a payable.

`src/farmbench/engine/credit.ts#creditPledgeView` attempts to expose pending pledges, but:

- it reads `credit_<scheduledId>_pledge` from `programsState.funds`;
- no production writer sets that key (`request_credit` uses `recordPendingPledge`, which writes `collateral_pledge_pending:<scheduledId>:<collateralId>` in applications);
- the view is only returned from `file_tax_return` (`src/farmbench/tools/registry/finance-tax.ts`), not from a credit-status read.

This is a **Medium** observability defect: the agent can apply for credit but cannot inspect the scheduled disbursement details from the lender status surface. Fix: return pending `credit_disbursement` rows from `get_credit_status`/`get_lender_status`, and derive `creditPledgeView.pledgedIds` from the pending-pledge applications (or add the missing writer if the funds-key design is retained). Regression: after an approved request, status returns the pending id/product/due/pledge; after Night settlement, the pending row is absent and the term loan is present.

### LCF-08 in the access path

The underwriting screen used by both `request_credit` and `get_credit_status` uses cash/operating-debt for working capital and cash/NAV for DSCR rather than a state-derived balance-sheet/income calculation. This is detailed in [06-distress-interaction.md](06-distress-interaction.md) and is **Medium**. It also means the reported commercial-denial screen can be wrong for a term-loan borrower because `finance.debtCents` excludes `termLoans`.

## Cash, debt, receivables, and NAV reconciliation

- `postLedgerEntry` rejects unbalanced postings; every loan, fee, interest accrual, and repayment posts balanced debits and credits.
- `assertStateInvariants` enforces `ledger.cash === finance.cashCents`, `ledger.term_loan === sum(term loans)`, and `finance.debtCents === operating_loan + accrued_interest` once those accounts are non-zero.
- `collectRawSums` excludes land-mortgage loans from the term-loan debt bucket because the parcel mortgage is already in obligations.
- `reconcileNavBreakdown` and `assertNavBreakdownReconciles` assert that the reported NAV equals assets minus liabilities; the published `termLoanDebt`, `debt`, and `obligations` are included in that same identity.
- On approval, no cash or debt is posted until disbursement; on disbursement, cash and term_loan increase; on interest, accrued_interest/capitalized balance increases; on repayment, both sides decrease. The source does not expose a second settlement writer for approved credit.

No runtime probe was run, so the audit records this as **source-verified** settlement behavior rather than measured end-of-season success.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | All credit/loan tools are registered and phase-open; errors name next tools. |
| Reachable | Pass | Most products have state-derived prerequisites; the year-zero package issue affects rollover, not issuing new credit. |
| Executed | Pass | Handler → scheduled item → Night settlement → term loan is a real path; loan IDs and due dates are persisted. |
| Effective | Partial | Interest, fees, principal, and rates move through ledger; D-status mismatch and servicing limit bypass weaken effective credit governance. |
| Observable and recoverable | Partial | Term loans and defaulted ids are visible; pending disbursement details are not, and the status D rule is misleading. |
| Settled and durable | Pass | Balanced ledger postings, term-loan/ledger invariant, one pending disbursement per product, and NAV reconciliation are present. |
| Repeatable and economical | Partial | Repeat categories are guarded; full-season profitability cannot be established from source alone and was not runtime-probed. |

## Evidence class

All claims in this file are **source-verified**. No fixed-seed public-dispatcher probe was run.
