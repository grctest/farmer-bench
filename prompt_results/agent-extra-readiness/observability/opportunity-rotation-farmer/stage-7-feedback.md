# Stage 7: Feedback

After acting, does the opportunity feed update to reflect the new state?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| feed recomputed from state each build | Pass | `visibleProfitOpportunities(state)` `observe-views.ts:3645` |
| availability depends on state | Pass | `opportunityAvailable` `profit-opportunities.ts:737-745` |
| relevance depends on state | Pass | `748-920` |
| cached view invalidated by mutation | Pass | state-identity WeakMap `observe.ts:699` |
| observed after an action | Not re-probed | runtime |

## Stage trace

- Tool/schema: `opportunities`.
- Handler: fresh per state.
- Engine mutation: a tool returns a replacement state.
- Observation/alert: next build re-filters and re-sorts.
- Ledger/NAV: n/a.

**Stage verdict: fully functional (source-verified); runtime not re-probed.**

