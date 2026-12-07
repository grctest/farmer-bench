# Stage 2: Opportunity source

Trace `visibleProfitOpportunities` to see how the candidate set is built and ordered.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| catalog is static | Pass | `PROFIT_OPPORTUNITIES` `profit-opportunities.ts:22` |
| availability filter | Pass | `opportunityAvailable` via `visibleProfitOpportunities` `924-932` |
| ordering | Pass | relevance desc, catalog index tie-break `933-936` |
| phantom tools removed | Pass | `validateRegisteredToolReference` `941-947` |
| live caller in observation | Pass | `observe-views.ts:3645` -> `observe.ts:3213` |
| second caller (full lever tool) | Pass | `tools/registry/profit-levers.ts:31` |

## Stage trace

- Tool/schema: `ProfitOpportunity` (`{id,label,tool,requires,enablingTool}`).
- Handler: `visibleProfitOpportunities` (`profit-opportunities.ts:924-949`), wrapped by `visibleValidatedProfitOpportunities` (`956-960`).
- Engine mutation: none.
- Observation/alert: each row carries a validated `tool`.
- Ledger/NAV: n/a.

**Stage verdict: fully functional.**
