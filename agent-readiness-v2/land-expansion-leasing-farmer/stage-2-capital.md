# Stage 2 — Capital

Credit, collateral, lender covenants, operating lines, term loans and emergency
micro-credit. Design intent lives in `lat.md/finance.md#Credit and debt`,
`lat.md/finance.md#Lender covenants and collateral`,
`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` and
`lat.md/finance-night.md#Lending and covenants`.

## Intended behavior

- Applications are gated by `creditDecision`, `ratingFromSignals` and
  `creditProductAvailable`, with calibrated working-capital / debt-to-asset /
  DSCR denial triggers and FSA fallback
  (`lat.md/finance.md#Credit and debt`;
  `src/farmbench/engine/credit.ts#creditDecision`, `#ratingFromSignals`,
  `#creditProductAvailable`; `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason`,
  `#CALIBRATED_LENDERS`).
- Covenants, collateral pledges, borrowing base and review windows are
  enforceable constraints on sales and cash
  (`lat.md/finance.md#Lender covenants and collateral`;
  `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#checkLenderCovenants`,
  `#borrowingBaseCents`, `#collateralAdvanceCents`, `#lienSaleGuard`).
- All debt moves double-entry and settles at Night
  (`lat.md/finance.md#Ledger`; `src/farmbench/engine/finance.ts#borrowOperatingLine`,
  `#issueTermLoan`, `#accrueInterest`, `#serviceDueTermLoans`;
  `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`).

## What works now (verified)

- The money paths are real. `request_credit` calls `creditDecision` then schedules
  a `credit_disbursement`
  (`src/farmbench/tools/registry/finance-credit.ts:110-241`); Night
  `settleDueCreditDisbursements` issues the term loan through `issueTermLoan`,
  posting cash/term_loan (`src/farmbench/engine/finance.ts:403-488`). Probe: a
  `request_credit {amountCents:900000000, product:'equipment_term', rating:'A'}`
  returned `OK` with a scheduled disbursement id and a 1050 bps rate.
- Term-loan interest capitalizes and `serviceDueTermLoans` settles/defaults
  (`finance.ts:213-263,323-393`), wired in
  `src/farmbench/engine/finance/lending-night.ts:52-55`.
- `lienSaleGuard` is live: pledged ids block spot/direct/livestock sales with
  `SALE_REQUIRES_LIEN_RELEASE`
  (`src/farmbench/tools/registry/finance-credit.ts#release_lien`;
  `src/farmbench/engine/lender.ts#lienSaleGuard`); `release_lien` is functional.
- **FIXED since v1 — emergency micro-interest is no longer ~10× overcharged.**
  `EMERGENCY_MICRO_PERIOD_PCT = 0.08` is now charged once per 10-day period via
  `TermLoanState.microInterestChargedThroughDay`
  (`src/farmbench/engine/finance.ts:266-298`; `lat.md/finance.md#Credit and debt`),
  instead of every Night. (`request_emergency_micro` itself requires a non-zero
  `amountCents` at the tool boundary — probe returned `VALIDATION_ERROR` with
  `{}`, which is correct input validation, not a defect.)
- `checkLenderCovenants` is now called from the Night lending pass
  (`src/farmbench/engine/finance/lending-night.ts:104`) — the call-site gap is
  closed, but the path is still inert (see LE-05).

## What is broken or missing now

- **Calibrated underwriting remains unwired (Blocker, LE-03).** `request_credit`
  still reads self-attested `rating`, `cashFlowProjectionFiled`, `farmPlanFiled`,
  `newStorage` booleans from tool args
  (`src/farmbench/tools/registry/finance-credit.ts:114-162`), and
  `commercialDenialReason`/`fsaFallbackProduct`/`CALIBRATED_LENDERS` have zero
  production callers (call-site audit of `src/farmbench/tools`). Probe: a
  900,000,000¢ loan was approved with no cap, no DSCR screen and no denial reason.
  `lat.md/finance.md#Credit and debt` describes screens that never fire.
- **Collateral pledges do not raise borrowing capacity (Blocker, LE-04).**
  `pledge_collateral` only appends a `collateral_pledge:<id>` marker
  (`src/farmbench/tools/registry/finance-credit.ts:315-365`;
  `src/farmbench/engine/lender.ts#recordCollateralPledge`). `borrowingBaseCents`
  and `collateralAdvanceCents` are referenced only by the `get_lender_status`
  calculator (`finance.ts:882`), and `borrowOperatingLine` is capped by the fixed
  `state.finance.operatingLineCents` (`finance.ts:29-42`), which only
  `rolloverOperatingLine` ever reduces (`lender.ts:703-711`). No tool raises it.
- **Covenants are inert and the default sentinel is invalid (Blocker, LE-05).**
  `checkLenderCovenants` still returns early when there are no `lender_doc:`
  documents (`src/farmbench/engine/lender.ts:581`), and no production tool writes
  that prefix (call-site audit: only `lender.ts:341-347` reads it). The unreachable
  default path sets `defaultedLoanId:'COVENANT'` (`lender.ts:663`), which the
  invariant at `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
  rejects because no such loan exists in `state.finance` — wiring the writer
  without changing this would crash state validation.
- **Operating-line interest ignores the calibrated rate (Medium).** Night
  accrual hardcodes a flat 8% (`src/farmbench/engine/finance/lending-night.ts:52`),
  so `DEFAULT_PRIME_PCT`/`creditRateBps` can disagree with what accrues.
- **Rating derivation is partial (Medium).** `ratingFromSignals` remains
  production-unwired; markers round-trip via `creditRatingFromApplications` but
  are not state-derived.
- **Same-night disbursement/maturity ordering (Medium).**
  `settleDueCreditDisbursements` runs after `serviceDueTermLoans`
  (`lending-night.ts:55-56`), so a disbursement landing on a maturity day cannot
  prevent default.

## Exact fixes

1. **LE-03:** in `finance-credit.ts#request_credit`, replace argument-sourced
   rating/filing booleans with `creditRatingFromApplications(state)` and real
   filed-state predicates; call `commercialDenialReason(state, amountCents)` and
   enforce per-product `CALIBRATED_LENDERS` caps/rates. Verify: a DSCR-failing
   application is denied and an oversized loan is capped.
2. **LE-04:** make `pledge_collateral` validate collateral and store its value;
   compute headroom via `borrowingBaseCents`/`collateralAdvanceCents` and use it
   as the `borrowOperatingLine` cap; add an "increase operating line" path that
   raises the limit against pledged collateral. Verify: pledging a $1M parcel
   raises headroom by `ADVANCE_RATE_PCT × value` and a larger draw is rejected.
3. **LE-05:** add a `file_lender_package` tool writing `LENDER_FILED_DOC_PREFIX`
   markers (or derive them from filed plan/tax state), replace the `'COVENANT'`
   sentinel at `lender.ts:663` with a dedicated `covenantDefault` flag or a real
   term-loan id, and surface `covenantResults` through `get_lender_status`. Verify:
   a breached threshold emits a notice and `assertStateInvariants` still passes.
4. Wire `creditRateBps` into Night accrual and move disbursement settlement before
   the maturity sweep (or defer maturity checks one day).
