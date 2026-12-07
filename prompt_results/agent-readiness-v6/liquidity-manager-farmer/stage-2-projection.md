# Stage 2 — Projection

`project_cash_flow` (`*`) and `get_financial_report` (`*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `project_cash_flow` `src/farmbench/tools/registry/finance.ts:1013` |
| Reachable | Pass | source-verified | phase `*`, optional `horizonDays` 1..365 |
| Executed | Pass | source-verified | handler `finance.ts:1035-1072` |
| Effective | Partial | source-verified | payables only: `basis: CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled: false` (`:1061-1062`) |
| Observable | Pass | source-verified | description states the limitation (`:1018-1019`); `shortfallCents`, `critical` |
| Settled/durable | Pass | source-verified | read-only |
| Repeatable | Pass | source-verified | pure read |

## Trace

- Tool/schema: closed object, `additionalProperties: false` (`:1020-1034`).
- Handler: `upcomingObligationItems(state, requested)`.
- Projection: `cashCents − obligations.totalCents` (`:1054-1055`).
- Historical leg: `buildCashFlowReport(state.ledger)`
  (`src/farmbench/engine/financial-report.ts#buildCashFlowReport`) is labelled
  historical, not forecast (`ledgerCashFlow` = same object, `:1056,1068-1069`).
- Scheduler/Night: not consulted; scheduled income is not added.
- Persisted state: none.
- Ledger/NAV: historical ledger only.
- Source symbol: `src/farmbench/tools/registry/finance.ts#project_cash_flow`.

Stage verdict: **partially functional** — honest but incomplete forecast
(M2/V34-03).
