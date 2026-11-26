# Stage 8 — Failure modes and recovery (term loan)

Verdict: **pass** — each enumerated failure is specific, non-destructive and has an enabling path; no mint found. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash at opening fee | source-verified | `finance-credit.ts:330-338` (`INSUFFICIENT_FUNDS` + enabling tool) | pass |
| Ineligible collateral | source-verified | `finance-credit.ts:667-682` (`UNKNOWN_COLLATERAL`) | pass |
| Missed notice/deadline | source-verified | `insurance.ts:DEADLINE_PASSED`; `lender.ts:876-906` | pass |
| Covenant breach | source-verified | `lender.ts#checkLenderCovenants:781` | pass |
| Caller-forged price/rate | source-verified | `finance-credit.ts:160-175` (`ignoredArgs`) | pass |
| Duplicate settlement | source-verified | unique loan id, `issueTermLoan` duplicate guard, refi replacement id | pass |
| Blocked sale | source-verified | `lienSaleGuard` + `release_lien` enabling code | pass |

## Full trace

- **Public tool/action + schema:** `request_credit`, `refinance_loan`, `release_lien`, `pay_off_lien`, sale tools, `repay_operating_line`.
- **Registration/availability:** single registrations.
- **Handler:** all rejections return unchanged state or only an explicit denial/marker.
- **Engine mutation:** balanced postings only; `postLedgerEntry` rejects unbalanced input.
- **Scheduler/Night:** each subsystem returns a whole new state; no partial writes.
- **Persisted state/invariants:** `uniqueId`/`uniqueNoticeId`; invariant hub validates loans/default.
- **Observation/alert:** codes in canonical vocabulary with `enablingTool`.
- **Ledger/NAV:** no negative or duplicate cash on rejected paths.
- **Fix refs:** F-10 (documented terms are inline, not exploitable).
