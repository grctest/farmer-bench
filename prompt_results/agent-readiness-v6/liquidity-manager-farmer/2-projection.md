# Stage 2 — Projection

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

> **Explicit statement required by the prompt:** `project_cash_flow` is **payables-only**. It does not model receivables or scheduled income and must not be presented as a full forecast. The tool itself now states this (`basis: "payables_only"`, `receivablesModeled: false`, description text) — disclosure is source-verified; completeness is not (L34-M2).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger / NAV | File:symbol | Class | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `project_cash_flow` — closed schema horizonDays/horizon_days/dry_run | finance order 26.6, phase `*`, readOnly | `cash - obligations.totalCents`; `shortfallCents = max(0,-projected)`; `critical = projected<0`; attaches historical `buildCashFlowReport` | none | n/a; Night settles the underlying payables (see Stage 4) | scheduled payables, term loans, leases, premiums, wages, property tax | observation `cashFlow` (14d) mirrors payables/total/overdue/runway + high alert | historical ledger leg only, not forecast | `src/farmbench/tools/registry/finance.ts#project_cash_flow` (`CASH_FLOW_PROJECTION_BASIS='payables_only'`); `src/farmbench/engine/financial-report.ts#buildCashFlowReport`; `obligations-night.ts#upcomingObligationItems` | source-verified | Partially — disclosed but incomplete (L34-M2); inherits overdue drop (L34-H1) |
| `get_financial_report` | observe order 6.5, phase `*` | trailing/range/monthly P&L from journal | none | n/a | ledger | report categories | journal-derived | `observe.ts#get_financial_report`; `financial-report.ts#buildFinancialReport` | source-verified | Pass |

## Trace

Horizon sorting is delegated to `upcomingObligationItems` (absolute ordinal sort, Stage 1). `project_cash_flow` does **not** add: pending `credit_disbursement` scheduled items (kind not in `PAYABLE_SCHEDULED_KINDS` — correctly not a payable, but also not shown as forecast inflow), receivables/contract collections, FSA/grant receipts, operating-line auto-draws (`interestAccrualNight` tops negative cash up to line), or future interest accrual on term/line balances beyond the term-loan balance already capitalised in `balanceCents`. Term-loan items enter at full `balanceCents` on their due day (balloon semantics, consistent with `serviceDueTermLoans`).

Consequences, both directions: shortfall can be **overstated** (approved disbursement landing inside horizon ignored; auto-draw not netted) and **understated** (overdue items dropped per L34-H1; interest that will capitalise before a balloon due date is only in current balance). The historical ledger leg (`buildCashFlowReport(state.ledger)`) is explicitly labelled historical in the description.

Rejection path: non-integer/out-of-range horizon → `VALIDATION_ERROR` with field/reason, state returned unchanged (handler returns same `state`). Dry-run: finance is a dry-run domain, flag admitted and wrapped (`withDryRunEntries`) — source-verified, not runtime-probed.

## Gate verdict: Partially functional

Observable/recoverable pass (basis flags, specific validation error); Effective/Settled pass only for the payables subset it claims. Historical V34-03 remains open as L34-M2 (incompleteness), narrowed by the now-explicit disclosure.
