# Stage 9 — Profit, invariants and repeatability (term loan)

Verdict: **partial** — invariants and single-posting settlement are source-wired; the standing consequence is broken (F-02) and no fixed-seed second-year run was executed. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates after each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Term loan debt + accrued interest in NAV | source-verified | `scoring.ts:586-590,1199-1210` | pass |
| Default is terminal via `bankruptcyReason` | source-verified | `scoring.ts:1385` | pass |
| Standing persists across a second year | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |
| Default remembered in terms | source-verified | `applyRatingEvent('defaulted_loan')` uncalled | **fail (F-02)** |

## Full trace

- **Public tool/action + schema:** `request_credit`, `refinance_loan`, `get_lender_status`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating.
- **Handler:** `scoreFarmRun`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason`.
- **Engine mutation:** disbursement/accrual/repayment/default as traced.
- **Scheduler/Night:** 1460 ticks/year; Night compose order fixed.
- **Persisted state/invariants:** hub asserts ledger cash, term loans, id uniqueness, dangling default.
- **Observation/alert:** default observable; deadlines partial (F-09).
- **Ledger/NAV:** double-entry; `terminalSettlementPosting` only on forced-liquidation basis.
- **Fix refs:** F-02, F-13, F-09, F-03.
