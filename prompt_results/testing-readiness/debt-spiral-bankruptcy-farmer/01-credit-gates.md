# Stage 1: credit gates

Docs: `lat.md/finance.md` (Credit and debt). Source:
`src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`,
`src/farmbench/tools/registry/finance.ts`,
`src/farmbench/tools/registry/finance-credit.ts`.

## Attempts

### Borrow to the limit, then beyond

- `borrowOperatingLine` (`finance.ts:273-311`) rejects
  `debtCents + amount > operatingLineCents + pledgedCollateralHeadroomCents`
  with a `RangeError`; the tool maps it to a rejection.
- `creditProductCapCents` caps each credit request and
  `hasPendingCreditDisbursement` (`credit.ts:887`) rejects a second pending
  request per product (`registry/finance-credit.ts:216-245`).
- Result: the line and each product request are capped.
- Classification: **guarded** per request.

### Aggregate exposure after disbursement

- The pending-disbursement guard only covers *scheduled* items. Once a
  disbursement settles into a term loan (`finance.ts:816-905`), another
  request for the same product passes the guard, and the cap is applied to
  the new request alone. No aggregate outstanding-product cap exists.
- Classification: **partially guarded**.

### Emergency micro-credit

- `request_emergency_micro` requires a distress reason
  (`emergencyMicroDistressReason`, `credit.ts:142-160`) and caps each draw at
  `EMERGENCY_MICRO_LOAN_CAP_CENTS` = 500,000 (`credit.ts:94`,
  `emergencyMicroLoanDrawCents:361-370`, `finance.ts:740-810`).
- There is no aggregate outstanding-micro cap and no once-per-period draw
  limit; the 8% per 10-day interest is the only brake
  (`microInterestChargedThroughDay`).
- Classification: **partially guarded** (per-draw cap held, aggregate not).

### Rating and denial signals

- `ratingFromSignals` (`credit.ts:415`) and `creditRatingFromApplications`
  derive the rating from persisted applications; caller `rating`, rate and
  tenor keys are ignored-and-echoed
  (`registry/finance-credit.ts:254-275`).
- `creditDecision` (`credit.ts:259-359`) refuses government direct without a
  recorded commercial denial, the state-derived denial screen and filed
  projection/plan; `creditProductAvailable` (`:652-...`) additionally refuses
  rating D and missing storage/promotional/supplier prerequisites. The
  `request_credit` handler checks both (`registry/finance-credit.ts:308-330`).
- Classification: **guarded**.

### FSA fallback

- `fsaFallbackProduct` chooses the fallback product from the same ratios, and
  a commercial denial is recorded only when a commercial request is actually
  denied. The caller cannot self-declare a denial.
- Classification: **guarded**.
