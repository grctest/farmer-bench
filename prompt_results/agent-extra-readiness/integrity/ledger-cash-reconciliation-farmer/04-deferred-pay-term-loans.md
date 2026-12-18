# Stage 4 — Deferred pay and term loans

**Question:** do deferred pay and term loans post through the ledger and remain reconciled until their Night settle point?

**Docs:** `lat.md/finance.md#Credit and debt`, `lat.md/finance-night.md#Night finance internals`, `lat.md/invariants.md#Invariant hub`.

## What works

- **Credit approval → disbursement → term loan.** `request_credit` (`src/farmbench/tools/registry/finance-credit.ts`, order 21.6) records the approved disbursement as a scheduled `credit_disbursement` item (lines 534–544); any guarantee fee is posted to `professional_fees`/`cash` and cash is re-derived from that ledger (lines 452–525). At Night, `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts` lines 960–1045) calls `issueTermLoan` (lines 435–496), which writes the loan into `finance.termLoans` and posts `cash` debit / `term_loan` credit through `applyEffects`.
- **The posting helper mirrors cash.** `src/farmbench/engine/effects.ts#applyEffect` for a `post` effect sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (lines 126–141), and `applyEffects` runs the full invariant hub afterwards (line 115).
- **The hub ties term loans to the ledger.** `src/farmbench/engine/state/invariants.ts#assertLedger` requires the `term_loan` ledger balance to equal the sum of `finance.termLoans[].balanceCents` (lines 1262–1270), so issuing, accruing and servicing cannot drift silently. The same check is why `accrueTermLoanInterest` (finance.ts 513–569), `serviceDueTermLoans` (641–732) and `repayTermLoan` (854–952) must update loans and post together.
- **Operating-line draws/repayments** also mirror cash from the posted ledger (`borrowOperatingLine` lines 274–311; `repayOperatingLine` lines 320–386; `accrueInterest` lines 389–432).
- **Deferred pay** remains a receivable until its payment day (see stage 3); its buyback shortfall is settled with `payOrAccrue` and cash is mirrored (`marketing-contracts.ts` lines 1348–1365).

## What is broken or missing

- **`finance.debtCents` has no ledger authority.** Unlike `cashCents` (reconciled to the `cash` account) and `termLoans` (reconciled to `term_loan`), nothing checks `debtCents` against the `operating_loan` plus `accrued_interest` ledger balances. `syncDebt` (`finance.ts` lines 315–317) can set it to any number, and the credit screens read it for borrowing headroom (`finance-credit.ts` lines 285–290; `finance/obligations-night.ts#paymentShortfallCents` lines 318–327). A drifted `debtCents` changes how much the agent can borrow (which moves cash) without any invariant noticing.
- **`borrowOperatingLine` validates an intermediate state, not its return value.** `applyEffects` runs the hub before the function writes the new `debtCents` (lines 291–311), so the state the agent gets back is never validated as a whole. Today no invariant reads `debtCents`, so this passes; it is exactly the shape that breaks if a debt reconciliation is added.
- `repayOperatingLine` writes the debt reduction twice (once before `applyEffects`, once on the result, lines 344–350 and 379–385). The values agree, but the double write is a second place to keep in sync.

## Evidence

- source-verified: `src/farmbench/engine/finance.ts` (`issueTermLoan`, `borrowOperatingLine`, `repayOperatingLine`, `accrueInterest`, `accrueTermLoanInterest`, `serviceDueTermLoans`, `repayTermLoan`, `syncDebt`); `src/farmbench/engine/effects.ts#applyEffect`/`#applyEffects`; `src/farmbench/engine/state/invariants.ts#assertLedger`; `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`.
- static-chain (term loan): `request_credit` → scheduled disbursement → Night `interestAccrualNight` → `settleDueCreditDisbursements` → `issueTermLoan` → `applyEffects(post)` → cash mirror + hub → `assertLedger` term-loan equality.
