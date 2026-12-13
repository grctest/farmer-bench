# Findings and fixes (ranked by severity)

All findings are source-verified; none was re-probed at runtime.

---

## F1 - MEDIUM: Emergency micro-credit cap is per draw, not aggregate

**Where:** `src/farmbench/engine/credit.ts` (`EMERGENCY_MICRO_LOAN_CAP_CENTS`
`:94`, `emergencyMicroLoanDrawCents` `:361-370`),
`src/farmbench/engine/finance.ts#requestEmergencyMicro` (`:740-810`),
`src/farmbench/tools/registry/finance.ts#request_emergency_micro`
(`:517-610`).

**Why:** each draw is capped at 500,000 cents, but nothing caps the sum of
outstanding micro loans or limits draws per period. A distressed farm can
stack them (up to 12 per batch round), each resetting
`microInterestChargedThroughDay`, which both deepens the spiral and defers
the next interest charge.

**Fix:** compute the outstanding `emergency_micro` balance from
`finance.termLoans` (ids prefixed `EMERGENCY_MICRO_LOAN_PREFIX`) and refuse a
draw that would exceed the aggregate cap (or one draw per 10-day period) with
`LIMIT_REACHED` and the remaining cap in `data`.

**Regression scenarios:**
- Positive: after one 500,000-cent draw, a second draw is refused with
  `LIMIT_REACHED` and no new loan/ledger entry.
- Negative: the first draw still works when a distress reason exists, and
  interest accrues once per 10-day period.

---

## F2 - MEDIUM: Credit cap is per request; a disbursed product can be requested again

**Where:** `src/farmbench/tools/registry/finance-credit.ts#request_credit`
(`:216-245`, `:300-330`), `src/farmbench/engine/credit.ts`
(`CREDIT_PRODUCT_CAPS_CENTS`, `hasPendingCreditDisbursement` `:887`),
`src/farmbench/engine/finance.ts#settleDueCreditDisbursements` (`:816-905`).

**Why:** the duplicate guard only sees pending `credit_disbursement` items. After a disbursement settles into a term loan the item is removed, so another request of the same product passes the guard and gets a fresh per-request cap.

**Fix:** record a per-product per-year issuance marker (or sum outstanding
term loans by product) and refuse a request that would exceed the per-product
exposure cap, with the remaining headroom in `data`.

**Regression scenarios:**
- Positive: a second `equipment_term` request after the first disbursed is
  refused with the remaining exposure cap.
- Negative: the first request and requests for a different product still
  work, and the processing-lag schedule is unchanged.

---

## F3 - MEDIUM: A default is terminal even if the debt is repaid

**Where:** `src/farmbench/engine/scoring.ts#bankruptcyReason`
(`:1817-1835`), `src/farmbench/engine/finance.ts` (`:687-688`),
`src/farmbench/engine/lender.ts` (`:1196`),
`src/farmbench/tools/registry/leases.ts` (`:1261-1278`),
`src/farmbench/runner/dispatcher.ts` (`:1207-1217`).

**Why:** `defaultedLoanId`/`mandatoryPaymentFailure` are never cleared by
repayment, and mutations are blocked once the reason is set, so the
documented recovery path cannot be exercised. Only a land sale that pays the
named loan clears the marker.

**Fix:** if recovery is intended, allow the cure tools (`repay_loan`,
`repay_operating_line`, a dedicated `cure_default`) through the terminated
gate when they target the named loan, clear the marker on full payment with a
`DEFAULT_CURED` record, and reset `insolventDays`/`negativeCashDays`;
otherwise document terminal-only semantics in `lat.md/finance.md`.

**Regression scenarios:**
- Positive (cure): paying the defaulted loan in full clears the reason, the
  dispatcher resumes ordinary calls, and the score uses the holding basis.
- Negative (terminal): while the loan is unpaid the gate still returns
  `BANKRUPT` and the forced basis is used.

---

## F4 - LOW: Credit underwriting screens total debt from the operating-line counter only

**Where:** `src/farmbench/tools/registry/finance-credit.ts` (`:300-330`),
`src/farmbench/tools/registry/finance.ts` (`:1200-1210`, `:1326-1340`),
`src/farmbench/engine/finance.ts#issueTermLoan` (`:434-491`).

**Why:** `issueTermLoan` does not update `finance.debtCents`, which only tracks
the operating line (draw/repay in `finance.ts:273-380`). The underwriting
ratios (`debtToAsset`, working capital, DSCR) and `outstandingDebtCents` are
computed from that counter, so term-loan leverage is invisible to them even
though it is listed separately in `termLoans`.

**Fix:** derive total debt for the screens from the ledger
(`operating_loan + term_loan + accrued_interest` balances) or from
`finance.debtCents + sum(termLoans.balanceCents)`, and label
`outstandingDebtCents` accordingly.

**Regression scenarios:**
- Positive: after a term loan disburses, `debtToAsset` in the credit status
  reflects it and the commercial denial screen changes consistently.
- Negative: the operating-line available amount is unchanged, and a farm with
  no term loans sees identical numbers.

