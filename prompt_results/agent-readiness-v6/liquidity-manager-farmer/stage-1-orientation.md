# Stage 1 — Orientation

Reads: `get_upcoming_obligations`, `get_nav_breakdown`, `get_financial_report`,
`get_credit_status`, `get_lender_status`, `get_profit_levers` (all `*`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `get_upcoming_obligations` `src/farmbench/tools/registry/finance.ts:947`; `get_credit_status` `:1078`; `get_lender_status` `:1261`; `get_nav_breakdown` `src/farmbench/tools/registry/observability.ts:1409`; `get_financial_report` `src/farmbench/tools/registry/observe.ts:634`; `get_profit_levers` `src/farmbench/tools/registry/profit-levers.ts:21` |
| Reachable | Pass | source-verified | phase `*`; no prerequisites for reads |
| Executed | Pass | source-verified | handlers project persisted state |
| Effective | Partial | source-verified | both NAV bases exposed; what-if shapes differ (M1) |
| Observable | Pass | source-verified | `buildObservation` `src/farmbench/engine/observe.ts` |
| Settled/durable | Pass | source-verified | read-only |
| Repeatable | Pass | source-verified | pure reads |

## Trace

- Registration: finance and observability registry groups; `TOOL_REGISTRY`
  `src/farmbench/tools/registry.ts`.
- Handler: obligations `upcomingObligationItems`
  (`src/farmbench/engine/finance/obligations-night.ts`); NAV `computeNav`
  `src/farmbench/engine/scoring.ts`; credit `creditDecision`/`creditRateBps`
  `src/farmbench/engine/credit.ts`; lender `borrowingBaseFromState`/
  `checkLenderCovenants` `src/farmbench/engine/lender.ts`.
- Engine mutation: none.
- Scheduler/Night: none for reads (`covenantsNight`/`interestAccrualNight` run
  separately).
- Persisted state: `finance`, `programsState.applications`, `scheduled`.
- Observation/alert: payable deadlines and distress warnings.
- Ledger/NAV: NAV read only.
- Source symbols: `src/farmbench/tools/registry/finance.ts#financeToolEntries`,
  `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`.

Stage verdict: **fully functional** (source-verified), with the what-if parity
caveat M1.
