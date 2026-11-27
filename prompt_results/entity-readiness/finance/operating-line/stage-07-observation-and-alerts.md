# Stage 7 — Observation and alerts (`operating line`)

**Stage verdict: Partially functional (source-verified; OL-01).**

| Gate | Evidence |
|---|---|
| Tools | `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `buildObservation` deadlines. |
| Handler | `get_credit_status` derives most fields from state, but accepts caller `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct` unconditionally at `finance.ts:992-999`; only rating/product/amount are `whatIf`-gated (`:972-988`). OL-01. |
| Engine | `creditDecision` (`:989`) uses those caller-supplied booleans at settlement-independent observation time. |
| Observation | `buildObservation` publishes deadlines and payable wall; `get_upcoming_obligations` names loan/covenant deadlines with enabling tools. |
| State/invariants | Read-only; no mutation. |
| Ledger/NAV | No posting. |
| Symbols | `tools/registry/finance.ts#get_credit_status:933-1021`. |

**Evidence matrix:** position/terms/deadline/collateral disclosure — source-verified; caller-forged filing flags outside `whatIf` — source-verified gap (OL-01). Settlement itself ignores those caller flags (`finance-credit.ts:196-218`), so the defect is materially misleading observation, not cash minting.

**Findings:** OL-01. Fix: gate those five keys behind `whatIf` and add them to `ignoredArgs` otherwise. **Regressions:** positive — a stored filing produces the recorded decision; negative — a forged `cashFlowProjectionFiled: true` outside `whatIf` is ignored and echoed.
