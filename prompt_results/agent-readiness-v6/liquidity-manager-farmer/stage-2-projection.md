# Stage 2: Projection — liquidity-manager-farmer

## Stage verdict

Partially functional (payables-only projection source-verified; not a full forecast)

## Scope

`project_cash_flow` and `get_financial_report`: horizon-sorted payables, cash on hand, shortfall and historical ledger cash flow. Explicitly payables-only; receivables and scheduled income are not modeled.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `project_cash_flow` (`finance`, `*`, readOnly) and `get_financial_report` — registered reads with a closed `horizonDays` schema | source-verified |
| Provider schema / fallback / aliases | Alias keys `horizon_days` accepted; `dry_run` declared because finance is a dry-run domain | source-verified |
| Dispatcher validation | Dispatcher shape validation rejects non-integer or out-of-range horizon with `VALIDATION_ERROR` | source-verified |
| Handler | `project_cash_flow` invoke → `upcomingObligationItems(state,horizon)` and `buildCashFlowReport(state.ledger)` | source-verified |
| Engine mutation | No mutation; `basis: CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled:false` returned explicitly | source-verified |
| Scheduler / Night caller | None (read-only); the same payable items feed the Night obligation sweeps | source-verified |
| Persisted state / invariants | Reads `state.finance.cashCents`, `state.scheduled`, `state.obligations`, ledger postings | source-verified |
| Observation / alert | High-severity `finance` cash warning fires in `buildObservation` when payables exceed cash on hand | source-verified |
| Ledger / NAV / scoring | Returns `historicalLedgerCashFlow` from `buildCashFlowReport`; no cash/NAV effect | source-verified |

## Positive path

A 30-day projection returns `projectedBalanceCents = cash - payables`, a shortfall when negative, and the historical ledger cash-flow statement, with `receivablesModeled:false`.

## Negative / guard path

A horizon >365 or non-integer is rejected; a horizon with no obligations returns shortfall 0 and `critical:false`; caller-supplied receivables are never accepted.

## Exact source citations

- src/farmbench/tools/registry/finance.ts#project_cash_flow
- src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems
- src/farmbench/engine/financial-report.ts#buildCashFlowReport

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
