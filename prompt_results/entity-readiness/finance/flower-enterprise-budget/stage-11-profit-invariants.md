# Stage 11 — Profit, invariants and repeatability (flower enterprise)

Verdict: **Partially functional** technically; **Not verifiable** economically. Evidence class: **source-verified**; runtime **not re-probed**.

| Gate | Evidence | Result |
|---|---|---|
| Four graded cuts per crop | Repeat-cut lifecycle with persisted cut counters; zoned path mints one lot per cut | Pass |
| Revenue/cost reconciliation | Budget sums ledger postings for revenue and cost lines, but across years (FBE-B) | Partial |
| Year boundary | Demand settlements keyed by year; cooler pool and sale postings not year-scoped | Partial |
| Second season | New cut cycle and settlements; the budget view mixes seasons | Partial |
| Economics | Calibration is estimate/low confidence; no fixed-seed 365-day evidence | **Not verifiable** |

Trace: `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight`, `floristDemandCapBunches`.

No profitability claim is made. The prompt's own warning applies: a paper `bunch/ac × price/bunch` gross is not realised margin, and no run evidence exists to prove realised margin.
