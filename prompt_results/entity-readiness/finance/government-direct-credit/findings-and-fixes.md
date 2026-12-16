# Findings and fixes — government direct credit

Re-derived from commit `04d291f4c`.

## GOV-A — Low [source-verified] — two underwriting screens, one decision authority

- Where: `src/farmbench/tools/registry/finance-credit.ts#request_credit` computes `creditProductAvailable(...)` but decides with `src/farmbench/engine/credit.ts#creditDecision`; `availabilityReason` can say unavailable while the decision approves (or vice versa).
- Fix: make `creditProductAvailable` the single gate, or have `creditDecision` consume it.
- Positive regression: status and application agree for every product/rating.
- Negative regression: no caller flag can make an unavailable product approve.

## GOV-B — Medium [source-verified] — the guaranteed fallback does not pay

- Where: `src/farmbench/engine/credit.ts#creditDecision` government-direct branches return `approved: false` with `product: 'government_guaranteed'` and `lagDays: CREDIT_FALLBACK_ADVISORY_LAG_DAYS` (14).
- Why: the response looks like a fallback decision, but no disbursement is scheduled; the agent must re-apply. The prompt explicitly warns not to assume an advisory leg pays.
- Fix: either schedule one labelled guaranteed disbursement, or return an explicit `requiresNewApplication: true` with `enablingTool: request_credit` in the denial.
- Positive regression: a denied direct request either schedules the guaranteed product once or clearly says a new application is required.
- Negative regression: the first call never creates two loans or frees cash.

## GOV-C — Low [source-verified] — cross-year lag is refused at the crop-year cutoff

- Where: `request_credit` horizon guard compares against day 365 of the current crop year.
- Why: a disbursement that would settle early next year is refused even though the run horizon may still cover it; conservative, but it can block a legitimate application.
- Fix: compare against the run horizon when one is known, and keep the crop-year message otherwise.
- Positive regression: a day-360 application with a 10-day lag settles next year when the horizon allows.
- Negative regression: past-horizon requests still refuse before posting a fee.

## Resolved / not re-reported

- GOV-01 second disbursement per product per year (now `hasPendingCreditDisbursement`).
- OL-04 horizon guard before the guarantee fee (present).
- Caller filing/rating flags echoed; caps from calibrated lenders; Night settlement.
