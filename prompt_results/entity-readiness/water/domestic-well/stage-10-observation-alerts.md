# Stage 10 - Observation and alerts

**Stage question:** Do the status and observation surfaces disclose the right's limit, remaining litres, drought cut, winterisation due and the next enabling tool, with no hidden scarcity?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `get_water_status` publishes per-field capacity, pumped depth, window advice, winterisation, burst, budget | `src/farmbench/tools/registry/water.ts` (230-300) | source-verified | confirmed |
| Window advice names peak stages and weights | `water-rights.ts#irrigationWindowAdvice` (877-905) | source-verified | confirmed |
| Field budget view lists rights, used ML, well capacity and advice | `#fieldWaterBudgetView` (2118-...); caller `src/farmbench/tools/registry/observability.ts` (637) | source-verified | confirmed |
| Decision projection maps rejection codes to sentences | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#WATER_REJECTION_SENTENCES` | source-verified | confirmed |
| Winterisation and burst are surfaced in status and notices | `src/farmbench/tools/registry/water.ts` (280-296); `agronomy-field-weather.ts` (293-301) | source-verified | confirmed |
| Notices and near-term deadlines are bounded | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (31), `#NEAR_TERM_DEADLINE_DAYS` (34) | source-verified | confirmed |

## Trace

`get_water_status` → field rows → `buildObservation` → water budget and alerts → agent sees limit, cut, deadline and enabling tool.

## Gaps

- None source-verified. The prompt's note that `fieldWaterBudgetView` has no production caller is stale (DW-03).
