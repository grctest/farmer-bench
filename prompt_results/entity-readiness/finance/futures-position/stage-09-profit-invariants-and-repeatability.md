# Stage 9 — Profit, invariants and repeatability (futures position)

Verdict: **partial** — invariants and once-only settlement are source-wired; no fixed-seed profit/second-year run executed. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Futures P&L posted once at close/expiry | source-verified | `market-system.ts:1365-1405` | pass |
| `accounts_payable` from loss past margin counted in NAV | source-verified | `scoring.ts#navLiabilityTotalCents` | pass |
| Second-year position persistence | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `buy_futures`, `close_position`, `get_futures_positions`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating.
- **Handler:** `scoreFarmRun`, `computeNav`; settlement cash/other_income/payables.
- **Engine mutation:** as traced in stages 2–4.
- **Scheduler/Night:** 1460 ticks/year; Night mark and maintenance.
- **Persisted state/invariants:** `assertStateInvariants` on ticks/reads.
- **Observation/alert:** partial (F-09), materially misleading maintenance rate (F-04).
- **Ledger/NAV:** balanced; no mint.
- **Fix refs:** F-01, F-04, F-09, F-11; economics **not verifiable**.
