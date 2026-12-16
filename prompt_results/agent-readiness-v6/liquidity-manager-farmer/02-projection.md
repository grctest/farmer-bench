# Stage 2 - Projection

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `project_cash_flow` (finance.ts 1189), `get_financial_report` |
| Reachable | Pass - `*` |
| Executed | Pass (source) |
| Effective | **Partial** - payables-only; receivables and scheduled income are not modelled (`V34-03`) |
| Observable/recoverable | Pass - basis labelled `payables_only`, `receivablesModeled: false` |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Scope is documented as known payables plus cash | `src/farmbench/tools/registry/finance.ts:223-231` | SV |
| Tool description states receivables are not modeled | `finance.ts:1195` | SV |
| Result carries `receivablesModeled: false` | `finance.ts:1238` | SV |
| Ledger leg is historical | `src/farmbench/engine/financial-report.ts#buildCashFlowReport` | SV |

## Trace

- Tool: `project_cash_flow` (`*`), `get_financial_report` (`*`).
- Availability: none.
- Mutation: none.
- Night: none.
- Persisted state: obligations, scheduled items, ledger.
- Observation: projected balance/shortfall.
- Ledger/NAV: none.
- Rejection: horizon bounds.

## Notes

The limitation is disclosed, so this is a Low-severity completeness gap rather than hidden state; a liquidity agent may still under-estimate inflows.
