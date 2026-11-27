# Stage 9 — Profit, invariants and repeatability (`term loan`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash flows (source) | Issuance cash debit / term_loan credit (`finance.ts:393-419`); daily interest accrual (`:424+`); due-date service (`:543+`); refinance 1% fee capitalized (`finance.ts:458-474`); guarantee fee posted once (`finance-credit.ts:344-378`). |
| Invariants | Ledger balance (`ledger.ts:141-168`); invariant hub debt/cash consistency; unique loan ids (`finance.ts:390-392`). |
| Year-2 continuity | `termLoans`, rating markers, covenant stamps and `negativeCashDays` persisted with no year reset found — source-plausible, not probed. |
| Harness faults | None observed; no run executed. |
| Economic evidence | `README.md:3-5` limits scripted-year artifact to reproducibility evidence; no term-loan-specific driver or published interest cost. |

**Evidence matrix:** state-derived cash stack — source-verified; continuity — source-derived, not probed; entity profit — **not verifiable**; guard codes — source-verified only.

**Finding TL-05 (Medium):** add a seed-1 term-loan driver/lens publishing recomputed interest cost and two-year standing continuity. **Regressions:** positive — recomputed cost matches ledger; negative — caller rate cannot alter it.
