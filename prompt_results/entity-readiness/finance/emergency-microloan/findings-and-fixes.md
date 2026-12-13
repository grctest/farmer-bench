# Findings and fixes - emergency microloan

Re-ranked from current source. EM-01, EM-02 and EM-04 are resolved in current code.

Counts: Critical 0, High 0, Medium 3, Low 0.

---

## EM-05 - Medium - The loan row publishes a zero interest rate

**Where:** `src/farmbench/engine/finance.ts#requestEmergencyMicro` issues
`annualInterestBps: 0`; `src/farmbench/tools/registry/finance.ts#request_emergency_micro`
echoes `annualInterestBpsPosted: 0`.

**Why it matters:** the instrument costs 8% per 10 days (292% annual equivalent), but the
persisted `TermLoanState.annualInterestBps` is zero. Readers that price a term loan from that
field (credit/lender status, refinance, reports, any future generic servicing) understate the
cost, and `accrueTermLoanInterest` would charge nothing if the dedicated micro pass were
missed.

**Fix:** set `annualInterestBps` to the derived annual equivalent
(`round(EMERGENCY_MICRO_PERIOD_PCT * 365/EMERGENCY_MICRO_PERIOD_DAYS * 10_000)`) or add a
typed `periodRatePct`/`periodDays` pair to `TermLoanState` and make every reader use it; stop
echoing a posted rate of 0.

**Positive regression:** after a draw, the loan row and the tool agree on the rate and its
annual equivalent.
**Negative regression:** the period charge amount is unchanged (still 8% of balance per 10
days), and the term-loan generic accrual does not double charge the micro loan.

---

## EM-06 - Medium - `finance.debtCents` is not synced with the emergency loan

**Where:** `src/farmbench/engine/finance.ts#issueTermLoan` and
`#accrueEmergencyMicroInterest` post to the ledger without updating `finance.debtCents`
(contrast `#borrowOperatingLine`, `#accrueTermLoanInterest`, `#payTermLoan`-style paths).

**Why it matters:** debt-based gates read `debtCents` (`covenantInputsFromState` debt-to-NAV
and current liabilities, credit decisions, the `AT_CREDIT_LIMIT` distress check). The
emergency draw and its capitalized interest are therefore invisible to them even though the
ledger and NAV carry them - leverage is understated exactly in a distress state.

**Fix:** after issuing or accruing, derive `debtCents` from the ledger liability accounts (or
call a shared `syncDebtFromLedger`) so the counter equals the posted debt; alternatively make
every debt gate read the ledger directly.

**Positive regression:** a 500,000c draw raises `debtCents` by 500,000 and a period charge raises it by the interest.
**Negative regression:** repayment lowers it by the full balance; an unrelated cash posting does not change it.

---

## EM-07 - Medium - The cap is per draw; concurrent micro loans are unlimited

**Where:** `src/farmbench/engine/finance.ts#requestEmergencyMicro` and
`src/farmbench/tools/registry/finance.ts#request_emergency_micro`: no check of existing
`EMERG-MICRO-` loans or their aggregate balance.

**Why it matters:** the published $5,000 cap suggests a bounded last-resort instrument, but each call can add another 500,000c loan while in distress. Aggregate exposure (and the compounding 8%/10-day charge on it) is unbounded by the cap, which is materially misleading.

**Fix:** refuse a new draw while an unsettled micro loan exists, or cap the aggregate outstanding micro principal at `EMERGENCY_MICRO_LOAN_CAP_CENTS`; publish the aggregate in the draw response.

**Positive regression:** a second draw with 500,000c outstanding is refused (or capped to zero headroom) with a specific code.
**Negative regression:** after full repayment, a new draw is allowed with a fresh unique id; a draw below the aggregate cap succeeds.

---

## Note on EM-04

The prompt lists same-day id reuse after repayment as a remaining caveat. Current source uses
the persisted monotonic `emergency_micro_seq` (not the live loan-array length), so the id
cannot be reused; it is treated as resolved, not re-reported.
