# Stage 1 — Identity and cap (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `request_emergency_micro` (order 21.5, `M/A/E`) and `repay_term_loan` (21.6) in `src/farmbench/tools/registry/finance.ts` | Pass |
| Cap single-sourced | `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000`; `CREDIT_PRODUCT_CAPS_CENTS.emergency_micro` points at it; `emergencyMicroLoanDrawCents` = `min(requested, cap)` | Pass |
| Unique id | Prefix `EMERG-MICRO-`, persisted `emergency_micro_seq`, id `<prefix><year>-<day>-<sequence>`, refuses ids of repaid loans (prompt EM-04 resolved) | Pass |
| Rejected draw posts nothing | Unknown/solvent/open-loan/invalid-amount branches return the original state | Pass |
| One open loan | `openEmergencyMicroLoan` blocks a second draw with `PRECONDITION_FAILED` and a repayment enabling tool | Pass |

Trace: `request_emergency_micro` → `src/farmbench/engine/finance.ts#requestEmergencyMicro`. No finding.
