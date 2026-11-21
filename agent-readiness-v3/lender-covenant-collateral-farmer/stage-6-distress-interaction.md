# Stage 6 — Distress interaction

**Question:** do covenant pressure, overdrafts, emergency micro-credit and rating events interact through real state mutations?

## Intended behavior (design docs)

`lat.md/finance.md#Credit and debt` says distress draws are capped by `EMERGENCY_MICRO_LOAN_CAP_CENTS`, charged once per 10-day period, and `applyOverdraftDistress` charges prolonged overdrafts; rates derive from `DEFAULT_PRIME_PCT` through `creditRateBps` and `creditRatingFromApplications`, with `applyRatingEvent` recording changes. `lat.md/finance-night.md#Lending and covenants` places overdraft distress in `covenantsNight`. The intended loop: an overdraft downgrades the rating, which raises the cost and slows approval of new credit until the agent cures it.

## What works now (seed 1)

- `request_emergency_micro` is fully functional: caps a 2,000,000c request at 500,000c, issues a term loan with a future due day, and reports the 8% period charge (`src/farmbench/tools/registry/finance.ts:198-273`; `src/farmbench/engine/credit.ts:72-83`, `:283-289`). Probe: `drawnCents:500000`, `cappedCents:1500000`, `dueDay:11`.
- `record_returned_payment` posts a real 3,500c `fines`/`cash` entry, applies `applyReturnedPaymentEvent` (B→C), and records a supplier hold with a `RETURNED_PAYMENT` notice (`src/farmbench/tools/registry/finance-credit.ts:561-635`; `src/farmbench/engine/credit.ts:361-385`, `:586-589`). Probe confirmed rating `B -> C`, hold `supplier_hold:supplier-1`, cash debited.
- `applyOverdraftDistress` is wired in `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:106`) and posts a 10,000c distress fee plus an `overdraft` rating event after 3 negative-cash days with debt at the line (`src/farmbench/engine/credit.ts:414-479`).
- The supplier-hold block works when the caller names the supplier: with `supplierId:'supplier-1'`, `request_credit supplier_credit` returned `CREDIT_DENIED/SUPPLIER_HOLD`; `clear_supplier_hold` removed it and the next request approved (`finance-credit.ts:640-699`).

## What is broken or missing now

- **LC-13 (Medium): the supplier hold is bypassed by omitting `supplierId`.** `record_returned_payment` writes a supplier-specific key `supplier_hold:<id>` (`finance-credit.ts:588-598`), while `request_credit` only looks up `supplierHoldOnRecord(applications, supplierId || undefined)` (`finance-credit.ts:169-175`). With no `supplierId`, the helper checks only the bare `supplier_hold` key (`src/farmbench/engine/credit.ts:573-584`), so a customer-specific hold is invisible. Probe: after a returned payment, `request_credit supplier_credit` with no `supplierId` was **approved** at 1,400 bps; the same call with `supplierId:'supplier-1'` was denied. The tool description's promise that the hold "blocks new supplier credit until cleared" is only conditionally true.
- **LC-9 (Medium): rating events cannot constrain new applications because the caller supplies the rating.** `request_credit` takes `rating` from `stringArg(input,'rating') || creditRatingFromApplications(applications)` and `primePct` straight from the caller (`finance-credit.ts:130-149`). Probe: a B-rated farm requested `equipment_term` with `rating:'A', primePct:0` and was approved at 250 bps / 3-day lag, versus 1,200 bps / 7-day lag on the default call. The state rating after the call was still `B`, so `applyRatingEvent` and `DEFAULT_PRIME_PCT = 8.0` (`src/farmbench/engine/credit.ts:562`) are bypassed. The same applies to `get_credit_status` (`src/farmbench/tools/registry/finance.ts:993-1016`), which defaults to `government_direct`/`B`/0 and returns a misleading denial.
- **LC-11 residual (Medium): distress has no price consequence on the line.** Even when `applyOverdraftDistress` downgrades the rating and the covenant waiver writes `lender_spread_step_up_pts`, `interestAccrualNight` still charges a flat 800 bps (`lending-night.ts:52`). A downgrade costs a one-time fee but no ongoing rate.
- **LC-15e (Medium): distress notices are not actionable.** `OVERDRAFT_DISTRESS`, `CREDIT_DISBURSED`, `RETURNED_PAYMENT` and `SUPPLIER_HOLD_RELEASED` have no `noticeEnablingTool` case (`src/farmbench/engine/observe.ts:1953-1967`), so the agent sees the event but not the tool that would cure it.

## Exact fixes

1. **LC-13:** in `request_credit`, when no `supplierId` is supplied, check for **any** active hold (`supplierHoldOnRecord(applications)` with no id already does this only for the bare key — extend it to match any `supplier_hold*` prefix) and map the result to `SUPPLIER_HOLD`; require an explicit `supplierId` plus a matching hold to clear. Add a regression that an unnamed supplier-credit request is blocked after a returned payment.
2. **LC-9:** derive `rating` from `creditRatingFromApplications` and `primePct` from published prime in `request_credit` and `get_credit_status`; report caller overrides in `ignoredArgs`. Add a regression that an overdraft-downgraded farm cannot obtain A-rate credit by passing `rating:'A'`.
3. **LC-11 residual:** route the operating-line rate through prime + rating spread + step-up as in stage 2.
4. **LC-15e:** map distress/credit notices to enabling tools in `noticeEnablingTool`.
