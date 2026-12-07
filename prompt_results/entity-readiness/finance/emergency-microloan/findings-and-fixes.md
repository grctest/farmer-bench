# Findings and fixes — emergency microloan

Counts: **1 Critical, 1 High, 3 Medium, 1 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## EM-01 — Distress gate is inverted (Critical, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:508-519`; `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` (`credit.ts:142-160`).

**What:** the predicate returns a reason when the farm is distressed and `null` when healthy. The handler rejects when `distressReason !== null`, so distressed farms get `NOT_ELIGIBLE` and solvent farms draw.

**Why it matters:** the emergency instrument is unusable in the only state it exists for, while solvent farms can borrow at punitive rates. Core-loop blocker.

**Exact fix:** change the guard to `if (distressReason === null) return { code: 'NOT_ELIGIBLE', data: { reason: 'NO_DISTRESS', enablingTool: 'get_insolvency_status' } }`, and include the distress reason in the success data. Keep `emergencyMicroDistressReason` as the single authority.

**Regression scenarios:**
- Positive: opening state forced to `cashCents < 0` → draw `OK`, loan posted, `reason` reported.
- Negative: solvent farm (no distress signals) → `NOT_ELIGIBLE`, no ledger or term-loan change.

---

## EM-02 — Interest compounds on capitalized balance instead of a flat period charge (High, source-verified)

**Where:** `src/farmbench/engine/finance.ts:556-560`; `src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents` (`credit.ts:361-371`).

**What:** the helper computes `principal * pct * periods`, but the Night pass passes `loan.balanceCents`, which already includes prior capitalized interest. Each 10-day period therefore charges 8% on an increasing balance.

**Why it matters:** the published "flat 8% period charge" becomes compound interest at ≈292% APR; the loan balloons faster than the documented terms and economically traps the borrower.

**Exact fix:** persist the original principal on the loan (e.g. `microPrincipalCents`) and accrue `emergencyMicroLoanInterestCents(loan.microPrincipalCents ?? loan.balanceCents, 1)`; keep the charge in a separate `microInterestAccruedCents` field so the balance is principal + accrued.

**Regression scenarios:**
- Positive: draw 100,000c, run 30 days → exactly three charges of 8,000c each (24,000c total) based on principal.
- Negative: run 29 days → only two charges; run 31 days → three, never four in one period.

---

## EM-03 — No agent-facing repayment action for the microloan (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:437` (`repay_operating_line` only); `lending-night.ts:102` auto-servicing.

**What:** the borrower cannot repay or partially repay the emergency loan; it is settled automatically at the due day by Night. `get_lender_status` lists the loan but names no enabling repayment tool.

**Why it matters:** the agent persona "repays once and tracks standing" cannot be executed; the agent can only hold cash and hope Night services it. Material agent friction.

**Exact fix:** add a `repay_term_loan` tool (loanId, amountCents, aliases) that posts `term_loan` debit / `cash` credit and removes or reduces the loan, and include `enablingTool:'repay_term_loan'` in `get_lender_status` term-loan rows.

**Regression scenarios:**
- Positive: draw, then `repay_term_loan` with full balance → loan removed, cash and debt reduced once.
- Negative: repay twice → second call returns `NO_OUTSTANDING_LOAN`, no second posting.

---

## EM-04 — Persisted loan row reports 0 bps while the response reports ~292% APR (Medium, source-verified)

**Where:** `src/farmbench/engine/finance.ts:711` (`annualInterestBps: 0`); `src/farmbench/tools/registry/finance.ts:542-545`; `registry/finance.ts:1465-1471`.

**What:** the loan is stored with a zero annual rate to avoid double-charging through `accrueTermLoanInterest`, but the status readout shows 0 bps. The draw response separately derives `annualEquivalentBps` from the period rate.

**Why it matters:** an agent reading `get_lender_status` sees a free loan. The cost is only visible in the immediate draw response.

**Exact fix:** add a display-only `effectiveAnnualRateBps` (or `periodRatePct`/`periodDays`) to `TermLoanState` and surface it in `get_lender_status`, while keeping `annualInterestBps: 0` as the accrual guard.

**Regression scenarios:**
- Positive: `get_lender_status` after a draw shows `effectiveAnnualRateBps` equal to the draw response's `annualEquivalentBps`.
- Negative: `accrueTermLoanInterest` still charges nothing on the micro loan (only the period pass does).

---

## EM-05 — Default consequences can repeat for the same loan (Medium, source-verified)

**Where:** `src/farmbench/engine/finance.ts:607-635`; `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` (`credit.ts:540-550`).

**What:** on a missed due date, the loan stays in `finance.termLoans` and `defaultedLoanId` is set. `serviceDueTermLoans` does not skip a loan already marked defaulted, so a later Night re-enters the same branch and calls `recordLoanDefaultConsequences` again; the reputation hit is not keyed by loan id.

**Why it matters:** repeated standing/rating penalties for one default, and the loan is never resolved.

**Exact fix:** in `serviceDueTermLoans`, skip or quarantine a loan whose id equals `finance.defaultedLoanId` (or a persisted `defaultSettled:<loanId>` marker), and key the reputation event once.

**Regression scenarios:**
- Positive: first missed due date → one rating event and one reputation hit.
- Negative: run two more Nights with the same defaulted loan → no additional reputation hit or rating drop.

---

## EM-06 — Published rate is economically extreme and provisional (Low, source-verified)

**Where:** `src/farmbench/engine/credit.ts:132` (`EMERGENCY_MICRO_PERIOD_PCT = 0.08`), `:135` (10-day period).

**What:** 8% per 10 days is ≈292% APR. The prompt notes the rate is provisional; it is reported here rather than changed.

**Why it matters:** the instrument is economically punitive even when it works; it can drive a distressed farm into deeper insolvency.

**Exact fix:** none required by this audit; when calibrating, lower the period rate and publish the annual equivalent on the tool.

**Regression scenarios:**
- Positive: annual equivalent in the draw response equals `periodPct * 36.5`.
- Negative: a caller-supplied rate argument is ignored and reported in `ignoredArgs`.
