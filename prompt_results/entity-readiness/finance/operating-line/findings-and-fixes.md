# Findings and fixes — operating line

Severity scale: Critical / High / Medium / Low. Evidence class in brackets. All findings were re-derived from the current tree (commit `04d291f4c`).

## OL-A — Medium [source-verified] — status publishes a rate the line does not charge

- Where: `src/farmbench/tools/registry/finance.ts#get_credit_status` (`rateBps: creditRateBps(authoritativeProduct, …)`), versus `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`.
- Why it matters: `authoritativeProduct` is `equipment_term` (or `government_direct`), so `rateBps` is unrelated to the operating line. The line rate includes prime, rating spread, step-up points, package spread and `lenderStandingTermFactor`; none is published as a line rate.
- Fix: add `operatingLine.rateBps` computed by the same helper as `interestAccrualNight` (extract one `operatingLineRateBps(state)` function), and rename/annotate the existing field.
- Positive regression: with a `B` rating, a step-up and standing 85, `get_credit_status.operatingLine.rateBps` equals the rate used by `accrueInterest`.
- Negative regression: a caller-supplied `rate`/`primePct` is echoed as ignored and does not change the published line rate.

## OL-B — Low [source-verified] — Night covenant insurance test is not per-crop

- Where: `src/farmbench/engine/lender.ts#checkLenderCovenants` calls `covenantInputsFromState(state, navCents)` without `cropId`; `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` then accepts any active policy.
- Fix: pass the covenant's target crop where one exists, or document the farm-level test explicitly in `lat.md`.
- Positive regression: an active corn policy does not satisfy a covenant tied to a failed soybean sale.
- Negative regression: no policy at all still breaches `insurance_maintained`.

## OL-C — High [source-verified] — permanent `new_debt_without_consent` marker

- Where: writer `src/farmbench/tools/registry/finance.ts#borrow_operating_line` → `src/farmbench/engine/credit.ts#withCovenantMarker`; reader `src/farmbench/engine/lender.ts#covenantInputsFromState` (`applications.includes('new_debt_without_consent')`).
- Why it matters: the marker is never cleared or year-scoped, so one unconsented draw breaches `no_new_debt` in every later covenant check, re-charging waiver fees each year and eventually defaulting the line even after repayment.
- Fix: year-scope the marker (`new_debt_without_consent:<year>`) or clear it when the line is fully repaid or consent is recorded; keep the breach record year-scoped as it already is.
- Positive regression: unconsented draw in year 0 → breach/waiver in year 0; after full repayment the year-1 check has no `no_new_debt` breach.
- Negative regression: an outstanding unconsented draw still breaches, and a repeated draw does not double-charge a waiver.

## OL-D — Medium [source-verified] — repayment reports success with no payment

- Where: `src/farmbench/tools/registry/finance.ts#repay_operating_line`; `src/farmbench/engine/finance.ts#repayOperatingLine` caps at cash/debt and returns unchanged state.
- Fix: return `NOTHING_TO_REPAY` when debt is zero and `INSUFFICIENT_FUNDS` (with shortfall and `enablingTool: borrow_operating_line`) when cash is zero, instead of `OK`.
- Positive regression: repay with cash posts the payment and reduces `debtCents`.
- Negative regression: repay with zero cash leaves the ledger untouched and returns a rejection with the shortfall.

## OL-E — Medium [source-verified] — automatic draw bypasses the new-debt covenant

- Where: `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` calls `borrowOperatingLine` directly, while the manual path sets the marker at `src/farmbench/tools/registry/finance.ts:459`.
- Fix: either mark the automatic draw (consistent covenant treatment) or add an explicit, tested exemption and document it.
- Positive regression: spending cash negative without consent produces the same covenant state as an equivalent manual draw.
- Negative regression: a consented manual draw still records consent and no breach.

## OL-F — Medium [source-verified] — no debt-to-ledger invariant

- Where: `src/farmbench/engine/state/invariants.ts#assertFinance`/`#assertLedger` check cash and term-loan parity but not `finance.debtCents === operating_loan + accrued_interest`.
- Fix: add the parity invariant (with a clear error message) and a round-trip regression.
- Positive regression: draw → accrual → repay ends with equal counter and ledger.
- Negative regression: a handler that bumps `debtCents` without a posting fails the invariant sweep.

## Prompt-citation notes

- `EMERGENCY_MICRO_LOAN_CAP_CENTS` belongs to the emergency micro-loan, not the operating line (Low, prompt conflation; not a source defect).
