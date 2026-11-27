# Stage 9 — Profit, invariants and repeatability (operating line)

Verdict: **partial** — invariants and idempotency are source-wired; a fixed-seed profit/repeat run was **not** executed, so economics are not verifiable here. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates state after each tick | source-verified | `engine/tick.ts#runTick:80-103` | pass |
| Ledger cash == `finance.cashCents`, debt == `termLoans` | source-verified | `engine/state/invariants.ts:...`, `scoring.ts:586-590` | pass |
| NAV includes operating debt + accrued interest | source-verified | `scoring.ts:586-590,1199-1210` | pass |
| Year-boundary persistence via snapshots/manifest | committed-artifact | `README.md:3-5`, `CHANGELOG.md` | pass (dated, not proof of today's run) |
| Second-year position/standing persistence | not re-probed | no dispatcher/lifecycle run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic `docs/reference/scripted-year-baseline.json` (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `advance_one_day`/`run` drivers, `get_observation`, `get_credit_status`, `get_lender_status`.
- **Registration/availability:** driver tools phase-gated normally; no finance-specific availability predicate.
- **Handler:** `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason`.
- **Engine mutation:** draw/repay/accrual postings as traced in stages 2–4.
- **Scheduler/Night:** 1460 ticks/year; `createFinanceSystem` runs every night at fixed order.
- **Persisted state/invariants:** `assertStateInvariants` on every validated tick and persisted read; `stateHash` recomputed.
- **Observation/alert:** terminal NAV and payable wall disclosed.
- **Ledger/NAV:** double-entry postings; `terminalSettlementPayout` only on forced-liquidation basis.
- **Fix refs:** F-09 (deadline disclosure), F-03 (status disclosure). Economic result intentionally left **not verifiable**.
