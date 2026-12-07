# Stage 5: Count reconciliation

Does the doc's stated number of opportunities match the number the source shows?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| documented cap | eight | `lat.md/tools.md` Observations: "up to eight, capped by MAX_OBSERVED_OPPORTUNITIES" |
| source cap | 8 | `observe.ts:103` |
| agreement | Pass | 8 == 8 |
| catalog size | much larger than 8 | `PROFIT_OPPORTUNITIES` `profit-opportunities.ts:22` |
| truncation disclosed to agent | **No** | `Observation.opportunities` has no dropped count (`observe.ts:1934`) |

## Stage trace

- Tool/schema: `opportunities?`.
- Handler: slice in `selectObservedOpportunities`.
- Observation/alert: `get_profit_levers` publishes the full list (`profit-levers.ts:31`), so the truncated observation is not the only source.
- Ledger/NAV: n/a.

The suspected "doc says four" mismatch does **not** reproduce: the current doc and source both say eight.

**Stage verdict: fully functional for the count; truncation is silent (Low finding).**
