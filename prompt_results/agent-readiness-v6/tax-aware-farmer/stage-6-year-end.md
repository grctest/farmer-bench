# Stage 6 — Year-end — tax-aware farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_financial_report` | phase `*`, read-only | observe registry | builds P&L view from ledger | none | P&L projection observable | source-verified |
| `close_period`, `get_balance_sheet`, `get_cash_flow_statement` | M/A/E and reads | finance-tax.ts:308,365,384 | `closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents` called | day-365 finance order via `createFinanceSystem` | statements retrievable | source-verified |

## Complete trace

The public P&L view is backed by real statement helpers and the three statement/close tools are registered with engine callers, so the stale 'report only' claim is resolved (TAX-03). No statement helper with no live caller was found in the year-end path.
