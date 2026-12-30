# 02 — Projection

## Scope

`project_cash_flow` (`*`) and `get_financial_report` (`*`): horizon-sorted known payables, cash on hand, shortfall, and historical ledger cash flow.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified`.

> **Explicit limitation.** `project_cash_flow` is **payables-only**. It does not model receivables, scheduled income (sales, patronage, FSA/ARC, insurance indemnities, crop-share receipts), or future harvest cash. Its `historicalLedgerCashFlow` is the ledger's *already-posted* cash-flow statement (`buildCashFlowReport`) — history, not a forecast. It must not be presented as a full cash forecast.

## Stage verdict

**Partially functional (source-verified).** The payable wall is correct and reachable; the shortfall calculation and the ledger leg exist. Two material limitations: (1) the projection's own credit headroom is not the same figure used by the observation/borrow gate (LM-01); (2) the basis is payables-only (LM-05), so income-scheduled tight windows are under-forecast.

## Evidence matrix

| Gate | Item | Source | Evidence |
|---|---|---|---|
| Exposed | `project_cash_flow` | `finance.ts` order 26.6, phase `*`, `readOnly:true`, closed schema (`horizonDays`/`horizon_days`/`dry_run`) | source-verified |
| Exposed | `get_financial_report` | `observe.ts` order 6.5, phase `*`; generated read schema exposes `days`,`from_day`,`to_day`,`category`,`monthly` | source-verified |
| Reachable | both | `*` phase; no availability predicate; read-only night-callable | source-verified |
| Executed | `project_cash_flow` | `upcomingObligationItems(state, requested)` → `{items,totalCents,overdueCents,horizonDays,asOfYearIndex,asOfDay}`; `projectedBalanceCents = cashCents − totalCents`; `shortfallCents = max(0,−projectedBalanceCents)`; `critical = projectedBalanceCents < 0`; `coveredByLineCredit = projected<0 && projected+lineHeadroom≥0`; `basis = CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled:false` | source-verified |
| Executed | `get_financial_report` | `financialReportTool` → `buildFinancialReport` over `state.ledger`; validation of `monthly`/window exclusivity, `category` must be `income`/`expense`/P&L account | source-verified |
| Effective | payable ordering | `upcomingObligationItems` sorts by `dueYearIndex*365+dueDay`, then kind, then id; overdue items only when still unpaid (lease rent checks `settlement:lease-rent:` and `uncovered_obligation` once keys) | source-verified |
| Observable | projection | `Observation.cashFlow` is computed from the same `upcomingObligationItems(state,14)` and uses `min(nominalLine, persistedLine+pledgedHeadroom)`; emits a `critical` finance alert only when `obligations.totalCents > cash + lineHeadroom` naming `project_cash_flow` | source-verified |
| Settled / durable | ledger leg | `buildCashFlowReport` aggregates the same `cashFlowCents` account set as the ledger; no posting | source-verified |

## Complete trace

1. **`project_cash_flow`** — `finance.ts` order 26.6 (`phase:'*'`, `readOnly:true`). Hand-written closed schema accepts `horizonDays` / `horizon_days` (1..365, default 30) and `dry_run`. At dispatch, `normalizeToolArgKeys` mirrors `horizon_days`→`horizonDays`; `validateToolArgs` compiles the dispatch schema. The handler rejects non-integer/out-of-range horizons with `VALIDATION_ERROR`. It then calls `upcomingObligationItems(state, requested)` — the same authority used by `get_upcoming_obligations` and the observation — and `buildCashFlowReport(state.ledger)` for the historical leg. Output fields include `basis`, `receivablesModeled:false`, `obligations`, `cashOnHandCents`, `projectedBalanceCents`, `availableCreditCents`, `projectedBalanceWithCreditCents`, `shortfallCents`, `critical`, `coveredByLineCredit`, and both `historicalLedgerCashFlow`/`ledgerCashFlow`.
2. **`get_financial_report`** — `observe.ts` order 6.5, handler `financialReportTool`. It validates `monthly` (boolean), `category` (income/expense/P&L account id), and window rules (`monthly` exclusive with day window; `from_day`/`to_day` paired; `days` trailing). `buildFinancialReport` totals ledger postings between absolute day bounds and labels months from a fixed table; it opens no second ledger and never posts.
3. **Night linkage.** Nothing here posts; both are `*` reads. The underlying `upcomingObligationItems` also feeds `Observation.cashFlow` in `buildObservation` (`observe-views.ts`) and `get_upcoming_obligations`; the `cashFlow:payable_wall` alert is raised in `observe-views.ts` with `severity:'critical'`, `enablingTool:'project_cash_flow'`.
4. **Shortfall arithmetic (source-derived).** `shortfallCents` is computed from cash alone and ignores both credit sources; `availableCreditCents` uses `operatingLineCents − debtCents` only. This disagrees with the observation's `lineHeadroomCents = min(nominalHeadroom, persistedLineLimit + pledgedCollateralHeadroom − debt)` (LM-01). A farm whose package ceiling is below the nominal line sees `coveredByLineCredit:true` from this tool but a `critical` `cashFlow` alert / `LOAN_LIMIT_EXCEEDED` refusal at draw time; the reverse skew (`critical:true` while the observation's cover includes pledged headroom) is also possible.

## Findings surfaced

- **LM-01 (Medium)** — projection ignores the persisted lender ceiling and pledged-collateral headroom; `critical`/`coveredByLineCredit` disagree with observation and `borrow_operating_line`.
- **LM-05 (Medium, V34-03 carried)** — payables-only basis is honestly disclosed (`basis:'payables_only'`, `receivablesModeled:false`) but remains incomplete for income-scheduled windows.

