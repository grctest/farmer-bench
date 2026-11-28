# Stage 2 — Projection (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

`project_cash_flow` and `get_financial_report` show horizon-sorted payables, cash on hand, shortfall and historical ledger cash flow; payables-only scope is now explicitly disclosed (V34-03).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `project_cash_flow` (`*`) | `finance.ts#project_cash_flow:859-919` | source-verified |
| Payables source | `obligations-night.ts#upcomingObligationItems:57` | source-verified |
| Historical cash flow | `financial-report.ts#buildCashFlowReport:268` | source-verified |
| Disclosure | `finance.ts:864-865,907-908` | source-verified |

## Complete trace

- **Public tool/action & schema:** `project_cash_flow` with `horizonDays` schema (1–365) and `dry_run` compatibility flag.
- **Registration & availability:** `finance.ts#financeToolEntries`, `phase:'*'`, read-only.
- **Handler:** `cash - obligations.totalCents`; returns `basis`, `receivablesModeled:false`, `shortfallCents`, `critical`, `historicalLedgerCashFlow`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** uses persisted obligations/cash.
- **Observation/alert:** `critical` flag when projected balance < 0.
- **Ledger/NAV settlement:** ledger leg is historical, not a forecast (disclosed).
- **Exact source symbols:** `finance.ts#project_cash_flow`, `obligations-night.ts#upcomingObligationItems`, `financial-report.ts#buildCashFlowReport`.

**Finding:** V34-03 (Low) — payables-only by design and now clearly labelled; do not present as a full receivables-inclusive forecast.
