# Stage 1: Orientation

Verify the payable wall, holding NAV, debt, cash, rating, borrowing base, covenants and enabling tools are exposed every round without caller overrides becoming truth.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_upcoming_obligations`, `project_cash_flow`, `get_credit_status`, `get_lender_status` in finance.ts (`finance/*`); `get_nav_breakdown` (observability.ts), `get_financial_report` (observe.ts), `get_profit_levers` (profit-levers.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | finance.ts#financeToolEntries; observability.ts; observe.ts | source-verified | Pass |
| Executed | upcomingObligationItems→finance.ts:849/899 | source-verified | Pass |
| Effective | computeNav→get_nav_breakdown | source-verified | Pass |
| Caller-truth integrity | finance.ts:972-998 / :1070-1098 whatIf | source-verified | Fail — V34-01/V34-02 |
| Observable | enablingTool in responses | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_upcoming_obligations` (`*`), `get_nav_breakdown` (`*`), `get_financial_report` (`*`), `get_credit_status` (`*`), `get_lender_status` (`*`), `get_profit_levers` (`*`)
- **Registration and availability predicate:** Unique finance/observe entries with phase `*`; active domain filters only.
- **Handler / dispatcher validation & normalization:** `get_credit_status` and `get_lender_status` accept `whatIf` overrides; non-whatIf branches ignore caller keys and record them in `ignoredArgs`.
- **Engine mutation:** No mutation; NAV computed defensively in lender readout (finance.ts:1038-1043).
- **Scheduler / Night caller:** No Night caller.
- **Persisted state and invariants:** NAV/debt/covenant inputs derived from persisted state.
- **Observation / alert / recovery:** Status readouts expose covenants, next due and enabling tools.
- **Ledger / NAV settlement:** No ledger posting.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V34-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V34-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
