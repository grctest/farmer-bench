# Stage 6 — Reputation and standing (term loan) — FAIL

Verdict: **fail** — a term-loan default is remembered as a marker and ends the run, but it does **not** downgrade the credit rating via `applyRatingEvent('defaulted_loan')` nor call `recordDefaultReputation`, so future terms are not tightened from persisted standing. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `applyRatingEvent` accepts `'defaulted_loan'` | source-verified | `credit.ts:424-448` | pass (helper only) |
| `serviceDueTermLoans` writes `defaultedLoanId` | source-verified | `engine/finance.ts:578` | pass |
| `applyRatingEvent('defaulted_loan')` has any caller | source-verified | grep: only the literal in `credit.ts:430,443` | **fail (F-02)** |
| `recordDefaultReputation` called for lender default | source-verified | only `marketing-contracts.ts:941,1281` (buyer) | **fail (F-02)** |
| Reputation multipliers affect lender rate | source-verified | `credit.ts#creditRatingFromApplications:403` | **fail (F-13)** |
| `refinance_loan` refuses a defaulted loan | source-verified | `tools/registry/finance.ts:369-374` | pass |

## Full trace

- **Public tool/action + schema:** `refinance_loan`, `request_credit`, `get_lender_status`, `get_programs`.
- **Registration/availability:** read/refi tools phase M/A/E/`*`.
- **Handler:** `serviceDueTermLoans` default branch returns early with `finance.defaultedLoanId = loan.id`; no rating or reputation write.
- **Engine mutation:** marker only; `bankruptcyReason` (`scoring.ts:1385`) makes it terminal, `labor-system.ts:204` adds distress.
- **Scheduler/Night:** `covenantsNight` may also set `defaultedLoanId` after day 306 without a rating/reputation write (`lender.ts:882`).
- **Persisted state/invariants:** defaulted loan must remain in `termLoans`.
- **Observation/alert:** `get_lender_status.defaultedLoanId` and `COVENANT_DEFAULT` notice disclose the default.
- **Ledger/NAV:** no rating/reputation-linked price change; NAV bankruptcy gate fires.
- **Fix refs:** F-02, F-13.
