# Stage 4: Payment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Night settlement only; `indemnityCents` is an engine helper | `insurance-night.ts:140-344`; `insurance-engine.ts:361` |
| Reachable | Readiness must be `ready` | `insurance-night.ts:310-315` |
| Executed | `indemnityCentsFromPolicy` derives the amount from APH, coverage and harvest price | `insurance-engine.ts:371` |
| Effective | Coverage-void filings deny payment | `insurance-night.ts:277-309` |
| Observable | Denial notices for void, blocked and paid | `insurance-night.ts:287-307` |
| Settled | One cash/other-income posting at day 365, stamped `settledYear`/`settledCents` | `insurance-night.ts:340-359` |
| Repeatable | `settledYear` blocks a second settlement | `insurance-night.ts:147-153` |

## Trace and notes

- Day-365 settlement re-checks coverage void, claim readiness and documents, so a paper-only policy cannot pay (`lat.md/finance-night.md#Insurance and payroll`).
- **F-01 (High):** prevented-planting acres are paid separately (stage 5) but are not removed from the day-365 base: planted acres are summed from harvest logs and standing fields (`insurance-night.ts:156-168`), while `policy.insuredAcres` still includes PP acres in the fraud test `insuredAcres > plantedAcres × 1.05` (`:192-259`). A legitimate large PP year can be fined as fraud and the PP payment is not netted from any later indemnity.
- **F-02 (High):** `settleDuePreventedPlanting` (`insurance-engine.ts:649-769`) never re-checks `policy.status` or `coverageVoidForFilings`; a cancelled or void policy still pays a scheduled PP item.
- The crop-loss indemnity posts cash directly at day 365, not as a receivable with a lag.

Findings: F-01, F-02.
