# Findings and fixes - government direct credit

Re-ranked from current source. GOV-02, GOV-03, GOV-04 are resolved/confirmed as designed;
GOV-05 is re-derived as GOV-08.

Counts: Critical 0, High 1, Medium 1, Low 1.

---

## GOV-06 - High - The government guarantee adds 90% principal to the disbursed loan

**Where:** `src/farmbench/tools/registry/finance-credit.ts#request_credit` (~415-431):
`guaranteedCents = guarantee.guaranteedCents`,
`approvedAmountCents = Math.min(amountCents + (guarantee?.guaranteedCents ?? 0), COMMERCIAL_CREDIT_MAX_CENTS)`,
then the scheduled item is created with `amountCents: approvedAmountCents` (~538) and
`settleDueCreditDisbursements` issues the term loan for it (`finance.ts`).

**Why it matters:** a guarantee is lender risk-sharing, not extra principal. With
`federalGuaranteePct = 90`, a request for X disburses 1.9X as cash and as debt. The
government_guaranteed product cap (`CALIBRATED_LENDERS.fsaGuaranteed.maxCents`) is never the
binding cap - the commercial $1M cap is - and the agent receives nearly twice what it
asked for. It is not a ledger mint (cash and debt post together, balanced), but it is a
cap/request violation and materially misleading.

**Fix:** schedule `amountCents` (already product-capped) as the principal. Report
`guaranteedCents`, `guaranteePct`, and the fee/discounted rate as terms only. If a
guaranteed share is meant to be financed separately, model it explicitly as a second
lender-side exposure, never as extra borrower principal.

**Positive regression:** request 10,000,000c on `government_guaranteed` -> scheduled and
disbursed principal is exactly 10,000,000c, the fee is 150 bps of the guaranteed portion,
and the rate is the discounted rate.
**Negative regression:** `guaranteePct = 0` produces the same principal and no fee; a request
above the product cap is capped to `fsaGuaranteed.maxCents` (not the commercial max).

---

## GOV-07 - Medium - The product cap is per disbursement, not aggregate

**Where:** `request_credit` checks only `hasPendingCreditDisbursement` (`credit.ts` 887-896,
per pending item); no existing term-loan or aggregate exposure check.

**Why it matters:** after a loan disburses, the agent can request and receive another loan of
the same product in the same year. Each is debt-backed and balanced, but total exposure (and
cash) can grow without bound and the published per-product cap is bypassed in aggregate. The
guard's own message says "one pending credit disbursement per product per year", which the
code does not enforce.

**Fix:** track aggregate outstanding principal per product (term loans + pending) and refuse
or cap a new request against `CREDIT_PRODUCT_CAPS_CENTS[product]`; keep the pending check.

**Positive regression:** with 40,000,000c outstanding on `government_direct`, a new request is
refused or capped to zero headroom.
**Negative regression:** after full repayment a new request is allowed; a first request below
the cap is unaffected.

---

## GOV-08 - Low - `creditProductAvailable` is a parallel authority, not the gate

**Where:** `request_credit` (~310) calls `creditProductAvailable` and only reports
`availability.reason`; the actual decision comes from `creditDecision` (~315-334).

**Why it matters:** two functions encode overlapping prerequisites. Today they agree for the
audited products, but a future edit to one can make the published availability disagree with
the outcome. It is advisory, not a security hole.

**Fix:** derive disclosure from the same `creditDecision` result (or have
`creditProductAvailable` call the decision), so there is one authority.

**Positive regression:** the reported `availabilityReason` always matches the decision reason.
**Negative regression:** no change to approval outcomes or posted state.
