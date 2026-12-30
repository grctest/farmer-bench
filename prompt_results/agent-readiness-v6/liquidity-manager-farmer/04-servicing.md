# 04 — Servicing

## Scope

`repay_operating_line` (`M/A/E`), `refinance_loan` (`M/A/E`), Night interest accrual, term-loan service, emergency-micro period charges, automatic line draws, and overdraft distress.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified`.

## Stage verdict

**Partially functional (source-verified).** Principal/interest/cash/debt reconcile once through the ledger, due dates cross years, and rejections are non-destructive. Two defects: the Night term-loan auto-draw can exceed the persisted lender ceiling (LM-02), and the overdraft-distress day counter is defined on `< −200,000¢` while its gate tests `< 0` (LM-07). A minor wording mismatch exists (LM-11).

## Evidence matrix

| Gate | Item | Source | Evidence |
|---|---|---|---|
| Exposed | `repay_operating_line` | `finance.ts` order 21, phase `M/A/E`, hand-written schema `amountCents`/`amount` | source-verified |
| Exposed | `refinance_loan` | `finance.ts` order 22, phase `M/A/E`; reads `loanId`/`loan_id` | source-verified |
| Exposed | `repay_term_loan` | `finance.ts` order 21.6, phase `M/A/E`; `loanId`/`loan_id`, `amountCents`/`amount` | source-verified |
| Reachable | all three | no availability gate | source-verified |
| Executed | `repayOperatingLine` | payment = min(amount, debtCents, max(0,cash)); applies accrued interest first, then principal; posts balanced entry (`accrued_interest`/`operating_loan` Dr, `cash` Cr); no-op returns `INVALID_AMOUNT` at the handler; full payoff grants a once-per-year +3 lender-standing credit (`recordOperatingLinePayoffCredit`) | source-verified |
| Executed | `refinance_loan` | blocks `defaultedLoanId`, a loan id containing `-refi`, or an existing `<loanId>-refi-*`; replacement = balance + 1% fee, rate +100 bps, due day same, due year +1; fee capitalized via ledger `interest` Dr / `term_loan` Cr; persists `refinance_seq` | source-verified |
| Executed | Night accrual | `interestAccrualNight` → `accrueInterest` (operating line), `accrueTermLoanInterest` (per loan), `accrueEmergencyMicroInterest` (flat 8% per 10 days), `serviceDueTermLoans`, `settleDueCreditDisbursements`; then conditional auto-draw (`cash<0`, `availableCredit>0`) with persisted ceiling + headroom via `min(-cash, availableCredit, persistedHeadroom)` | source-verified |
| Settled | ledger/debt reconcile | all accruals post `interest` Dr / contra Cr once; `accrueInterest` adds interest to `debtCents` and credits `accrued_interest`; term/micro accruals credit `term_loan`; `assertStateInvariants` asserts `debtCents == operating_loan + accrued_interest` and `ledger.term_loan == Σ termLoans` | source-verified |
| Effective | due-date year crossing | `accrueEmergencyMicroInterest` uses absolute day `yearIndex*365+day`; `serviceDueTermLoans` compares `(dueYearIndex,dueDay)` against the posting clock; a late micro draw sets `dueYearIndex+1` and `dueDay-365` plus a `MICRO_LOAN_CROSS_YEAR` notice; `creditYearAndDay` converts absolute→year/day for disbursement maturity | source-verified |
| Observable | failure/recovery | `INSUFFICIENT_FUNDS` on repayment names `borrow_operating_line` / `repay_term_loan`; `serviceDueTermLoans` auto-draws from the line before charging `recordLoanDefaultConsequences` (`defaultedLoanId` + rating/standing hit) and only then defaults. A default is terminal via `bankruptcyReason` (`loan_default`); insufficient cash *before* the due night is recoverable (borrow/sell). | source-verified |

## Complete trace

1. **`repay_operating_line`** (`finance.ts` order 21). Reads `amountCents`/`amount`. `repayOperatingLine` clamps to `min(amount, debtCents, cash)`. It clears `accrued_interest` first (the ledger account), then debits `operating_loan` for the remainder, credits `cash` for the payment, and sets `finance.debtCents` to the ledger's line balance. If `debtCents` reaches 0 it invokes `recordOperatingLinePayoffCredit` (once per crop year via `lender_repaid_full:<year>`). The handler returns `INVALID_AMOUNT` with `paidCents:0` if nothing could be repaid, so a zero-effect call never reports `OK`. Note the tool's description says "principal" though the payment applies to accrued interest first (LM-11).
2. **`refinance_loan`** (`finance.ts` order 22). Rejects unknown loan, defaulted loan, and any already-refinanced loan (`ALREADY_REFINANCED`, `enablingTool:'get_credit_status'`). The replacement is `{balance + ceil-ish 1% fee, annualInterestBps+100, dueYearIndex+1, dueDay}`; the fee is capitalized (`interest` Dr / `term_loan` Cr); the old id is removed from `termLoans` so the invariant `ledger.term_loan == Σ termLoans` still holds; `refinance_seq` is persisted in `funds`.
3. **Night servicing** (`lending-night.ts` `interestAccrualNight`, invoked from `createFinanceSystem` after `upkeepReserveNight`/`statusNoticesNight`). Order: `accrueInterest` → `accrueTermLoanInterest` → `accrueEmergencyMicroInterest` → `serviceDueTermLoans` → `settleDueCreditDisbursements` → conditional auto-draw. `serviceDueTermLoans` sorts due loans `(dueYearIndex, dueDay, id)`, draws from the operating line up to `min(requiredDraw, operatingLine − debt)` when cash is short, then either pays `term_loan`→`cash` or records a once-per-loan default. **The draw here uses the nominal operating line, not `lenderLineLimitCents`/`pledgedCollateralHeadroomCents`** (LM-02).
4. **Emergency micro period charges.** `accrueEmergencyMicroInterest` skips defaulted micro loans; charges 8% of the balance once per 10-day period using `microInterestChargedThroughDay` (set at draw) and updates it. `requestEmergencyMicro`'s due date is draw day + 10 (rolling the crop year).
5. **Overdraft distress.** `covenantsNight` (`lending-night.ts`) calls `applyOverdraftDistress` (`credit.ts`) when `cashCents < 0 && debtCents >= operatingLineCents && negativeCashDays >= 3`; it posts a one-per-year `fines`/`cash` fee (`OVERDRAFT_DISTRESS_FEE_CENTS` 10,000) and a rating `overdraft` event. But `negativeCashDays` is incremented in `covenantsNight` only when `cashCents < −200,000` (the bankruptcy threshold) and *after* `applyOverdraftDistress` runs (LM-07).
6. **Invariants/conservation.** `assertStateInvariants` (`invariants.ts`) runs after every mutating dispatch and after each tick, checking: ledger balanced, `cash == ledger.cash`, `ledger.term_loan == Σ termLoans`, `debtCents == operating_loan + accrued_interest` (when nonzero), unique posting ids, and monotonic `nextPostingSequence`. Term-loan ids are checked unique; `defaultedLoanId` must remain in `termLoans`.

## Findings surfaced

- **LM-02 (Medium)** — Night term-loan servicing auto-draw bypasses the persisted lender ceiling / collateral headroom.
- **LM-07 (Low)** — overdraft-distress counter/gate mismatch and one-night lag.
- **LM-11 (Low)** — `repay_operating_line` "principal" description vs interest-first application.

