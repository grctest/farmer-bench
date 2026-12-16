# Stage 7 — Observation and alerts (term loan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_credit_status` publishes per-loan `id`, `balanceCents`, `annualInterestBps`, `dueYearIndex`, `dueDay`, `defaultedLoanId`, `nextDue`, `enablingTool` | Pass |
| Deadline wall | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` includes lender review/line/covenant dates with enabling tools | Pass |
| Disbursement notice | `settleDueCreditDisbursements` emits `CREDIT_DISBURSED` with product, amount, rate and maturity | Pass |
| Default visible | `defaultedLoanId` plus a lender default application marker and reputation record | Pass |
| Auto-draw visibility | No notice for the line draw that services a term loan (TERM-C) | **Gap** |

Trace: `get_credit_status` → `upcomingObligationItems` (30-day horizon) and `termLoans` projection; observation `cashFlow` uses the same items. Finding TERM-C repeated: surface the auto-draw.
