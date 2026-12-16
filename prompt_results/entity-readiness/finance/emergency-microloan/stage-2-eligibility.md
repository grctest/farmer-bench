# Stage 2 — Eligibility (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Distress required | `emergencyMicroDistressReason` returns a reason for negative cash/days, loan default, mandatory payment failure, insolvency days, or at-credit-limit with low cash | Pass |
| Solvent farm refused | `NOT_ELIGIBLE` with `reason: NO_DISTRESS` and `enablingTool: get_insolvency_status` (prompt EM-01 resolved) | Pass |
| Distress is state-derived | Reads `state.finance` only; no caller flag | Pass |
| Caller cannot forge cash | Amount is capped; no cash argument | Pass |
| Already-bankrupt farm | Dispatcher bankruptcy gate is the terminal authority; the handler itself does not re-check it | Pass (dispatch-level) |

Trace: `emergencyMicroDistressReason`; `request_emergency_micro`. No finding.
