# Stage 5 — Solvency and NAV

**Stage verdict: partially functional.**

Cash, term-loan balance and interest reconcile through the ledger, NAV carries the term loan as debt, and a closed loan id cannot be reused. The loan row's `annualInterestBps` stays 0, hiding the effective cost from status/NAV readers.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `get_lender_status` (`registry/finance.ts:1261`), `get_insolvency_status`, `computeNav` (`scoring.ts:777`). |
| Reachable | Always. |
| Executed | `issueTermLoan` (`finance.ts:413-474`), `accrueEmergencyMicroInterest` (`:530-593`), `serviceDueTermLoans` (`:596-667`). |
| Effective | Ledger `term_loan` liability matches `finance.termLoans` (invariant hub, `state/invariants.ts`); NAV prices term loans as liabilities. |
| Observable | Term loan rows include `annualInterestBps` (`registry/finance.ts:1465-1471`); the micro loan is issued with `annualInterestBps: 0` (`finance.ts:711`). The draw response separately publishes `annualEquivalentPct/Bps` (`registry/finance.ts:534-541`). |
| Settled | Balanced postings for issuance, interest and repayment. |
| Repeatable | Sequence prevents id reuse across seasons (`finance.ts:692-706`). |

## Assessment

The solvency mechanics are sound, but the persisted term-loan row understates the instrument's cost as 0 bps (EM-04). NAV still includes the true growing balance, so NAV itself is not understated, only the disclosed rate.
