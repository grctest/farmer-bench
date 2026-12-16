# Stage 5 — Exit and clawback (conservation easement)

Verdict: **Partially functional** [source-verified].

- `terminateLandEnterprise` restores acres and debits `EARLY_EXIT_CLAWBACK_SHARE` = 20% of the paid amount (cash first, remainder to `accounts_payable`), so the clawback itself posts once and never mints.
- The duty breach path in `advanceLandEnterpriseNight` applies the same 20% share and marks the duty breached so it cannot repeat.
- **CE-01 (Critical)**: the 20% clawback is smaller than the 100% payment, and termination deletes the record that would block re-enrollment; repeating the cycle mints 80% each time. A notice-only duty is also weaker than the payment it protects.
- Trace: `land-enterprises.ts#terminateLandEnterprise`, `#advanceLandEnterpriseNight`.
