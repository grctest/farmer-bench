# Stage 2: Projection

Trace horizon-sorted payables, cash on hand, shortfall and historical cash flow; state explicitly that the projection is payables-only.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`project_cash_flow` (finance.ts:877-919); `get_financial_report` (observe.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | finance.ts#project_cash_flow:877 | source-verified | Pass |
| Executed | upcomingObligationItems(state, requested):899 | source-verified | Pass |
| Effective | projectedBalanceCents = cash - obligations.totalCents:900-901 | source-verified | Pass for payables only |
| Scope disclosure | receivablesModeled:false:908 | source-verified | V34-03 |
| Observable | shortfallCents/critical | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |

## Complete trace

- **Public tool/action and schema:** `project_cash_flow` (`*`), `get_financial_report` (`*`)
- **Registration and availability predicate:** Phase `*`; active finance domain.
- **Handler / dispatcher validation & normalization:** Horizon validated as integer 1-365 (finance.ts:883-897).
- **Engine mutation:** No mutation; projection is `cashCents - obligations.totalCents`.
- **Scheduler / Night caller:** No Night caller.
- **Persisted state and invariants:** No state change.
- **Observation / alert / recovery:** `critical` flag and `shortfallCents` returned.
- **Ledger / NAV settlement:** Historical ledger cash flow appended for context only.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V34-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
