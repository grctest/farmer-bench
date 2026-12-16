# Stage 9 — Profit, invariants and repeatability (term loan)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Ledger parity | `src/farmbench/engine/state/invariants.ts` checks `term_loan` ledger balance equals the sum of `TermLoanState.balanceCents` | Pass |
| Cash parity | Ledger cash equals `finance.cashCents` | Pass |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` adds non-mortgage term debt separately from line debt | Pass |
| Second year | Term loans persist with due dates and markers; refinance extends one year; default markers persist | Structurally supported |
| Economics | No fixed-seed 365-day evidence; interest is 8% prime + spread + standing, plus per-product terms | **Not verifiable** |

Trace: `assertFinance`/`assertLedger` in `invariants.ts`; `bankruptcyReason` terminal gate; `postLedgerEntry` balanced postings.

Findings: TERM-A/TERM-B/TERM-C carried from earlier stages. No entity-specific profitability claim is made; a source-only audit cannot establish that a 365-day term-loan run reaches terminal state without harness faults.
