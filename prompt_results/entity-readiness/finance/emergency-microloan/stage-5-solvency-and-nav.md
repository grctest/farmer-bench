# Stage 5 — Solvency and NAV (emergency microloan)

Verdict: **Fully functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Ledger parity | Micro loans are `TermLoanState`s; `assertLedger` requires the `term_loan` account to equal the sum of loan balances | Pass |
| NAV | `computeNav` counts non-mortgage term debt (`termLoanDebt`) as a liability once | Pass |
| Observation | `emergencyMicroCreditObservation` publishes cap, rate, period, annual equivalent, distress reason, and per-loan principal/balance/accrued charge/next charge day/defaulted | Pass |
| Second season | Ids never reuse a repaid loan's id; the sequence persists | Pass |
| Compounding bound | Charges compound (EM-D), so the effective cost exceeds the advertised flat period rate. | Partial |
| Economics | No fixed-seed 365-day evidence; the ~292%/year rate is provisional. | **Not verifiable** |

Trace: `src/farmbench/engine/state/invariants.ts#assertLedger`; `src/farmbench/engine/scoring.ts#computeNav`; `emergencyMicroCreditObservation`.

No profitability claim is made.
