# Stage 5 - Booking, lead time and capacity

**Contract:** the credit limit and collateral capacity are code-derived, not caller-supplied; pledging respects the working-capital 500,000¢, D/NAV 0.6, current-ratio 1.2 and capex-cap 200,000¢ thresholds; amounts are integer cents; a second pledge cannot exceed eligible collateral; `request_credit` and `file_lender_package` are idempotent.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Credit amount is capped, not caller-set | `finance-credit.ts#request_credit` takes `min(requestedAmountCents, creditProductCapCents(product))` and caps again at `COMMERCIAL_CREDIT_MAX_CENTS`; `CREDIT_PRODUCT_CAPS_CENTS` includes calibrated FSA maxima (`credit.ts:97-116`) | source-verified |
| Caller rate/tenor args are ignored | `CREDIT_RATE_TENOR_ARG_KEYS` are echoed in `ignoredArgs`; `primePct = DEFAULT_PRIME_PCT`; `rating` ignored | source-verified |
| Collateral value is state-derived | `lender.ts#resolveCollateralValueCents` reads a real machine, structure or lot; lot value passes the shared outlet decision; caller `collateralValueCents` is echoed ignored (`finance-credit.ts` lines 800-807) | source-verified |
| Thresholds respected at pledge time | `pledge_collateral` checks none of the four covenant thresholds; they are evaluated later by `covenantResults` in the Night check. A pledge increases draw headroom, so it can enable a draw that later breaches D/NAV. | source-verified |
| Integer cents | amounts pass `Number.isSafeInteger` checks in `request_credit`; `operatingLineLimit`/`guaranteePricingCents` round to integer cents | source-verified |
| Aggregate pledge bound | each pledge resolves one real asset and `recordCollateralPledge` is idempotent per id, but no check compares the sum of pledges with `eligibleCollateralCents`; the same economic value can be pledged through a lot **and** counted in the borrowing base | source-verified |
| Double count | `borrowingBaseFromState` counts receipted grain at 60%; `borrow_operating_line` adds `pledgedCollateralHeadroomCents` (60% of the same pledged lot) on top of the persisted package limit | source-verified |
| Lead time | processing lag by product/rating (`creditProcessingLagDays`), disbursement scheduled and settled by `settleDueCreditDisbursements`; a settlement past day 365 is refused with `LEAD_TIME_EXCEEDS_HORIZON` | source-verified |
| `file_lender_package` idempotent | document keys are filtered by `applications.includes`; same-day repeat writes the same limit/spread/day | source-verified |
| `request_credit` idempotent | guarded by `hasPendingCreditDisbursement(scheduled, product)` only; after disbursement the same product can be requested again (`credit.ts:1014-1023`, `finance.ts:323-357`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `request_credit` (`product`, `amountCents|amount`, optional `collateralId`, `supplierId`; caller `rating`/rate/insurance keys admitted but ignored), `pledge_collateral` (`collateralId`, optional `loanId`), `borrow_operating_line` (`amountCents|amount`, `consent`).
- **Registration and availability predicate:** unconditional, phase `M/A/E`.
- **Handler:** `finance-credit.ts#request_credit`, `#pledge_collateral`; `finance.ts#borrow_operating_line`.
- **Engine mutation:** `creditDecision`, `creditProductAvailable`, `recordPendingPledge`, `recordCollateralPledge`, `deriveCollateralFunds`, `borrowOperatingLine`.
- **Scheduler/Night caller:** `settleDueCreditDisbursements` issues the term loan on the due day; `interestAccrualNight` draws on the line to cover negative cash.
- **Persisted state and invariants:** `scheduled` credit disbursements, `funds.credit_<id>_rateBps`, `funds.credit_<id>_pledge`, `collateral_value:*`, `credit_request_seq`; `assertProgramsState` checks funds are finite/non-negative.
- **Observation/alert:** `get_credit_status`, `get_lenderStatus`, `CREDIT_DISBURSED` notice, `creditPledgeView`.
- **Ledger/NAV settlement:** disbursement debits cash and credits the term-loan liability; a draw debits cash and credits `operating_loan`.
- **Exact source symbol:** `src/farmbench/engine/credit.ts#creditDecision`, `#hasPendingCreditDisbursement`; `src/farmbench/engine/lender.ts#pledgeCollateralValueCents` family.
- **Evidence class:** source-verified.

## Assessment

The booking path is genuinely engine-priced: caller amounts are capped, rates and ratings are ignored, and collateral value comes from real state. The weaknesses are:

- **Eligible collateral is defined twice.** The borrowing base counts livestock with IDs and owned-land equity but `resolveCollateralValueCents` cannot pledge a herd or a parcel; conversely, machinery and structures can be pledged but never enter the borrowing base.
- **No aggregate pledge cap.** Each pledge is individually real, but pledged grain is counted in both the base and the headroom, so capacity is overstated relative to one collateral value.
- **Idempotency is pending-only.** `request_credit` is protected only while a disbursement is scheduled.

## Findings

- LEND-02 (double count), LEND-14 (duplicate request), LEND-17 (collateral asymmetry). No aggregate-cap finding is raised separately because each pledge resolves distinct real assets; the double count is the concrete overstatement.
