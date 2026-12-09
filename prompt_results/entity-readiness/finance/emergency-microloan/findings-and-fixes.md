# Findings and fixes — emergency microloan

Counts: **1 Critical, 1 High, 3 Medium, 1 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## EM-01 — Distress gate is inverted (Critical, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:508-519`; `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` (`credit.ts:142-160`).

**What:** the predicate returns a reason when the farm is distressed and `null` when healthy. The handler rejects when `distressReason !== null`, so distressed farms get `NOT_ELIGIBLE` and solvent farms draw.

Re-verified: `tools/registry/finance.ts:508-519`, `engine/credit.ts:142-160` (source-verified) - polarity unchanged: the predicate still returns `NEGATIVE_CASH`/`LOAN_DEFAULT`/`MANDATORY_PAYMENT_FAILURE`/`INSOLVENT`/`AT_CREDIT_LIMIT` when distressed and `null` when healthy, and the guard still rejects on non-null.

**Why it matters:** the emergency instrument is unusable in the only state it exists for, while solvent farms can borrow at punitive rates. Core-loop blocker.

**Exact fix:** change the guard to `if (distressReason === null) return { code: 'NOT_ELIGIBLE', data: { reason: 'NO_DISTRESS', enablingTool: 'get_insolvency_status' } }`, and include the distress reason in the success data. Keep `emergencyMicroDistressReason` as the single authority.

**Regression scenarios:**
- Positive: opening state forced to `cashCents < 0` → draw `OK`, loan posted, `reason` reported.
- Negative: solvent farm (no distress signals) → `NOT_ELIGIBLE`, no ledger or term-loan change.

---

## EM-02 — Interest compounds on capitalized balance instead of a flat period charge (High, source-verified)

**Where:** `src/farmbench/engine/finance.ts:556-560`; `src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents` (`credit.ts:361-371`).

**What:** the helper computes `principal * pct * periods`, but the Night pass passes `loan.balanceCents`, which already includes prior capitalized interest. Each 10-day period therefore charges 8% on an increasing balance.

Re-verified: `engine/finance.ts:556`, `engine/credit.ts:361-371` (source-verified) - `accrueEmergencyMicroInterest` still calls `emergencyMicroLoanInterestCents(loan.balanceCents, 1)` and then capitalizes the charge into `balanceCents` (`finance.ts:557-561`).

**Why it matters:** the published "flat 8% period charge" becomes compound interest at ≈292% APR; the loan balloons faster than the documented terms and economically traps the borrower.

**Exact fix:** persist the original principal on the loan (e.g. `microPrincipalCents`) and accrue `emergencyMicroLoanInterestCents(loan.microPrincipalCents ?? loan.balanceCents, 1)`; keep the charge in a separate `microInterestAccruedCents` field so the balance is principal + accrued.

**Regression scenarios:**
- Positive: draw 100,000c, run 30 days → exactly three charges of 8,000c each (24,000c total) based on principal.
- Negative: run 29 days → only two charges; run 31 days → three, never four in one period.

---

## EM-03 — No agent-facing repayment action for the microloan (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:437` (`repay_operating_line` only); `lending-night.ts:102` auto-servicing.

**What:** the borrower cannot repay or partially repay the emergency loan; it is settled automatically at the due day by Night. `get_lender_status` lists the loan but names no enabling repayment tool.

Re-verified: `tools/registry/finance.ts:437`, `engine/finance/lending-night.ts:102` (source-verified) - `repay_operating_line` is still the only repayment tool; a grep for `repay_term_loan|repayTermLoan|payoff_loan|pay_off_loan` over `src/farmbench` returns nothing. `refinance_loan` (`registry/finance.ts:566-596`) can roll a term loan into a new one but never clears principal, and it explicitly refuses a defaulted loan (`:580-586`).

**Why it matters:** the agent persona "repays once and tracks standing" cannot be executed; the agent can only hold cash and hope Night services it. Material agent friction.

**Exact fix:** add a `repay_term_loan` tool (loanId, amountCents, aliases) that posts `term_loan` debit / `cash` credit and removes or reduces the loan, and include `enablingTool:'repay_term_loan'` in `get_lender_status` term-loan rows.

**Regression scenarios:**
- Positive: draw, then `repay_term_loan` with full balance → loan removed, cash and debt reduced once.
- Negative: repay twice → second call returns `NO_OUTSTANDING_LOAN`, no second posting.

---

## EM-04 — Persisted loan row reports 0 bps while the response reports ~292% APR (Medium, source-verified)

**Where:** `src/farmbench/engine/finance.ts:711` (`annualInterestBps: 0`); `src/farmbench/tools/registry/finance.ts:542-545`; `registry/finance.ts:1465-1471`.

**What:** the loan is stored with a zero annual rate to avoid double-charging through `accrueTermLoanInterest`, but the status readout shows 0 bps. The draw response separately derives `annualEquivalentBps` from the period rate.

Re-verified: `engine/finance.ts:711`, `tools/registry/finance.ts:1465-1471` (source-verified) - `annualInterestBps: 0` is still persisted and `get_lender_status` still echoes it unchanged. Note the draw response's own annual-equivalent field is itself wrong by 100x - see NEW-01.

**Why it matters:** an agent reading `get_lender_status` sees a free loan. The cost is only visible in the immediate draw response.

**Exact fix:** add a display-only `effectiveAnnualRateBps` (or `periodRatePct`/`periodDays`) to `TermLoanState` and surface it in `get_lender_status`, while keeping `annualInterestBps: 0` as the accrual guard.

**Regression scenarios:**
- Positive: `get_lender_status` after a draw shows `effectiveAnnualRateBps` equal to the draw response's `annualEquivalentBps`.
- Negative: `accrueTermLoanInterest` still charges nothing on the micro loan (only the period pass does).

---

## EM-05 (Medium -> High) — Default consequences can repeat for the same loan

**Where:** `src/farmbench/engine/finance.ts:607-635`; `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` (`credit.ts:540-550`).

**What:** on a missed due date, the loan stays in `finance.termLoans` and `defaultedLoanId` is set. `serviceDueTermLoans` does not skip a loan already marked defaulted, so a later Night re-enters the same branch and calls `recordLoanDefaultConsequences` again; the reputation hit is not keyed by loan id.

**Why it matters:** repeated standing/rating penalties for one default, and the loan is never resolved.

Re-verified: `engine/finance.ts:630-636`, `engine/credit.ts:540-550`, `engine/reputation.ts:266-278`, `engine/state/invariants.ts:1187-1194` (source-verified). Two additional consequences of the missing skip, both current in source:
1. The default branch `return`s from the whole function, not just the loop iteration, so once a loan defaults every other due term loan (including later micro draws) is skipped on every subsequent Night.
2. If cash or operating-line headroom recovers, the same loan reaches the repayment branch (`finance.ts:637-664`) and is removed from `termLoans` while `finance.defaultedLoanId` still names it; `assertFinance` then throws `TypeError('defaulted loan must remain in finance state')` (`invariants.ts:1187-1194`) - a harness crash on the next Night tick. The reputation hit repeats each Night (`-25` or `-30`, `reputation.ts:271-277`) while the rating saturates at `D` (`credit.ts:478-501`).

**Exact fix:** in `serviceDueTermLoans`, skip or quarantine a loan whose id equals `finance.defaultedLoanId` (or a persisted `defaultSettled:<loanId>` marker), and key the reputation event once.

Improved fix: skip the loan *inside* the loop (`continue`) rather than returning, keeping it in `termLoans` because the invariant requires it. Clear `defaultedLoanId` only through an explicit cure/repayment path that removes the loan atomically, and gate `recordLoanDefaultConsequences` on a persisted `default_settled:<loanId>` marker. Regression note: the original "quarantine" wording must not remove the loan from `termLoans` without clearing `defaultedLoanId`.

**Regression scenarios:**
- Positive: first missed due date → one rating event and one reputation hit; a second due loan in the same Night is still serviced.
- Negative: run two more Nights with the same defaulted loan → no additional reputation hit or rating drop.
- Negative: after the default, restore cash/headroom above the balance → the defaulted loan is not auto-repaid and no invariant `TypeError` is thrown.

---

## EM-06 — Published rate is economically extreme and provisional (Low, source-verified)

**Where:** `src/farmbench/engine/credit.ts:132` (`EMERGENCY_MICRO_PERIOD_PCT = 0.08`), `:135` (10-day period).

**What:** 8% per 10 days is ≈292% APR. The prompt notes the rate is provisional; it is reported here rather than changed.

**Why it matters:** the instrument is economically punitive even when it works; it can drive a distressed farm into deeper insolvency.

Re-verified: `engine/credit.ts:132-135` (source-verified) - `EMERGENCY_MICRO_PERIOD_PCT = 0.08` and `EMERGENCY_MICRO_PERIOD_DAYS = 10` are unchanged.

**Exact fix:** none required by this audit; when calibrating, lower the period rate and publish the annual equivalent on the tool.

Improved fix: the published annual equivalent must be corrected first (NEW-01), otherwise the calibration scenario below would enshrine the 100x error. Assert the APR in basis points (`29_200` bps for 292%) rather than `periodPct * 36.5`, and keep `periodRatePct`/`periodDays` as the authoritative disclosure.

**Regression scenarios:**
- Positive: annual equivalent in the draw response equals the true APR of the period rate, i.e. 292% = 29,200 bps for 8% per 10 days.
- Negative: a caller-supplied rate argument is ignored and reported in `ignoredArgs`.

---

## New findings (enhancement pass)

## NEW-01 — Annual-equivalent disclosure is 100x too low (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:534-541`; `src/farmbench/engine/credit.ts#creditRatePct` (`credit.ts:239-241`).

**What:** the draw response computes `annualEquivalentPct = 0.08 * (365/10) = 2.92` and `annualEquivalentBps = round(2.92 * 100) = 292`. The true annual equivalent of 8% per 10 days is 292% = 29,200 bps; 292 bps is 2.92%. `creditRatePct('emergency_micro')` returns the same 2.92 into a function whose other products return percent units (e.g. prime 7.5 + spread), so any consumer reads the micro rate as ~2.9% APR.

**Why it matters:** an agent deciding whether to draw reads a cost 100x lower than the real one. The 8% period charge itself is posted correctly, so this is a disclosure defect, not a money bug - but it is exactly the field an agent would use to compare the instrument with the operating line.

**Exact fix:** compute the fraction-based annual rate once and convert explicitly: `const annualFraction = EMERGENCY_MICRO_PERIOD_PCT * (365 / EMERGENCY_MICRO_PERIOD_DAYS); annualEquivalentPct: annualFraction * 100` (292) and `annualEquivalentBps: Math.round(annualFraction * 10_000)` (29,200); make `creditRatePct('emergency_micro')` return `annualFraction * 100` (292) or document it as a fraction and rename. Keep `periodRatePct`/`periodDays` unchanged.

**Regression scenarios:**
- Positive: draw $5,000 → `annualEquivalentBps === 29_200`, `annualEquivalentPct === 292`, `periodRatePct === 0.08`.
- Negative: `interestChargedPerPeriodCents` stays `round(drawn * 0.08)` and the Night charge is unchanged - the fix touches disclosure only.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| EM-01 | Confirmed - still Critical; inverted distress gate reproduced at `registry/finance.ts:508-519` |
| EM-02 | Confirmed - still High; compounding on capitalized balance reproduced at `finance.ts:556` |
| EM-03 | Confirmed - still Medium; no term-loan repayment tool exists |
| EM-04 | Confirmed - still Medium; `annualInterestBps: 0` persisted at `finance.ts:711` |
| EM-05 | Corrected - Medium -> High; scope extended (early return starves other loans; invariant crash on recovery; fix wording corrected) |
| EM-06 | Confirmed - still Low; regression scenario corrected to assert the true APR |
| NEW-01 | New - Medium; annual-equivalent disclosure 100x too low |

Counts: 5 confirmed, 1 corrected, 0 invalidated, 1 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-EM-01` - Distress gate un-inverted for emergency micro-credit. Source: `tools/registry/finance.ts; engine/credit.ts`. Test: `tests/unit/tools/enh-finance-integrity.test.ts`.
- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
