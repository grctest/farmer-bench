# Stage 2 — Capital

**Verdict: Partially functional.**

The credit path is real and mostly state-derived: the rating comes from persisted
application markers (default `B`), caller-supplied rating/rate/tenor arguments
are echoed as ignored, product caps apply, approved requests schedule a
`credit_disbursement` that the Night pass turns into a term loan, and interest
capitalizes nightly. What is partial is the lender-compliance envelope around
new debt: the capex covenant is only fed by machinery purchases, and the
new-debt covenant only by operating-line draws, so land, structures,
automation and water capital move outside them (LAND-04).

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `request_credit` (`action: borrow_credit`) | `src/farmbench/tools/registry/finance-credit.ts` order 21.6, domain `finance`, phase `M/A/E` | phase + agent-admitted | `financeCreditToolEntries`; `creditDecision`, `creditProductCapCents`, `hasPendingCreditDisbursement` | schedules `credit_disbursement`; no immediate cash | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` → `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts`) | `TermLoanState` appended to `finance.termLoans`; `term_loan` ledger must equal loans (invariant hub) | `CREDIT_DISBURSED` notice; `get_credit_status` reads pending disbursements | `issueTermLoan` debits cash / credits `term_loan`; interest debited to `interest` and capitalized | source-verified |
| `borrow_operating_line` (`action: borrow`) | `src/farmbench/tools/registry/finance.ts` order 20 | phase | `financeToolEntries`; `borrowOperatingLine`, `lenderLineLimitCents`, `pledgedCollateralHeadroomCents` | draws the line and raises `finance.debtCents` | `interestAccrualNight` (interest and negative-cash cover) | `operating_loan` + `accrued_interest`; `debtCents` bounded by line + collateral | returns `limitCents`, consent flags; `LOAN_LIMIT_EXCEEDED` names `get_lender_status` | cash debit / operating-loan credit | source-verified |
| `request_emergency_micro` (`action: borrow_emergency`) | `src/farmbench/tools/registry/finance.ts` order 21.5 | phase | `financeToolEntries`; `emergencyMicroLoanDrawCents`, `requestEmergencyMicro`, `openEmergencyMicroLoan`, `emergencyMicroDistressReason` | opens one term loan capped at 500,000 cents | `accrueEmergencyMicroInterest` every 10-day period | one open micro loan; `microInterestChargedThroughDay` | `NOT_ELIGIBLE` names `get_insolvency_status`; `PRECONDITION_FAILED` names `repay_term_loan` | cash debit / `term_loan` credit; 8 % per 10 days | source-verified |
| `pledge_collateral` (`action: pledge`) | `src/farmbench/tools/registry/finance-credit.ts` order 21.8 | phase | `financeCreditToolEntries`; `resolveCollateralValueCents`, `recordCollateralPledge` | writes `collateral_pledge:<id>` and the value key | none (state read by `borrow_operating_line`) | caller `collateralValueCents` ignored; stored grain needs a warehouse receipt | `COLLATERAL_PLEDGED` notice; `INELIGIBLE_COLLATERAL` names `record_warehouse_receipt` | no posting; raises line headroom at 60 % | source-verified |
| `release_lien` (`action: release_lien`) | `src/farmbench/tools/registry/finance-credit.ts` order 21.9 | phase | `financeCreditToolEntries`; `recordLienRelease` | writes `lien_release:<id>` after a payoff artifact | none | refuses `NOT_PLEDGED` / `PAYOFF_REQUIRED` | `LIEN_RELEASED` notice | no posting | source-verified |
| `file_lender_package` (`action: file_lender_package`) | `src/farmbench/tools/registry/finance-credit.ts` order 21.65 | phase | `financeCreditToolEntries`; `lenderPackageStatus`, `operatingLineLimit`, `borrowingBaseFromState` | persists year-stamped doc markers plus a line limit/spread | none (covenant check is a separate Night pass) | prior-year markers cannot satisfy this year; cash-flow projection needs a verified accountant artifact | returns recomputed `lineLimit` | no posting | source-verified |

## Traced end to end

1. **Underwriting.** `request_credit` derives `ratingRaw` from
   `src/farmbench/engine/credit.ts#creditRatingFromApplications` (persisted
   `credit_rating:` marker, default `B`) and passes it to
   `src/farmbench/engine/credit.ts#creditDecision`. An `A` rating shortens the
   lag to 3 days; product caps come from `creditProductCapCents`. The caller's
   `rating`, `rateBps`, `primePct`, `tenorDays`, `lagDays`,
   `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`,
   `promotionalRateOffered`, `downPaymentPct` and `guaranteePct` are all placed
   in `ignoredArgs`.
2. **Denial recovery.** A failed commercial request records
   `commercial_denial:<product>` and returns `CREDIT_DENIED` with an
   `enablingTool` and, where the ratios warrant it, `fsaFallbackProduct`. The
   government-direct product then requires that recorded denial, a live
   commercial screen, a filed projection and a farm plan.
3. **Scheduling and disbursement.** An approved request schedules
   `credit_disbursement` after the published lag; `interestAccrualNight` runs
   `settleDueCreditDisbursements`, which issues `CREDIT-<product>-<scheduledId>`
   at the stored rate and maturity, pledges any pending collateral, and clears
   the disbursement funds keys. A request whose lag would cross day 365 is
   refused with `LEAD_TIME_EXCEEDS_HORIZON`.
4. **Interest and debt sync.** `accrueInterest` prices the operating line from
   prime plus the rating/step-up/package spread and the standing factor;
   `accrueTermLoanInterest` capitalizes each term loan's daily interest. The
   `term_loan` account and `finance.termLoans` are reconciled by the invariant
   hub.
5. **Collateral / lien sale guard.** `pledge_collateral` accepts only a real
   machine, structure or lot; stored grain additionally needs a warehouse
   receipt; the value is resolved from state and the caller's number is
   ignored. `lienSaleGuard` refuses a sale of a pledged id until
   `pay_off_lien` posts the payoff and `release_lien` records the release.

## Caller-controlled values checked

| Argument family | Tool | Disposition | Evidence class |
| --- | --- | --- | --- |
| `rating`, `rateBps`, `primePct`, `tenorDays`, `lagDays` | `request_credit` | ignored and echoed | source-verified |
| `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct`, `guaranteePct` | `request_credit` | ignored; state-derived | source-verified |
| `collateralValueCents` | `pledge_collateral` | ignored; `resolveCollateralValueCents` | source-verified |
| `debtCents`, `ebitdaCents`, `maxRatio`, `day`, `filedDocuments`, `openBreaches`, `tierCapCents`, `rating` | `get_lender_status` | accepted as explicit what-if overrides on a **read-only** readout | source-verified |

## Defects

- **LAND-04 (Medium)** — land purchases bypass the capex and new-debt covenant
  bookkeeping, and auction purchases record no tax basis. See
  [findings-and-fixes.md](findings-and-fixes.md#LAND-04).
- **LAND-05 (Medium)** — the owner-only lease binding authority is not applied
  to the land-purchase verbs. See
  [findings-and-fixes.md](findings-and-fixes.md#LAND-05).

## Limits

No runtime probe. The credit decision is proven from source, not from a
dispatched call. The committed reference year does not exercise a land
purchase or a credit disbursement, so it is not evidence for this stage.
