# Stage 9 — Profit, invariants and repeatability (`operating line`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash flows (source) | Draw debits cash / credits operating loan (`finance.ts:249-268`); interest accrues nightly from prime+rating (`finance/lending-night.ts:78-85`); emergency micro capped at 500,000¢ with 8% per 10-day period (`credit.ts:78,116,317-337`); repay reduces principal (`finance.ts:278+`). |
| Invariants | Ledger balance guard on every posting (`ledger.ts:141-168`); invariant hub checks `finance.cashCents` against ledger cash and debt against term loans (`invariants.ts`). |
| Year-2 persistence | Rating markers, scheduled items, covenant stamps, `negativeCashDays`/`insolventDays` are persisted fields with no year reset found — source-plausible, not probed. |
| Harness faults | None observed; no run executed. |
| Economic evidence | `README.md:3-5` limits scripted-year artifact to reproducibility evidence; no operating-line-specific driver or published margin. |

**Evidence matrix:** state-derived cash stack — source-verified; continuity — source-derived, not probed; entity profit — **not verifiable**; guard codes — source-verified only.

**Finding OL-05 (Medium):** add a seed-1 operating-line driver/lens publishing recomputed net interest cost and standing continuity across two years. **Regressions:** positive — recomputed cost matches ledger postings and standing persists; negative — caller-supplied rate cannot change it.
