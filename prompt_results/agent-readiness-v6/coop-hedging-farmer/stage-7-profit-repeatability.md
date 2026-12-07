# Stage 7: Profit and repeatability

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: reconcile patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases; repeat a contract/position cycle and test recovery paths.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Settled | detailed NAV | `computeDetailedNav` (`scoring.ts:1647`) | source-verified | pass |
| Settled | co-op equity in NAV | `scoring.ts:177` | source-verified | pass |
| Settled | NAV across states | `assessNavAcrossStates` (`state/nav.ts:48`) | source-verified | pass |
| Executed | Night lifecycle | `advanceFinancialLifecycles` (`financial-lifecycle.ts:59`) | source-verified | pass |
| Repeatable | position settle/close | `futuresSettlementEntries` (`market-system.ts:1060`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `get_nav_breakdown` exposes both NAV bases.
- **Registration/availability:** read-only.
- **Handler:** `computeDetailedNav` aggregates equity, margin, receivables and liabilities.
- **Engine mutation:** none on read.
- **Scheduler/Night caller:** `lifecycle-night.ts:39` settles expiries; `market-system.ts` settles futures.
- **Persisted state/invariants:** NAV compared across terminal states (`state/nav.ts:48`).
- **Observation/alert:** profit levers exposed by `get_profit_levers` (`profit-levers.ts:21`).
- **Ledger/NAV:** co-op equity, margin and receivables enter NAV once each (`scoring.ts:177`).
- **Source symbol:** `computeDetailedNav` (`scoring.ts:1647`).
- **Evidence class:** source-verified; economic outcome **not established**.

## Result

Settlement and NAV buckets are structurally reconciled in source. Persona profitability and multi-cycle economics are not established without a fixed-seed run.
